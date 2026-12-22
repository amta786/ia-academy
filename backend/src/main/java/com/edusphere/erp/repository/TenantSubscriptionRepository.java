package com.edusphere.erp.repository;

import com.edusphere.erp.entity.TenantSubscription;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface TenantSubscriptionRepository extends JpaRepository<TenantSubscription, String> {
    List<TenantSubscription> findByTenantIdOrderByCreatedAtDesc(String tenantId);
}
