package com.edusphere.erp.repository;

import com.edusphere.erp.entity.Teacher;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface TeacherRepository extends JpaRepository<Teacher, String> {
    List<Teacher> findByTenantId(String tenantId);
    Optional<Teacher> findByIdAndTenantId(String id, String tenantId);
}
