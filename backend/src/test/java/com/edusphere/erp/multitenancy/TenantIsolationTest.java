package com.edusphere.erp.multitenancy;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

/**
 * Automated verification of strict multi-tenant context isolation.
 */
class TenantIsolationTest {

    @AfterEach
    void cleanup() {
        TenantContext.clear();
    }

    @Test
    void throwsWhenTenantContextMissing() {
        assertThrows(SecurityException.class, TenantContext::requireTenantId);
    }

    @Test
    void isolatesTenantContextPerThread() throws InterruptedException {
        TenantContext.setTenantId("TEN-2026-0001");

        String[] otherThreadTenant = new String[1];
        Thread worker = new Thread(() -> {
            TenantContext.setTenantId("TEN-2026-0002");
            otherThreadTenant[0] = TenantContext.requireTenantId();
            TenantContext.clear();
        });
        worker.start();
        worker.join();

        assertEquals("TEN-2026-0001", TenantContext.requireTenantId());
        assertEquals("TEN-2026-0002", otherThreadTenant[0]);
    }
}
