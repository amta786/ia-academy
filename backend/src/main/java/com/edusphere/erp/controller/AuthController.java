package com.edusphere.erp.controller;

import com.edusphere.erp.entity.Tenant;
import com.edusphere.erp.entity.TenantAdmin;
import com.edusphere.erp.multitenancy.JwtTokenService;
import com.edusphere.erp.repository.TenantAdminRepository;
import com.edusphere.erp.repository.TenantRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final JwtTokenService tokenService;
    private final TenantRepository tenantRepository;
    private final TenantAdminRepository tenantAdminRepository;

    public AuthController(
            JwtTokenService tokenService,
            TenantRepository tenantRepository,
            TenantAdminRepository tenantAdminRepository
    ) {
        this.tokenService = tokenService;
        this.tenantRepository = tenantRepository;
        this.tenantAdminRepository = tenantAdminRepository;
    }

    @PostMapping("/login")
    public ResponseEntity<Map<String, Object>> login(@RequestBody Map<String, String> body) {
        String email = body.getOrDefault("email", "").trim().toLowerCase();
        String schoolSlug = body.getOrDefault("schoolSlug", "").trim().toLowerCase();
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

        String resolvedTenantId = null;
        String resolvedRole = "school_admin";
        String resolvedUserId = "u2";

        if ("admin@iaacademy.edu".equals(email)) {
            resolvedTenantId = "TEN-2026-0001";
            resolvedRole = "school_admin";
            resolvedUserId = "u2";
        } else if ("teacher@iaacademy.edu".equals(email)) {
            resolvedTenantId = "TEN-2026-0001";
            resolvedRole = "teacher";
            resolvedUserId = "u4";
        } else if ("rohan.admin@greenvalleyschool.edu".equals(email)) {
            resolvedTenantId = "TEN-2026-0002";
            resolvedRole = "school_admin";
            resolvedUserId = "u-gv-1";
        } else {
            Optional<TenantAdmin> adminOpt = tenantAdminRepository.findFirstByEmailIgnoreCase(email);
            if (adminOpt.isPresent()) {
                resolvedTenantId = adminOpt.get().getTenantId();
                resolvedUserId = adminOpt.get().getId();
            }
        }

        if (resolvedTenantId == null) {
            return ResponseEntity.status(401).body(Map.of("error", "Invalid credentials"));
        }

        Optional<Tenant> tenantOpt = tenantRepository.findById(resolvedTenantId);
        if (tenantOpt.isPresent()) {
            Tenant t = tenantOpt.get();
            if (!schoolSlug.isEmpty() && !schoolSlug.equalsIgnoreCase(t.getSlug())) {
                return ResponseEntity.status(403).body(Map.of("error", "Cross-tenant login denied."));
            }
            if ("Suspended".equalsIgnoreCase(t.getStatus()) || "Deactivated".equalsIgnoreCase(t.getStatus())) {
                return ResponseEntity.status(403).body(Map.of("error", "Access denied: school is " + t.getStatus()));
            }
        }

        String token = tokenService.issueToken(
                resolvedUserId,
                "ROLE_" + resolvedRole.toUpperCase(),
                List.of("ROLE_" + resolvedRole.toUpperCase()),
                resolvedTenantId,
                false
        );

        return ResponseEntity.ok(Map.of(
                "token", token,
                "role", resolvedRole,
                "tenantId", resolvedTenantId,
                "isPlatformSuperAdmin", false
        ));
    }
}
