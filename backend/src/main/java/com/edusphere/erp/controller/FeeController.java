package com.edusphere.erp.controller;

import com.edusphere.erp.entity.FeeInvoice;
import com.edusphere.erp.multitenancy.TenantContext;
import com.edusphere.erp.repository.FeeInvoiceRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/school/fees")
public class FeeController {

    private final FeeInvoiceRepository feeInvoiceRepository;

    public FeeController(FeeInvoiceRepository feeInvoiceRepository) {
        this.feeInvoiceRepository = feeInvoiceRepository;
    }

    @GetMapping
    public List<FeeInvoice> listFees() {
        String tenantId = TenantContext.requireTenantId();
        return feeInvoiceRepository.findByTenantId(tenantId);
    }

    @PostMapping
    public ResponseEntity<FeeInvoice> createFee(@RequestBody FeeInvoice fee) {
        String tenantId = TenantContext.requireTenantId();
        fee.setTenantId(tenantId);
        return ResponseEntity.status(201).body(feeInvoiceRepository.save(fee));
    }

    @PostMapping("/{id}/pay")
    public ResponseEntity<FeeInvoice> payFee(@PathVariable String id) {
        String tenantId = TenantContext.requireTenantId();
        return feeInvoiceRepository.findByIdAndTenantId(id, tenantId).map(fee -> {
            fee.setPaidAmount(fee.getTotalAmount());
            fee.setStatus("Paid");
            fee.setPaymentDate(LocalDate.now().toString());
            return ResponseEntity.ok(feeInvoiceRepository.save(fee));
        }).orElse(ResponseEntity.notFound().build());
    }
}
