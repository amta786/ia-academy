package com.edusphere.erp.controller;

import com.edusphere.erp.entity.ExamResult;
import com.edusphere.erp.multitenancy.TenantContext;
import com.edusphere.erp.repository.ExamResultRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/school/exam-results")
public class ExamResultController {

    private final ExamResultRepository examResultRepository;

    public ExamResultController(ExamResultRepository examResultRepository) {
        this.examResultRepository = examResultRepository;
    }

    @GetMapping
    public List<ExamResult> listResults() {
        String tenantId = TenantContext.requireTenantId();
        return examResultRepository.findByTenantId(tenantId);
    }

    @PostMapping
    public ResponseEntity<ExamResult> saveResult(@RequestBody ExamResult result) {
        String tenantId = TenantContext.requireTenantId();
        result.setTenantId(tenantId);
        return ResponseEntity.status(201).body(examResultRepository.save(result));
    }
}
