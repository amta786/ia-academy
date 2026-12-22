package com.edusphere.erp.repository;

import com.edusphere.erp.entity.AttendanceRecord;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface AttendanceRecordRepository extends JpaRepository<AttendanceRecord, String> {
    List<AttendanceRecord> findByTenantId(String tenantId);
    List<AttendanceRecord> findByTenantIdAndStudentId(String tenantId, String studentId);
    Optional<AttendanceRecord> findByTenantIdAndStudentIdAndDate(String tenantId, String studentId, String date);
}
