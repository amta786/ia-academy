package com.edusphere.erp.controller;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@RestController
public class HealthController {

    private final JdbcTemplate jdbcTemplate;

    public HealthController(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    @GetMapping({"/", "/api/health"})
    public Map<String, Object> health() {
        Map<String, Object> response = new LinkedHashMap<>();
        response.put("service", "IA academy Multi-Tenant ERP Backend");
        response.put("status", "UP");

        try {
            Integer ok = jdbcTemplate.queryForObject("SELECT 1", Integer.class);
            Long tenantCount = jdbcTemplate.queryForObject("SELECT COUNT(*) FROM tenants", Long.class);
            Long planCount = jdbcTemplate.queryForObject("SELECT COUNT(*) FROM subscription_plans", Long.class);
            Long studentCount = jdbcTemplate.queryForObject("SELECT COUNT(*) FROM students", Long.class);
            Long teacherCount = jdbcTemplate.queryForObject("SELECT COUNT(*) FROM teachers", Long.class);
            Long attendanceCount = jdbcTemplate.queryForObject("SELECT COUNT(*) FROM attendance_records", Long.class);
            Long meetingCount = jdbcTemplate.queryForObject("SELECT COUNT(*) FROM video_meetings", Long.class);

            response.put("database", ok != null && ok == 1 ? "UP" : "DOWN");
            response.put("counts", Map.of(
                    "tenants", tenantCount != null ? tenantCount : 0L,
                    "plans", planCount != null ? planCount : 0L,
                    "students", studentCount != null ? studentCount : 0L,
                    "teachers", teacherCount != null ? teacherCount : 0L,
                    "attendance", attendanceCount != null ? attendanceCount : 0L,
                    "videoMeetings", meetingCount != null ? meetingCount : 0L
            ));
        } catch (Exception ex) {
            response.put("database", "ERROR");
            response.put("databaseError", ex.getMessage());
        }

        response.put("endpoints", List.of(
                "/api/health",
                "/api/auth/login",
                "/api/platform/tenants",
                "/api/platform/plans",
                "/api/platform/subscriptions",
                "/api/school/students",
                "/api/school/teachers",
                "/api/school/attendance",
                "/api/school/syllabus",
                "/api/school/homework",
                "/api/school/exam-results",
                "/api/school/video-meetings"
        ));
        return response;
    }
}

