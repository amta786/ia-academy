package com.edusphere.erp.repository;

import com.edusphere.erp.entity.Student;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface StudentRepository extends JpaRepository<Student, String> {
    Optional<Student> findByAdmissionNo(String admissionNo);
    List<Student> findByClassId(String classId);
    List<Student> findByTenantId(String tenantId);
    Optional<Student> findByIdAndTenantId(String id, String tenantId);
}
