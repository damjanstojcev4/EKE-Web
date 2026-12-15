package com.ece.ece_website;

import com.ece.ece_website.entity.Admin;
import com.ece.ece_website.entity.Role;
import com.ece.ece_website.repository.AdminRepository;
import com.ece.ece_website.service.AdminService;
import com.ece.ece_website.service.JwtService;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.http.Cookie;
import org.springframework.http.HttpMethod;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

import java.util.Map;
import java.util.UUID;

import static org.assertj.core.api.Assertions.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest(properties="spring.datasource.url=jdbc:h2:mem:administrator-tests;DB_CLOSE_DELAY=-1")
@AutoConfigureMockMvc(printOnlyOnFailure=false, print=org.springframework.boot.test.autoconfigure.web.servlet.MockMvcPrint.NONE)
class AdminAccessTests {
    @Autowired MockMvc mvc;
    @Autowired AdminRepository accounts;
    @Autowired AdminService service;
    @Autowired JwtService jwt;
    @Autowired ObjectMapper json;
    @Autowired PasswordEncoder encoder;
    final String secret = UUID.randomUUID().toString();
    final String name = "owner@example.org";
    final String users = "/auth/admins";
    final String login = "/auth/authenticate";
    Admin owner;
    Cookie root;

    @BeforeEach void setup() {
        accounts.deleteAll();
        owner = account(name, Role.SUPER_ADMIN, secret);
        root = new Cookie("cookie-auth", jwt.generateToken(owner));
    }

    Admin account(String username, Role role, String password) {
        return accounts.save(Admin.builder().role(role).username(username).password(encoder.encode(password)).build());
    }

    ResultActions authenticate(String username, String password) throws Exception {
        return mvc.perform(post(login).servletPath(login).with(csrf()).contentType("application/json")
            .content(json.writeValueAsBytes(Map.of("username",username,"password",password))));
    }

    Cookie session(String username, String password) throws Exception {
        return authenticate(username,password).andExpect(status().isOk()).andExpect(cookie().httpOnly("cookie-auth",true))
            .andExpect(cookie().secure("cookie-auth",true)).andReturn().getResponse().getCookie("cookie-auth");
    }

    ResultActions write(String path, Cookie token, Object payload) throws Exception {
        var request = path.matches("/auth/admins/[0-9]+") ? put(path) : post(path);
        return mvc.perform(request.servletPath(path).cookie(token).with(csrf()).contentType("application/json")
            .content(json.writeValueAsBytes(payload)));
    }

    ResultActions read(String path, Cookie token) throws Exception {
        return mvc.perform(get(path).servletPath(path).cookie(token));
    }

    Map<String,Object> details(String username, Role role, boolean active) {
        return Map.of("username",username,"role",role,"active",active);
    }

    @Test void restrictsManagementAndBlocksSelfRemoval() throws Exception {
        var editor = account("editor", Role.ADMIN, secret);
        var regular = session("editor",secret);
        mvc.perform(get(users).servletPath(users)).andExpect(status().isUnauthorized());
        mvc.perform(post(login).servletPath(login)).andExpect(status().isForbidden());
        mvc.perform(post(users).servletPath(users).cookie(root)).andExpect(status().isForbidden());
        read(users,regular).andExpect(status().isForbidden());
        write(users, regular, Map.of("details",details("other",Role.SUPER_ADMIN,true),"password",secret))
            .andExpect(status().isForbidden());
        write("/auth/register",regular,Map.of()).andExpect(status().isForbidden());
        write(users+"/"+editor.getId(),regular,details("editor",Role.SUPER_ADMIN,true)).andExpect(status().isForbidden());
        write(users+"/"+owner.getId(),root,details(name,Role.ADMIN,true)).andExpect(status().isForbidden());
        write(users+"/"+owner.getId(),root,details(name,Role.SUPER_ADMIN,false)).andExpect(status().isForbidden());
        read(users,root).andExpect(status().isOk()).andExpect(jsonPath("$[*].password").doesNotExist());
        read("/training/admin",root).andExpect(status().isOk());
    }

