package com.edusphere.erp.repository;

import com.edusphere.erp.entity.FeeInvoice;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface FeeInvoiceRepository extends JpaRepository<FeeInvoice, String> {
    List<FeeInvoice> findByTenantId(String tenantId);
    Optional<FeeInvoice> findByIdAndTenantId(String id, String tenantId);
}
