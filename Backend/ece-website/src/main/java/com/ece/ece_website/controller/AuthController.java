package com.ece.ece_website.controller;

import com.ece.ece_website.dto.AuthenticationRequest;
import com.ece.ece_website.dto.AuthenticationResponse;
import com.ece.ece_website.entity.Admin;
import com.ece.ece_website.service.AuthService;
import com.ece.ece_website.service.AdminService;
import com.ece.ece_website.service.AdminService.View;
import com.ece.ece_website.service.AdminService.Details;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PathVariable;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.web.bind.annotation.RequestHeader;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseCookie;
import java.util.Map;

@RestController
@RequestMapping("/auth")
@RequiredArgsConstructor
public class AuthController {
    private final AuthService authService;
    private final AdminService admins;
    @Value("${app.security.cookie-secure:true}")
    private boolean secureCookies;

    @GetMapping("/csrf")
    public Map<String, String> csrf(CsrfToken token, HttpServletResponse response) {
        response.setHeader("Cache-Control", "no-store");
        return Map.of("token", token.getToken(), "headerName", token.getHeaderName());
    }

    @GetMapping("/me")
    public View me(@AuthenticationPrincipal Admin admin, HttpServletResponse response) {
        response.setHeader("Cache-Control", "no-store");
        return View.of(admin);
    }

    @PostMapping("/authenticate")
    public ResponseEntity<AuthenticationResponse> auth(@RequestBody AuthenticationRequest request,
                                                       @RequestHeader(value = "Origin", required = false) String origin,
                                                       HttpServletResponse response) {
        AuthenticationResponse authenticationResponse = authService.authenticate(request);

        setAuthCookie(response, authenticationResponse.getToken(), 4 * 60 * 60);

        response.setHeader("Cache-Control", "no-store");
        // Browser POSTs use only the HttpOnly cookie. Keep the token response for non-browser clients.
        if (origin != null) return ResponseEntity.ok().build();
        return ResponseEntity.ok(authenticationResponse);
    }

    @PostMapping("/logout")
    public ResponseEntity<Void> logout(@AuthenticationPrincipal Admin account, HttpServletResponse response) {
        if (account != null) admins.logout(account);
        setAuthCookie(response, "", 0);
        return ResponseEntity.ok().build();
    }

    public record Password(String currentPassword, String password) {
        @Override public String toString() { return "[redacted]"; }
    }

    public record NewAdmin(Details details, String password) {
        @Override public String toString() { return "[redacted]"; }
    }

    @PostMapping("/password")
    public ResponseEntity<Void> change(@AuthenticationPrincipal Admin actor, @RequestBody Password body,
                                       HttpServletResponse response) {
        admins.changePassword(actor, body.currentPassword(), body.password());
        setAuthCookie(response, "", 0);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/admins")
    public java.util.List<View> list() {
        return admins.list();
    }

    @PostMapping("/admins")
    public View create(@AuthenticationPrincipal Admin actor, @RequestBody NewAdmin body) {
        return admins.manage(actor, null, body.details(), body.password());
    }

    @PutMapping("/admins/{id}")
    public View update(@AuthenticationPrincipal Admin actor, @PathVariable int id, @RequestBody Details details) {
        return admins.manage(actor, id, details, null);
    }

    @DeleteMapping("/admins/{id}")
    public ResponseEntity<Void> delete(@AuthenticationPrincipal Admin actor, @PathVariable int id) {
        admins.delete(actor, id);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/admins/{id}/password")
    public View reset(@AuthenticationPrincipal Admin actor, @PathVariable int id, @RequestBody Password body) {
        return admins.manage(actor, id, null, body.password());
    }

    private void setAuthCookie(HttpServletResponse response, String token, long seconds) {
        response.addHeader("Set-Cookie", ResponseCookie.from("cookie-auth", token)
                .httpOnly(true).secure(secureCookies).sameSite("Strict").path("/").maxAge(seconds).build().toString());
    }
}
