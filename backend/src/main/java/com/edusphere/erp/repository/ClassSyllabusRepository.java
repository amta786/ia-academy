package com.edusphere.erp.repository;

import com.edusphere.erp.entity.ClassSyllabus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ClassSyllabusRepository extends JpaRepository<ClassSyllabus, String> {
    List<ClassSyllabus> findByTenantId(String tenantId);
    Optional<ClassSyllabus> findByIdAndTenantId(String id, String tenantId);
}
