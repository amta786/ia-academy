package com.edusphere.erp.repository;

import com.edusphere.erp.entity.TenantAdmin;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface TenantAdminRepository extends JpaRepository<TenantAdmin, String> {
    List<TenantAdmin> findByTenantId(String tenantId);
    Optional<TenantAdmin> findFirstByEmailIgnoreCase(String email);
}
