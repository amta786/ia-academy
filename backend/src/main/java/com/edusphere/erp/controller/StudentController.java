package com.edusphere.erp.controller;

import com.edusphere.erp.entity.Student;
import com.edusphere.erp.multitenancy.TenantContext;
import com.edusphere.erp.repository.StudentRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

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
        return ResponseEntity.status(201).body(studentRepository.save(student));
    }

    @GetMapping("/{id}")
    public ResponseEntity<Student> getStudentById(@PathVariable String id) {
        String tenantId = TenantContext.requireTenantId();
        return studentRepository.findByIdAndTenantId(id, tenantId)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }
}
