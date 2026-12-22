package com.edusphere.erp.controller;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

@RestController
public class HealthController {

    @GetMapping({"/", "/api/health"})
    public Map<String, Object> health() {
        return Map.of(
                "service", "IA academy Multi-Tenant ERP Backend",
                "status", "UP",
                "endpoints", List.of(
                        "/api/health",
                        "/api/auth/login",
                        "/api/platform/tenants",
                        "/api/school/students",
                        "/api/school/video-meetings"
                )
        );
    }
}
