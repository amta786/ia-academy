package com.edusphere.erp.controller;

import com.edusphere.erp.multitenancy.JwtTokenService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final JwtTokenService tokenService;

    public AuthController(JwtTokenService tokenService) {
        this.tokenService = tokenService;
    }

    @PostMapping("/login")
    public ResponseEntity<Map<String, Object>> login(@RequestBody Map<String, String> body) {
        String email = body.getOrDefault("email", "").trim().toLowerCase();
        if (email.isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("error", "Email is required"));
        }

        if ("superadmin@iaacademy.edu".equals(email)) {
            String token = tokenService.issueToken(
                    "u1",
                    "ROLE_PLATFORM_SUPER_ADMIN",
                    List.of("ROLE_PLATFORM_SUPER_ADMIN", "manage_schools", "manage_subscriptions", "view_billing"),
                    body.getOrDefault("tenantId", ""),
                    true
            );
            return ResponseEntity.ok(Map.of(
                    "token", token,
                    "role", "super_admin",
                    "isPlatformSuperAdmin", true
            ));
        }

        if ("admin@iaacademy.edu".equals(email)) {
            String tenantId = "TEN-2026-0001";
            String token = tokenService.issueToken(
                    "u2",
                    "ROLE_SCHOOL_ADMIN",
                    List.of("ROLE_SCHOOL_ADMIN"),
                    tenantId,
                    false
            );
            return ResponseEntity.ok(Map.of(
                    "token", token,
                    "role", "school_admin",
                    "tenantId", tenantId,
                    "isPlatformSuperAdmin", false
            ));
        }

        return ResponseEntity.status(401).body(Map.of("error", "Invalid credentials"));
    }
}
