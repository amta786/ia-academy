package com.edusphere.erp.controller;

import com.edusphere.erp.entity.AttendanceRecord;
import com.edusphere.erp.multitenancy.TenantContext;
import com.edusphere.erp.repository.AttendanceRecordRepository;
import com.edusphere.erp.repository.StudentRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/school/attendance")
public class AttendanceController {

    private final AttendanceRecordRepository attendanceRepository;
    private final StudentRepository studentRepository;

    public AttendanceController(
            AttendanceRecordRepository attendanceRepository,
            StudentRepository studentRepository
    ) {
        this.attendanceRepository = attendanceRepository;
        this.studentRepository = studentRepository;
    }

    @GetMapping
    public List<AttendanceRecord> listAttendance() {
        String tenantId = TenantContext.requireTenantId();
        return attendanceRepository.findByTenantId(tenantId);
    }

    @PostMapping
    public ResponseEntity<AttendanceRecord> markAttendance(@RequestBody AttendanceRecord record) {
        String tenantId = TenantContext.requireTenantId();
        record.setTenantId(tenantId);

        AttendanceRecord toSave = attendanceRepository
                .findByTenantIdAndStudentIdAndDate(tenantId, record.getStudentId(), record.getDate())
                .map(existing -> {
                    existing.setStatus(record.getStatus());
                    existing.setMethod(record.getMethod() != null ? record.getMethod() : existing.getMethod());
                    existing.setClassName(record.getClassName() != null ? record.getClassName() : existing.getClassName());
                    existing.setSection(record.getSection() != null ? record.getSection() : existing.getSection());
                    return existing;
                })
                .orElse(record);

        AttendanceRecord saved = attendanceRepository.save(toSave);

        // Recalculate student's overall attendance percentage in PostgreSQL
        List<AttendanceRecord> history = attendanceRepository.findByTenantIdAndStudentId(tenantId, saved.getStudentId());
        if (!history.isEmpty()) {
            long presentOrLate = history.stream()
                    .filter(a -> "Present".equalsIgnoreCase(a.getStatus()) || "Late".equalsIgnoreCase(a.getStatus()))
                    .count();
            double pct = Math.round((presentOrLate * 1000.0) / history.size()) / 10.0;
            studentRepository.findByIdAndTenantId(saved.getStudentId(), tenantId).ifPresent(student -> {
                student.setAttendancePercentage(pct);
                studentRepository.save(student);
            });
        }

        return ResponseEntity.status(201).body(saved);
    }
}
