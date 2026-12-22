package com.edusphere.erp.controller;

import com.edusphere.erp.entity.SubscriptionInvoice;
import com.edusphere.erp.entity.SubscriptionPlan;
import com.edusphere.erp.entity.TenantSubscription;
import com.edusphere.erp.repository.SubscriptionInvoiceRepository;
import com.edusphere.erp.repository.SubscriptionPlanRepository;
import com.edusphere.erp.repository.TenantRepository;
import com.edusphere.erp.repository.TenantSubscriptionRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/platform")
@PreAuthorize("hasRole('PLATFORM_SUPER_ADMIN')")
public class PlatformSubscriptionController {

    private final SubscriptionPlanRepository planRepository;
    private final TenantSubscriptionRepository subscriptionRepository;
    private final SubscriptionInvoiceRepository invoiceRepository;
    private final TenantRepository tenantRepository;

    public PlatformSubscriptionController(
            SubscriptionPlanRepository planRepository,
            TenantSubscriptionRepository subscriptionRepository,
            SubscriptionInvoiceRepository invoiceRepository,
            TenantRepository tenantRepository
    ) {
        this.planRepository = planRepository;
        this.subscriptionRepository = subscriptionRepository;
        this.invoiceRepository = invoiceRepository;
        this.tenantRepository = tenantRepository;
    }

    // Plans
    @GetMapping("/plans")
    public List<SubscriptionPlan> listPlans() {
        return planRepository.findAll();
    }

    @PostMapping("/plans")
    @PreAuthorize("hasAuthority('manage_subscriptions')")
    public ResponseEntity<SubscriptionPlan> createPlan(@RequestBody SubscriptionPlan plan) {
        return ResponseEntity.status(201).body(planRepository.save(plan));
    }

    @PutMapping("/plans/{planId}")
    @PreAuthorize("hasAuthority('manage_subscriptions')")
    public ResponseEntity<SubscriptionPlan> updatePlan(@PathVariable String planId, @RequestBody SubscriptionPlan payload) {
        return planRepository.findById(planId).map(existing -> {
            if (payload.getName() != null) existing.setName(payload.getName());
            if (payload.getTagline() != null) existing.setTagline(payload.getTagline());
            if (payload.getMonthlyPrice() != null) existing.setMonthlyPrice(payload.getMonthlyPrice());
            if (payload.getAnnualPrice() != null) existing.setAnnualPrice(payload.getAnnualPrice());
            if (payload.getStudentLimit() != null) existing.setStudentLimit(payload.getStudentLimit());
            if (payload.getPrioritySupport() != null) existing.setPrioritySupport(payload.getPrioritySupport());
            if (payload.getModulesJson() != null) existing.setModulesJson(payload.getModulesJson());
            if (payload.getIsActive() != null) existing.setIsActive(payload.getIsActive());
            return ResponseEntity.ok(planRepository.save(existing));
        }).orElse(ResponseEntity.notFound().build());
    }

    // Subscriptions
    @GetMapping("/subscriptions")
    public List<TenantSubscription> listSubscriptions() {
        return subscriptionRepository.findAll();
    }

