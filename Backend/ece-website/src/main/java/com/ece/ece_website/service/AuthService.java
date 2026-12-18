package com.ece.ece_website.service;

import com.ece.ece_website.dto.AuthenticationRequest;
import com.ece.ece_website.dto.AuthenticationResponse;
import com.ece.ece_website.entity.Admin;
import com.ece.ece_website.entity.Role;
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.AuthenticationProvider;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.AuthenticationException;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import static org.springframework.http.HttpStatus.UNAUTHORIZED;

@Service
@RequiredArgsConstructor
public class AuthService {
    private final JwtService jwtService;
    private final AuthenticationProvider provider;
    private final AdminService admins;

    public AuthenticationResponse authenticate(AuthenticationRequest request) {
        String name = request.getUsername();
        String password = request.getPassword();
        if (name == null || name.isBlank() || password == null || password.isBlank()
                || password.getBytes(java.nio.charset.StandardCharsets.UTF_8).length > 72
                || ("admin".equalsIgnoreCase(name) && name.equalsIgnoreCase(password)))
            throw new ResponseStatusException(UNAUTHORIZED);
        try {
            var result = provider.authenticate(new UsernamePasswordAuthenticationToken(name, password));
            var account = (Admin) result.getPrincipal();
            if (account.getRole() == Role.USER) throw new ResponseStatusException(UNAUTHORIZED);
            admins.confirmAccess(account);
            return new AuthenticationResponse(jwtService.generateToken(account));
        } catch (AuthenticationException invalid) {
            throw new ResponseStatusException(UNAUTHORIZED);
        }
    }
}
