package com.edusphere.erp.controller;

import com.edusphere.erp.entity.SchoolNotification;
import com.edusphere.erp.multitenancy.TenantContext;
import com.edusphere.erp.repository.SchoolNotificationRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/school/notifications")
public class NotificationController {

    private final SchoolNotificationRepository notificationRepository;

    public NotificationController(SchoolNotificationRepository notificationRepository) {
        this.notificationRepository = notificationRepository;
    }

    @GetMapping
    public List<SchoolNotification> listNotifications() {
        String tenantId = TenantContext.requireTenantId();
        return notificationRepository.findByTenantId(tenantId);
    }

    @PostMapping
    public ResponseEntity<SchoolNotification> sendNotification(@RequestBody SchoolNotification notif) {
        String tenantId = TenantContext.requireTenantId();
        notif.setTenantId(tenantId);
        return ResponseEntity.status(201).body(notificationRepository.save(notif));
    }
}
