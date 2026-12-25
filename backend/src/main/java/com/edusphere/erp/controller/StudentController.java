package com.edusphere.erp.controller;

import com.edusphere.erp.entity.Student;
import com.edusphere.erp.multitenancy.TenantContext;
import com.edusphere.erp.repository.StudentRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/school/students")
public class StudentController {

    private final StudentRepository studentRepository;

    public StudentController(StudentRepository studentRepository) {
        this.studentRepository = studentRepository;
    }

    @GetMapping
    public List<Student> getAllStudents() {
        String tenantId = TenantContext.requireTenantId();
        return studentRepository.findByTenantId(tenantId);
    }

    @PostMapping
    public ResponseEntity<Student> createStudent(@RequestBody Student student) {
        String tenantId = TenantContext.requireTenantId();
        student.setTenantId(tenantId);
        String adm = student.getAdmissionNo();
        if (adm == null || adm.isBlank() || studentRepository.findByAdmissionNo(adm.trim()).isPresent()) {
            student.setAdmissionNo("IA-" + UUID.randomUUID().toString().replace("-", "").substring(0, 6).toUpperCase());
        } else {
            student.setAdmissionNo(adm.trim());
        }
        return ResponseEntity.status(201).body(studentRepository.save(student));
    }

    @PutMapping("/{id}")
    public ResponseEntity<Student> updateStudent(@PathVariable String id, @RequestBody Student incoming) {
        String tenantId = TenantContext.requireTenantId();
        return studentRepository.findByIdAndTenantId(id, tenantId)
                .map(existing -> {
                    if (incoming.getName() != null && !incoming.getName().isBlank()) existing.setName(incoming.getName().trim());
                    if (incoming.getGender() != null) existing.setGender(incoming.getGender());
                    if (incoming.getDob() != null) existing.setDob(incoming.getDob());
                    if (incoming.getClassId() != null) existing.setClassId(incoming.getClassId());
                    if (incoming.getClassName() != null) existing.setClassName(incoming.getClassName());
                    if (incoming.getSection() != null) existing.setSection(incoming.getSection());
                    if (incoming.getRollNo() != null) existing.setRollNo(incoming.getRollNo());
                    if (incoming.getParentName() != null) existing.setParentName(incoming.getParentName());
                    if (incoming.getParentPhone() != null) existing.setParentPhone(incoming.getParentPhone());
                    if (incoming.getParentEmail() != null) existing.setParentEmail(incoming.getParentEmail().trim());
                    if (incoming.getAddress() != null) existing.setAddress(incoming.getAddress());
                    if (incoming.getEmergencyContact() != null) existing.setEmergencyContact(incoming.getEmergencyContact());
                    if (incoming.getAdmissionDate() != null) existing.setAdmissionDate(incoming.getAdmissionDate());
                    if (incoming.getAttendancePercentage() != null) existing.setAttendancePercentage(incoming.getAttendancePercentage());
                    return ResponseEntity.ok(studentRepository.save(existing));
                })
                .orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteStudent(@PathVariable String id) {
        String tenantId = TenantContext.requireTenantId();
        return studentRepository.findByIdAndTenantId(id, tenantId)
                .map(existing -> {
                    studentRepository.delete(existing);
                    return ResponseEntity.noContent().<Void>build();
                })
                .orElse(ResponseEntity.notFound().build());
    }

    @GetMapping("/{id}")
    public ResponseEntity<Student> getStudentById(@PathVariable String id) {
        String tenantId = TenantContext.requireTenantId();
        return studentRepository.findByIdAndTenantId(id, tenantId)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }
}
