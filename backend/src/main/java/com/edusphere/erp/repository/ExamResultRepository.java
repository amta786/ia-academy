package com.edusphere.erp.repository;

import com.edusphere.erp.entity.ExamResult;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ExamResultRepository extends JpaRepository<ExamResult, String> {
    List<ExamResult> findByTenantId(String tenantId);
    Optional<ExamResult> findByIdAndTenantId(String id, String tenantId);
}
