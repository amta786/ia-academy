package com.edusphere.erp.controller;

import com.edusphere.erp.entity.Tenant;
import com.edusphere.erp.repository.TenantRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/platform/tenants")
@PreAuthorize("hasRole('PLATFORM_SUPER_ADMIN')")
public class PlatformTenantController {

    private final TenantRepository tenantRepository;

    public PlatformTenantController(TenantRepository tenantRepository) {
        this.tenantRepository = tenantRepository;
    }

    @PostMapping
    @PreAuthorize("hasAuthority('manage_schools')")
    public ResponseEntity<Tenant> registerTenant(@RequestBody Tenant tenant) {
        tenant.setId("TEN-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase());
        tenant.setDashboardUrl("/s/" + tenant.getSlug());
        return ResponseEntity.status(201).body(tenantRepository.save(tenant));
    }

    @GetMapping
    public List<Tenant> listTenants() {
        return tenantRepository.findAll();
    }

    @GetMapping("/{tenantId}")
    public ResponseEntity<Tenant> getTenant(@PathVariable String tenantId) {
        return tenantRepository.findById(tenantId)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PutMapping("/{tenantId}")
    @PreAuthorize("hasAuthority('manage_schools')")
    public ResponseEntity<Tenant> updateTenant(@PathVariable String tenantId, @RequestBody Tenant payload) {
        return tenantRepository.findById(tenantId).map(existing -> {
            existing.setName(payload.getName());
            existing.setStudentCapacity(payload.getStudentCapacity());
            existing.setPrincipalName(payload.getPrincipalName());
            existing.setEmail(payload.getEmail());
            return ResponseEntity.ok(tenantRepository.save(existing));
        }).orElse(ResponseEntity.notFound().build());
    }

    @PatchMapping("/{tenantId}/status")
    @PreAuthorize("hasAuthority('manage_schools')")
    public ResponseEntity<Tenant> updateStatus(@PathVariable String tenantId, @RequestBody Map<String, String> body) {
        return tenantRepository.findById(tenantId).map(existing -> {
            existing.setStatus(body.getOrDefault("status", existing.getStatus()));
            return ResponseEntity.ok(tenantRepository.save(existing));
        }).orElse(ResponseEntity.notFound().build());
    }

    @PostMapping("/{tenantId}/invite-admin")
    @PreAuthorize("hasAuthority('manage_schools')")
    public ResponseEntity<Map<String, Object>> inviteAdmin(@PathVariable String tenantId, @RequestBody Map<String, String> body) {
        return ResponseEntity.ok(Map.of(
                "tenantId", tenantId,
                "email", body.getOrDefault("email", ""),
                "invitationToken", "inv_" + UUID.randomUUID().toString().replace("-", "").substring(0, 16)
        ));
    }

    @PostMapping("/{tenantId}/reset-access")
    @PreAuthorize("hasAuthority('manage_schools')")
    public ResponseEntity<Map<String, Object>> resetAccess(@PathVariable String tenantId) {
        return ResponseEntity.ok(Map.of(
                "tenantId", tenantId,
                "resetToken", "rst_" + UUID.randomUUID().toString().replace("-", "").substring(0, 20)
        ));
    }
}
