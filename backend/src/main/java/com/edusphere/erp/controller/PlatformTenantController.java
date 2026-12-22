package com.edusphere.erp.controller;

import com.edusphere.erp.entity.Tenant;
import com.edusphere.erp.entity.TenantAdmin;
import com.edusphere.erp.repository.TenantAdminRepository;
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
    private final TenantAdminRepository tenantAdminRepository;

    public PlatformTenantController(
            TenantRepository tenantRepository,
            TenantAdminRepository tenantAdminRepository
    ) {
        this.tenantRepository = tenantRepository;
        this.tenantAdminRepository = tenantAdminRepository;
    }

    @PostMapping
    @PreAuthorize("hasAuthority('manage_schools')")
    public ResponseEntity<Tenant> registerTenant(@RequestBody Tenant tenant) {
        if (tenant.getId() == null || tenant.getId().isBlank()) {
            tenant.setId("TEN-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase());
        }
        if (tenant.getDashboardUrl() == null || tenant.getDashboardUrl().isBlank()) {
            tenant.setDashboardUrl("/s/" + tenant.getSlug());
        }
        Tenant saved = tenantRepository.save(tenant);

        if (saved.getEmail() != null && !saved.getEmail().isBlank()) {
            TenantAdmin admin = new TenantAdmin();
            admin.setTenantId(saved.getId());
            admin.setName(saved.getPrincipalName() != null ? saved.getPrincipalName() : saved.getName() + " Admin");
            admin.setEmail(saved.getEmail());
            admin.setPhone(saved.getContactNumber());
            admin.setStatus("Active");
            tenantAdminRepository.save(admin);
        }

        return ResponseEntity.status(201).body(saved);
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
            if (payload.getName() != null) existing.setName(payload.getName());
            if (payload.getStudentCapacity() != null) existing.setStudentCapacity(payload.getStudentCapacity());
            if (payload.getPrincipalName() != null) existing.setPrincipalName(payload.getPrincipalName());
            if (payload.getEmail() != null) existing.setEmail(payload.getEmail());
            if (payload.getContactNumber() != null) existing.setContactNumber(payload.getContactNumber());
            if (payload.getCity() != null) existing.setCity(payload.getCity());
            if (payload.getState() != null) existing.setState(payload.getState());
            if (payload.getCountry() != null) existing.setCountry(payload.getCountry());
            if (payload.getAcademicYear() != null) existing.setAcademicYear(payload.getAcademicYear());
            if (payload.getPlanId() != null) existing.setPlanId(payload.getPlanId());
            if (payload.getPlanCode() != null) existing.setPlanCode(payload.getPlanCode());
            if (payload.getEnabledModulesJson() != null) existing.setEnabledModulesJson(payload.getEnabledModulesJson());
            if (payload.getSubscriptionExpiryDate() != null) existing.setSubscriptionExpiryDate(payload.getSubscriptionExpiryDate());
            if (payload.getStatus() != null) existing.setStatus(payload.getStatus());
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
        String email = body.getOrDefault("email", "");
        String name = body.getOrDefault("name", "School Admin");
        if (!email.isBlank()) {
            TenantAdmin admin = new TenantAdmin();
            admin.setTenantId(tenantId);
            admin.setName(name);
            admin.setEmail(email);
            admin.setStatus("Invited");
            tenantAdminRepository.save(admin);
        }
        return ResponseEntity.ok(Map.of(
                "tenantId", tenantId,
                "email", email,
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
