package com.edusphere.erp.multitenancy;

/**
 * Thread-local tenant context derived strictly from the verified JWT session.
 * Never populate this from untrusted request body, query params, or URL path variables.
 */
public final class TenantContext {
    private static final ThreadLocal<String> CURRENT_TENANT = new ThreadLocal<>();

    private TenantContext() {}

    public static void setTenantId(String tenantId) {
        CURRENT_TENANT.set(tenantId);
    }

    public static String getTenantId() {
        return CURRENT_TENANT.get();
    }

    public static String requireTenantId() {
        String id = CURRENT_TENANT.get();
        if (id == null || id.isBlank()) {
            throw new SecurityException("Missing authenticated tenant context");
        }
        return id;
    }

    public static void clear() {
        CURRENT_TENANT.remove();
    }
}
