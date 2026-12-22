package com.edusphere.erp.repository;

import com.edusphere.erp.entity.SchoolNotification;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface SchoolNotificationRepository extends JpaRepository<SchoolNotification, String> {
    List<SchoolNotification> findByTenantId(String tenantId);
}
