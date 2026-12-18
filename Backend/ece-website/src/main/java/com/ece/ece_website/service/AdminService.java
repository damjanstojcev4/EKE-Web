package com.ece.ece_website.service;

import com.ece.ece_website.entity.Admin;
import com.ece.ece_website.entity.Role;
import com.ece.ece_website.repository.AdminRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.nio.charset.StandardCharsets;
import java.util.List;

import static org.springframework.http.HttpStatus.*;

@Service
@Transactional
@RequiredArgsConstructor
@Slf4j
public class AdminService {
    private final AdminRepository repository;
    private final PasswordEncoder encoder;

    public record Details(String username, Role role, Boolean active) {}
    public record View(int id, String username, Role role, boolean active, boolean temporaryPassword) {
        public static View of(Admin a) {
            return new View(a.getId(), a.getUsername(), a.getRole(), a.isActive(), a.isTemporaryPassword());
        }
    }

    public List<View> list() {
        return repository.findAll().stream().filter(a -> a.getRole() != Role.USER).map(View::of).toList();
    }

    // Only the offline CLI calls this. Never grant privileges to an unverified existing identity.
    public void bootstrap(String username, String password) {
        validateName(username);
        var accounts = repository.lockAccounts();
        var matches = accounts.stream().filter(a -> username.equalsIgnoreCase(a.getUsername())).toList();
        if (matches.isEmpty()) {
            var created = create(username, Role.SUPER_ADMIN, password);
            log.info("Offline bootstrap created SUPER_ADMIN id={}", created.getId());
            return;
        }
        if (matches.size() != 1 || !matches.get(0).isActive() || !username.equals(matches.get(0).getUsername())
                || !encoder.matches(password, matches.get(0).getPassword())) {
            throw new IllegalStateException("Existing identity ambiguous, inactive or not verified.");
        }
        var existing = matches.get(0);
        log.info("Offline bootstrap verified id={} previousRole={} role=SUPER_ADMIN", existing.getId(), existing.getRole());
        existing.setRole(Role.SUPER_ADMIN);
    }

    private Admin create(String username, Role role, String password) {
        validatePassword(password, username);
        return repository.save(Admin.builder().username(username).role(role)
            .temporaryPassword(true).password(encoder.encode(password)).build());
    }

    private void validateName(String username) {
        if (username == null || !username.matches("[^\\s\\p{Cntrl}]{1,100}") || username.equalsIgnoreCase("admin"))
            throw new ResponseStatusException(BAD_REQUEST, "Choose a non-reserved username without spaces (up to 100 characters).");
    }

    private void validatePassword(String value, String username) {
        if (value == null || value.strip().length() < 15 || value.getBytes(StandardCharsets.UTF_8).length > 72
                || value.equalsIgnoreCase(username) || value.indexOf(0) >= 0)
            throw new ResponseStatusException(BAD_REQUEST, "Use at least 15 characters and at most 72 UTF-8 bytes. Avoid your username.");
    }

    // Lock in a consistent order before checking the actor and the last confirmed Super Admin.
    private Admin current(List<Admin> accounts, Admin principal) {
        return accounts.stream().filter(a -> a.getId().equals(principal.getId()) && a.isActive()
                && a.getVersion() == principal.getVersion()).findFirst()
                .orElseThrow(() -> new ResponseStatusException(UNAUTHORIZED));
    }

    private Admin managementActor(List<Admin> accounts, Admin principal, Integer id) {
        var actor = current(accounts, principal);
        if (actor.getRole() != Role.SUPER_ADMIN || actor.isTemporaryPassword() || actor.getId().equals(id))
            throw new ResponseStatusException(FORBIDDEN);
        return actor;
    }

    private Admin managedAccount(List<Admin> accounts, int id) {
        return accounts.stream()
            .filter(a -> id == a.getId() && a.getRole() != Role.USER).findFirst()
            .orElseThrow(() -> new ResponseStatusException(NOT_FOUND));
    }

    public void delete(Admin principal, int id) {
        var accounts = repository.lockAccounts();
        var actor = managementActor(accounts, principal, id);
        repository.delete(managedAccount(accounts, id));
        log.info("Admin actor={} deleted account id={}", actor.getId(), id);
    }

    public View manage(Admin principal, Integer id, Details details, String password) {
        var accounts = repository.lockAccounts();
        var actor = managementActor(accounts, principal, id);
        Admin target = id == null ? null : managedAccount(accounts, id);
        if (details != null) {
            validateName(details.username());
            if (details.role() == null || details.role() == Role.USER || details.active() == null)
                throw new ResponseStatusException(BAD_REQUEST, "Select an administrative role and status.");
            if (accounts.stream().anyMatch(a -> !a.getId().equals(id) && a.getUsername().equalsIgnoreCase(details.username())))
                throw new ResponseStatusException(CONFLICT, "Username already in use.");
            if (target == null) target = create(details.username(), details.role(), password);
            if (isDefault(target))
                throw new ResponseStatusException(CONFLICT, "Reset the legacy password before changing this account.");
            target.setUsername(details.username());
            target.setRole(details.role());
            target.setActive(details.active());
        } else {
            if (target == null) throw new ResponseStatusException(BAD_REQUEST);
            replacePassword(target, password, true);
        }
        log.info("Admin actor={} target={} role={} active={} passwordIssued={}", actor.getId(), target.getId(),
            target.getRole(), target.isActive(), password != null);
        return View.of(target);
    }

    private void replacePassword(Admin account, String value, boolean temporary) {
        validatePassword(value, account.getUsername());
        if (encoder.matches(value, account.getPassword()))
            throw new ResponseStatusException(BAD_REQUEST, "Choose a different password.");
        account.setPassword(encoder.encode(value));
        account.setTemporaryPassword(temporary);
    }

    public void changePassword(Admin principal, String oldPassword, String password) {
        var accounts = repository.lockAccounts();
        var account = current(accounts, principal);
        if (oldPassword == null || !encoder.matches(oldPassword, account.getPassword()))
            throw new ResponseStatusException(BAD_REQUEST, "Current password is incorrect.");
        replacePassword(account, password, false);
        retireDefault(account, accounts);
        log.info("Password changed id={}", account.getId());
    }

    public void confirmAccess(Admin principal) {
        if (principal.getRole() != Role.SUPER_ADMIN || principal.isTemporaryPassword()) return;
        var accounts = repository.lockAccounts();
        retireDefault(current(accounts, principal), accounts);
    }

    private boolean isDefault(Admin account) {
        return "admin".equalsIgnoreCase(account.getUsername())
            && encoder.matches(account.getUsername().toLowerCase(java.util.Locale.ROOT), account.getPassword());
    }

    private void retireDefault(Admin confirmed, List<Admin> accounts) {
        if (confirmed.getRole() != Role.SUPER_ADMIN || confirmed.isTemporaryPassword()) return;
        for (var account : accounts) {
            if (!account.getId().equals(confirmed.getId()) && account.isActive()
                    && isDefault(account)) {
                account.setActive(false);
                log.info("Retired default account id={} confirmedSuperAdmin={}", account.getId(), confirmed.getId());
            }
        }
    }

    public void logout(Admin principal) {
        repository.revokeSessions(principal.getId(), principal.getVersion());
    }
}
