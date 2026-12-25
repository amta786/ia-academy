package com.edusphere.erp.controller;

import com.edusphere.erp.entity.Teacher;
import com.edusphere.erp.multitenancy.TenantContext;
import com.edusphere.erp.repository.TeacherRepository;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.*;

@RestController
@RequestMapping("/api/school/teachers")
public class TeacherController {

    private final TeacherRepository teacherRepository;
    private final ObjectMapper objectMapper = new ObjectMapper();

    public TeacherController(TeacherRepository teacherRepository) {
        this.teacherRepository = teacherRepository;
    }

    @GetMapping
    public List<Map<String, Object>> listTeachers() {
        String tenantId = TenantContext.requireTenantId();
        List<Teacher> list = teacherRepository.findByTenantId(tenantId);
        List<Map<String, Object>> out = new ArrayList<>();
        for (Teacher t : list) {
            out.add(toDto(t));
        }
        return out;
    }

    @PostMapping
    public ResponseEntity<Map<String, Object>> createTeacher(@RequestBody Map<String, Object> body) {
        String tenantId = TenantContext.requireTenantId();
        String name = String.valueOf(body.getOrDefault("name", "")).trim();
        String email = String.valueOf(body.getOrDefault("email", "")).trim();
        if (name.isEmpty() || email.isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("error", "Teacher name and email are required."));
        }

        Teacher t = new Teacher();
        t.setTenantId(tenantId);
        t.setName(name);
        t.setEmail(email);
        t.setEmployeeId(String.valueOf(body.getOrDefault("employeeId", "")).trim());
        t.setPhone(String.valueOf(body.getOrDefault("phone", "")).trim());
        t.setQualification(String.valueOf(body.getOrDefault("qualification", "")).trim());
        Object exp = body.get("experienceYears");
        if (exp != null) {
            try {
                t.setExperienceYears(Integer.parseInt(String.valueOf(exp)));
            } catch (NumberFormatException ignored) {
                t.setExperienceYears(1);
            }
        }
        String status = String.valueOf(body.getOrDefault("status", "Active"));
        if (!List.of("Active", "On Leave", "Substitute").contains(status)) status = "Active";
        t.setStatus(status);
        t.setSubjectsJson(toJsonArray(body.get("subjects")));
        t.setAssignedClassesJson(toJsonArray(body.get("assignedClasses")));

        Teacher saved = teacherRepository.save(t);
        return ResponseEntity.status(201).body(toDto(saved));
    }

    private String toJsonArray(Object raw) {
        try {
            if (raw instanceof List<?> list) {
                return objectMapper.writeValueAsString(list);
            }
            if (raw instanceof String s && !s.isBlank()) {
                List<String> items = Arrays.stream(s.split(","))
                        .map(String::trim)
                        .filter(x -> !x.isEmpty())
                        .toList();
                return objectMapper.writeValueAsString(items);
            }
        } catch (Exception ignored) {
        }
        return "[]";
    }

    private List<String> fromJsonArray(String json) {
        try {
            if (json == null || json.isBlank()) return List.of();
            return objectMapper.readValue(json, new TypeReference<List<String>>() {});
        } catch (Exception ignored) {
            return List.of();
        }
    }

    private Map<String, Object> toDto(Teacher t) {
        Map<String, Object> dto = new LinkedHashMap<>();
        dto.put("id", t.getId());
        dto.put("tenantId", t.getTenantId());
        dto.put("employeeId", t.getEmployeeId());
        dto.put("name", t.getName());
        dto.put("email", t.getEmail());
        dto.put("phone", t.getPhone() == null ? "" : t.getPhone());
        dto.put("qualification", t.getQualification() == null ? "" : t.getQualification());
        dto.put("experienceYears", t.getExperienceYears() == null ? 1 : t.getExperienceYears());
        dto.put("subjects", fromJsonArray(t.getSubjectsJson()));
        dto.put("assignedClasses", fromJsonArray(t.getAssignedClassesJson()));
        dto.put("status", t.getStatus() == null ? "Active" : t.getStatus());
        return dto;
    }
}
