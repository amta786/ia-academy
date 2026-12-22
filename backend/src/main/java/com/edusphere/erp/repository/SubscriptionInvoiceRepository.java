package com.edusphere.erp.repository;

import com.edusphere.erp.entity.SubscriptionInvoice;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface SubscriptionInvoiceRepository extends JpaRepository<SubscriptionInvoice, String> {
    List<SubscriptionInvoice> findByTenantId(String tenantId);
}