    @PostMapping("/subscriptions")
    @PreAuthorize("hasAuthority('manage_subscriptions')")
    public ResponseEntity<Map<String, Object>> assignSubscription(@RequestBody Map<String, Object> body) {
        String tenantId = String.valueOf(body.getOrDefault("tenantId", ""));
        String planId = String.valueOf(body.getOrDefault("planId", ""));
        String planCode = String.valueOf(body.getOrDefault("planCode", "STANDARD"));
        String billingCycle = String.valueOf(body.getOrDefault("billingCycle", "Monthly"));
        LocalDate expiryDate = LocalDate.parse(String.valueOf(body.getOrDefault("expiryDate", LocalDate.now().plusYears(1).toString())));

        TenantSubscription sub = new TenantSubscription();
        if (body.get("id") != null) sub.setId(String.valueOf(body.get("id")));
        sub.setTenantId(tenantId);
        sub.setPlanId(planId);
        sub.setPlanCode(planCode);
        sub.setBillingCycle(billingCycle);
        sub.setStartDate(LocalDate.now());
        sub.setExpiryDate(expiryDate);
        sub.setBaseAmount(new java.math.BigDecimal(String.valueOf(body.getOrDefault("baseAmount", "0"))));
        sub.setDiscountPercent(new java.math.BigDecimal(String.valueOf(body.getOrDefault("discountPercent", "0"))));
        sub.setNetAmount(new java.math.BigDecimal(String.valueOf(body.getOrDefault("netAmount", "0"))));
        sub.setStatus(String.valueOf(body.getOrDefault("status", "Active")));
        TenantSubscription savedSub = subscriptionRepository.save(sub);

        // Update Tenant record with the assigned subscription details
        tenantRepository.findById(tenantId).ifPresent(tenant -> {
            tenant.setPlanId(planId);
            tenant.setPlanCode(planCode);
            tenant.setSubscriptionExpiryDate(expiryDate);
            if (body.get("studentCapacity") != null) {
                tenant.setStudentCapacity(Integer.parseInt(String.valueOf(body.get("studentCapacity"))));
            }
            if (body.get("enabledModulesJson") != null) {
                tenant.setEnabledModulesJson(String.valueOf(body.get("enabledModulesJson")));
            }
            if ("Expired".equalsIgnoreCase(tenant.getStatus())) {
                tenant.setStatus("Active");
            }
            tenantRepository.save(tenant);
        });

        SubscriptionInvoice inv = new SubscriptionInvoice();
        if (body.get("invoiceId") != null) inv.setId(String.valueOf(body.get("invoiceId")));
        inv.setInvoiceNo(String.valueOf(body.getOrDefault("invoiceNo", "SUB-" + UUID.randomUUID().toString().substring(0, 6).toUpperCase())));
        inv.setTenantId(tenantId);
        inv.setTenantName(String.valueOf(body.getOrDefault("tenantName", tenantId)));
        inv.setSubscriptionId(savedSub.getId());
        inv.setPlanCode(planCode);
        inv.setBillingPeriod("Annual".equalsIgnoreCase(billingCycle) ? "Annual Renewal" : "Monthly Billing");
        inv.setAmount(savedSub.getBaseAmount());
        inv.setDiscountAmount(savedSub.getBaseAmount().subtract(savedSub.getNetAmount()));
        inv.setTotalDue(savedSub.getNetAmount());
        inv.setDueDate(expiryDate);
        inv.setStatus("Pending");
        SubscriptionInvoice savedInv = invoiceRepository.save(inv);

        return ResponseEntity.status(201).body(Map.of(
                "subscription", savedSub,
                "invoice", savedInv
        ));
    }

    // Invoices
    @GetMapping("/invoices")
    public List<SubscriptionInvoice> listInvoices() {
        return invoiceRepository.findAll();
    }

    @PostMapping("/invoices/{invoiceId}/pay")
    @PreAuthorize("hasAuthority('manage_subscriptions')")
    public ResponseEntity<SubscriptionInvoice> markInvoicePaid(
            @PathVariable String invoiceId,
            @RequestBody Map<String, String> body
    ) {
        return invoiceRepository.findById(invoiceId).map(inv -> {
            inv.setStatus("Paid");
            inv.setPaidAmount(inv.getTotalDue());
            inv.setPaidAt(LocalDate.now().toString());
            inv.setPaymentMethod(body.getOrDefault("paymentMethod", "Wire Transfer"));
            inv.setTransactionRef(body.getOrDefault("transactionRef", "PAY-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase()));
            return ResponseEntity.ok(invoiceRepository.save(inv));
        }).orElse(ResponseEntity.notFound().build());
    }
}