    @Test void onlyConfirmedSuperAdminsCanDeleteOtherAdministratorAccounts() throws Exception {
        var editor = account("editor", Role.ADMIN, secret);
        var user = account("user", Role.USER, secret);
        var temporary = accounts.save(Admin.builder().username("temporary")
            .role(Role.SUPER_ADMIN).password(encoder.encode(secret)).temporaryPassword(true).build());
        var editorSession = session("editor", secret);
        var temporarySession = new Cookie("cookie-auth", jwt.generateToken(temporary));
        String path = users + "/" + editor.getId();
        String self = users + "/" + owner.getId();
        String nonAdmin = users + "/" + user.getId();

        mvc.perform(delete(path).servletPath(path).cookie(root)).andExpect(status().isForbidden());
        mvc.perform(delete(path).servletPath(path).cookie(editorSession).with(csrf())).andExpect(status().isForbidden());
        mvc.perform(delete(path).servletPath(path).cookie(temporarySession).with(csrf())).andExpect(status().isForbidden());
        mvc.perform(delete(self).servletPath(self).cookie(root).with(csrf())).andExpect(status().isForbidden());
        mvc.perform(delete(nonAdmin).servletPath(nonAdmin).cookie(root).with(csrf())).andExpect(status().isNotFound());

        mvc.perform(delete(path).servletPath(path).cookie(root).with(csrf())).andExpect(status().isNoContent());
        assertThat(accounts.existsById(editor.getId())).isFalse();
        assertThat(accounts.existsById(user.getId())).isTrue();
        read("/auth/me", editorSession).andExpect(status().isUnauthorized());
        authenticate("editor", secret).andExpect(status().isUnauthorized());
        read(users, root).andExpect(status().isOk());
    }

    @Test void lifecycleRevokesOldSessionsAndRequiresRotation() throws Exception {
        var details = details("editor",Role.ADMIN,true);
        write(users,root,Map.of("details",details,"password","short")).andExpect(status().isBadRequest());
        write(users,root,Map.of("details",details,"password",secret)).andExpect(status().isOk());
        var target = accounts.findByUsername("editor").orElseThrow();
        assertThat(encoder.matches(secret,target.getPassword())).isTrue();
        String path = users+"/"+target.getId();
        var first = session("editor",secret);
        read("/auth/me",first).andExpect(jsonPath("$.temporaryPassword").value(true));
        read("/training/admin",first).andExpect(status().isForbidden());
        String next = UUID.randomUUID().toString();
        write("/auth/password",first,Map.of("currentPassword",secret,"password",next)).andExpect(status().isNoContent());
        read("/auth/me",first).andExpect(status().isUnauthorized());
        authenticate("editor",secret).andExpect(status().isUnauthorized());
        var active = session("editor",next);
        write(path,root,details("updated",Role.SUPER_ADMIN,true)).andExpect(status().isOk());
        read(users,active).andExpect(status().isUnauthorized());
        var elevated = session("updated",next);
        read(users,elevated).andExpect(status().isOk());
        write(path+"/password",root,Map.of("password",secret)).andExpect(status().isOk());
        read(users,elevated).andExpect(status().isUnauthorized());
        authenticate("updated",next).andExpect(status().isUnauthorized());
        var reset = session("updated",secret);
        read(users,reset).andExpect(status().isForbidden());
        write(path,root,details("updated",Role.ADMIN,false)).andExpect(status().isOk());
        authenticate("updated",secret).andExpect(status().isUnauthorized());
        write(path,root,details("updated",Role.ADMIN,true)).andExpect(status().isOk());
        read("/auth/me",reset).andExpect(status().isUnauthorized());
        session("updated",secret);
    }

