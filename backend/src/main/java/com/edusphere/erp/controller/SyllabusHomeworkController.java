package com.edusphere.erp.controller;

import com.edusphere.erp.entity.ClassSyllabus;
import com.edusphere.erp.entity.Homework;
import com.edusphere.erp.multitenancy.TenantContext;
import com.edusphere.erp.repository.ClassSyllabusRepository;
import com.edusphere.erp.repository.HomeworkRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/school")
public class SyllabusHomeworkController {

    private final ClassSyllabusRepository syllabusRepository;
    private final HomeworkRepository homeworkRepository;

    public SyllabusHomeworkController(
            ClassSyllabusRepository syllabusRepository,
            HomeworkRepository homeworkRepository
    ) {
        this.syllabusRepository = syllabusRepository;
        this.homeworkRepository = homeworkRepository;
    }

    @GetMapping("/syllabus")
    public List<ClassSyllabus> listSyllabus() {
        String tenantId = TenantContext.requireTenantId();
        return syllabusRepository.findByTenantId(tenantId);
    }

    @PostMapping("/syllabus")
    public ResponseEntity<ClassSyllabus> createSyllabus(@RequestBody ClassSyllabus syllabus) {
        String tenantId = TenantContext.requireTenantId();
        syllabus.setTenantId(tenantId);
        return ResponseEntity.status(201).body(syllabusRepository.save(syllabus));
    }

    @PatchMapping("/syllabus/{id}")
    public ResponseEntity<ClassSyllabus> updateSyllabus(
            @PathVariable String id,
            @RequestBody Map<String, Object> body
    ) {
        String tenantId = TenantContext.requireTenantId();
        return syllabusRepository.findByIdAndTenantId(id, tenantId).map(existing -> {
            if (body.get("completionPercentage") != null) {
                existing.setCompletionPercentage(Integer.parseInt(String.valueOf(body.get("completionPercentage"))));
            }
            if (body.get("status") != null) {
                existing.setStatus(String.valueOf(body.get("status")));
            }
            if (body.get("topics") != null) {
                existing.setTopics(String.valueOf(body.get("topics")));
            }
            return ResponseEntity.ok(syllabusRepository.save(existing));
        }).orElse(ResponseEntity.notFound().build());
    }

    @GetMapping("/homework")
    public List<Homework> listHomework() {
        String tenantId = TenantContext.requireTenantId();
        return homeworkRepository.findByTenantId(tenantId);
    }

    @PostMapping("/homework")
    public ResponseEntity<Homework> createHomework(@RequestBody Homework homework) {
        String tenantId = TenantContext.requireTenantId();
        homework.setTenantId(tenantId);
        return ResponseEntity.status(201).body(homeworkRepository.save(homework));
    }
}
