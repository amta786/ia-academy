package com.edusphere.erp.repository;

import com.edusphere.erp.entity.Homework;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface HomeworkRepository extends JpaRepository<Homework, String> {
    List<Homework> findByTenantId(String tenantId);
    Optional<Homework> findByIdAndTenantId(String id, String tenantId);
}