    @Test void browserLoginDoesNotExposeBearerToken() throws Exception {
        mvc.perform(post(login).servletPath(login).with(csrf()).header("Origin","http://localhost")
            .contentType("application/json").content(json.writeValueAsBytes(Map.of("username",name,"password",secret))))
            .andExpect(status().isOk()).andExpect(cookie().httpOnly("cookie-auth",true))
            .andExpect(content().string(""));
    }

    @Test void validatesLoginRequestBody() throws Exception {
        for (String body : java.util.List.of("", "{", "null", "[]")) {
            mvc.perform(post(login).servletPath(login).with(csrf()).contentType("application/json").content(body))
                .andExpect(status().isBadRequest()).andExpect(cookie().doesNotExist("cookie-auth"));
        }
        for (String body : java.util.List.of("{}", "{\"username\":\"owner@example.org\"}",
                "{\"username\":\" \",\"password\":\" \"}")) {
            mvc.perform(post(login).servletPath(login).with(csrf()).contentType("application/json").content(body))
                .andExpect(status().isUnauthorized()).andExpect(cookie().doesNotExist("cookie-auth"));
        }
        authenticate(name, UUID.randomUUID().toString()).andExpect(status().isUnauthorized());
    }

    @Test void gatesEveryProtectedRoute(@org.springframework.beans.factory.annotation.Value("${app.security.jwt-secret}") String key) throws Exception {
        var editor = account("editor", Role.ADMIN, secret);
        var regular = session("editor", secret);
        var signingKey = io.jsonwebtoken.security.Keys.hmacShaKeyFor(java.util.Base64.getDecoder().decode(key));
        String expired = io.jsonwebtoken.Jwts.builder().setSubject(name)
            .claim("uid", owner.getId()).claim("version", owner.getVersion())
            .setExpiration(new java.util.Date(System.currentTimeMillis() - 60000)).signWith(signingKey).compact();

        record Route(HttpMethod method, String path, boolean management) {}
        var routes = java.util.List.of(
            new Route(HttpMethod.GET, "/auth/me", false),
            new Route(HttpMethod.POST, "/auth/password", false),
            new Route(HttpMethod.GET, users, true),
            new Route(HttpMethod.POST, users, true),
            new Route(HttpMethod.PUT, users + "/" + editor.getId(), true),
            new Route(HttpMethod.POST, users + "/" + editor.getId() + "/password", true),
            new Route(HttpMethod.POST, "/news", false),
            new Route(HttpMethod.PUT, "/news/1", false),
            new Route(HttpMethod.DELETE, "/news/1", false),
            new Route(HttpMethod.POST, "/projects", false),
            new Route(HttpMethod.PUT, "/projects/00000000-0000-0000-0000-000000000001", false),
            new Route(HttpMethod.DELETE, "/projects/00000000-0000-0000-0000-000000000001", false),
            new Route(HttpMethod.POST, "/projects/media", false),
            new Route(HttpMethod.GET, "/opportunities/admin", false),
            new Route(HttpMethod.POST, "/opportunities/admin", false),
            new Route(HttpMethod.PUT, "/opportunities/admin/1", false),
            new Route(HttpMethod.DELETE, "/opportunities/admin/1", false),
            new Route(HttpMethod.GET, "/training/admin", false),
            new Route(HttpMethod.POST, "/training/admin", false),
            new Route(HttpMethod.PUT, "/training/admin/1", false),
            new Route(HttpMethod.DELETE, "/training/admin/1", false)
        );
        for (var route : routes) {
            var method = route.method();
            var path = route.path();
            mvc.perform(request(method, path).servletPath(path)).andExpect(status().isUnauthorized());
            for (String token : java.util.List.of("invalid", expired)) {
                mvc.perform(request(method, path).servletPath(path).header("Authorization", "Bearer " + token))
                    .andExpect(status().isUnauthorized());
            }
            if (route.management()) {
                mvc.perform(request(method, path).servletPath(path).cookie(regular).with(csrf()))
                    .andExpect(status().isForbidden());
            }
        }
    }

