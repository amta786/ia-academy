package com.edusphere.erp.repository;

import com.edusphere.erp.entity.Tenant;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface TenantRepository extends JpaRepository<Tenant, String> {
    Optional<Tenant> findBySlug(String slug);
    Optional<Tenant> findBySchoolCode(String schoolCode);
    List<Tenant> findByStatus(String status);
}
