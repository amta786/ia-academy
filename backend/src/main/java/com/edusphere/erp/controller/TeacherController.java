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
        String name = optStr(body.get("name"));
        String email = optStr(body.get("email"));
        if (name.isEmpty() || email.isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("error", "Teacher name and email are required."));
        }

        Teacher t = new Teacher();
        String requestedId = optStr(body.get("id"));
        if (!requestedId.isEmpty() && teacherRepository.findById(requestedId).isEmpty()) {
            t.setId(requestedId);
        }
        t.setTenantId(tenantId);
        t.setName(name);
        t.setEmail(email);
        t.setEmployeeId(optStr(body.get("employeeId")));
        t.setPhone(optStr(body.get("phone")));
        t.setQualification(optStr(body.get("qualification")));
        Object exp = body.get("experienceYears");
        if (exp != null) {
            try {
                t.setExperienceYears(Integer.parseInt(String.valueOf(exp)));
            } catch (NumberFormatException ignored) {
                t.setExperienceYears(1);
            }
        }
        String status = optStr(body.get("status"));
        if (!List.of("Active", "On Leave", "Substitute").contains(status)) status = "Active";
        t.setStatus(status);
        t.setSubjectsJson(toJsonArray(body.get("subjects")));
        t.setAssignedClassesJson(toJsonArray(body.get("assignedClasses")));

        Teacher saved = teacherRepository.save(t);
        return ResponseEntity.status(201).body(toDto(saved));
    }

    @PutMapping("/{id}")
    public ResponseEntity<Map<String, Object>> updateTeacher(@PathVariable String id, @RequestBody Map<String, Object> body) {
        String tenantId = TenantContext.requireTenantId();
        Optional<Teacher> opt = teacherRepository.findByIdAndTenantId(id, tenantId);
        if (opt.isEmpty()) {
            return ResponseEntity.notFound().build();
        }
        Teacher t = opt.get();
        String name = optStr(body.get("name"));
        if (!name.isEmpty()) t.setName(name);
        String email = optStr(body.get("email"));
        if (!email.isEmpty()) t.setEmail(email);
        if (body.containsKey("phone")) t.setPhone(optStr(body.get("phone")));
        if (body.containsKey("qualification")) t.setQualification(optStr(body.get("qualification")));
        if (body.containsKey("experienceYears") && body.get("experienceYears") != null) {
            try {
                t.setExperienceYears(Integer.parseInt(String.valueOf(body.get("experienceYears"))));
            } catch (NumberFormatException ignored) {
            }
        }
        if (body.containsKey("status")) {
            String status = optStr(body.get("status"));
            if (List.of("Active", "On Leave", "Substitute").contains(status)) t.setStatus(status);
        }
        if (body.containsKey("subjects")) t.setSubjectsJson(toJsonArray(body.get("subjects")));
        if (body.containsKey("assignedClasses")) t.setAssignedClassesJson(toJsonArray(body.get("assignedClasses")));

        Teacher saved = teacherRepository.save(t);
        return ResponseEntity.ok(toDto(saved));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteTeacher(@PathVariable String id) {
        String tenantId = TenantContext.requireTenantId();
        Optional<Teacher> opt = teacherRepository.findByIdAndTenantId(id, tenantId);
        if (opt.isEmpty()) {
            return ResponseEntity.notFound().build();
        }
        teacherRepository.delete(opt.get());
        return ResponseEntity.noContent().build();
    }

    private String optStr(Object raw) {
        if (raw == null) return "";
        return String.valueOf(raw).trim();
    }

    private String toJsonArray(Object raw) {
        try {
            if (raw instanceof List<?> list) {
                List<String> cleaned = list.stream()
                        .filter(Objects::nonNull)
                        .map(Object::toString)
                        .map(String::trim)
                        .filter(x -> !x.isEmpty())
                        .toList();
                return objectMapper.writeValueAsString(cleaned);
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