    @Test void logoutRevokesCookieAndBearer() throws Exception {
        var cookie = session(name,secret);
        write("/auth/logout",cookie,Map.of()).andExpect(status().isOk()).andExpect(cookie().maxAge("cookie-auth",0));
        read(users,cookie).andExpect(status().isUnauthorized());
        mvc.perform(get(users).servletPath(users).header("Authorization","Bearer "+cookie.getValue()))
            .andExpect(status().isUnauthorized());
        read(users,new Cookie("cookie-auth","malformed")).andExpect(status().isUnauthorized());
    }

    @Test void defaultIsBlockedAndRetiredOnlyAfterVerifiedAccess() throws Exception {
        String legacy = "admin";
        account(legacy,Role.ADMIN,legacy);
        authenticate(legacy,legacy).andExpect(status().isUnauthorized());
        assertThat(accounts.findByUsername(legacy).orElseThrow().isActive()).isTrue();
        session(name,secret);
        assertThat(accounts.findByUsername(legacy).orElseThrow().isActive()).isFalse();
    }

    @Test void bootstrapRequiresProofAndIsRepeatable() {
        accounts.deleteAll();
        service.bootstrap(name,secret);
        service.bootstrap(name,secret);
        assertThat(accounts.count()).isOne();
        assertThat(accounts.findByUsername(name).orElseThrow().isTemporaryPassword()).isTrue();
        account("editor",Role.ADMIN,secret);
        assertThatThrownBy(() -> service.bootstrap("editor",UUID.randomUUID().toString())).isInstanceOf(IllegalStateException.class);
        service.bootstrap("editor",secret);
        assertThat(accounts.findByUsername("editor").orElseThrow().getRole()).isEqualTo(Role.SUPER_ADMIN);
    }
    @Test void rejectsExpiredAndLegacySessions(@org.springframework.beans.factory.annotation.Value("${app.security.jwt-secret}") String key) throws Exception {
        var signingKey = io.jsonwebtoken.security.Keys.hmacShaKeyFor(java.util.Base64.getDecoder().decode(key));
        var token = io.jsonwebtoken.Jwts.builder().setSubject(name);
        String old = token.setExpiration(new java.util.Date(System.currentTimeMillis()+60000)).signWith(signingKey).compact();
        String expired = token.claim("uid",owner.getId()).claim("version",owner.getVersion())
            .setExpiration(new java.util.Date(System.currentTimeMillis()-60000)).signWith(signingKey).compact();
        for (String value : java.util.List.of(old,expired)) {
            read(users,new Cookie("cookie-auth",value)).andExpect(status().isUnauthorized());
        }
    }

    @Test void migrationPreservesLegacyAndCurrentAccounts() throws Exception {
        var migration = java.nio.file.Files.readString(java.nio.file.Path.of("../../deploy/staging/migrations/005-admin-access.sql"));
        try (var db = java.sql.DriverManager.getConnection("jdbc:h2:mem:adminMigration");
             var sql = db.createStatement()) {
            sql.execute("create table admins (id int primary key, role enum('ADMIN','SUPERADMIN','USER') not null)");
            sql.execute("insert into admins values (1,'SUPERADMIN'),(2,'ADMIN'),(3,'USER')");
            sql.execute(migration);
            sql.execute("update admins set active=false where id=2");
            sql.execute(migration);
            try (var rows = sql.executeQuery("select role, active from admins order by id")) {
                for (String role : java.util.List.of("SUPER_ADMIN","ADMIN","USER")) {
                    assertThat(rows.next()).isTrue();
                    assertThat(rows.getString(1)).isEqualTo(role);
                    assertThat(rows.getBoolean(2)).isEqualTo(!role.equals("ADMIN"));
                }
                assertThat(rows.next()).isFalse();
            }
        }
    }
}
