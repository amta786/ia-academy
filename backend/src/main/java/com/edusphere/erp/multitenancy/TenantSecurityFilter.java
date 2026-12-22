package com.edusphere.erp.multitenancy;

import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;

/**
 * Binds the verified JWT tenant_id to both TenantContext and PostgreSQL RLS session variable.
 */
@Component
public class TenantSecurityFilter extends OncePerRequestFilter {

    @PersistenceContext
    private EntityManager entityManager;

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain
    ) throws ServletException, IOException {
        try {
            Authentication auth = SecurityContextHolder.getContext().getAuthentication();
            if (auth != null && auth.getDetails() instanceof AuthenticatedPrincipalDetails details) {
                String tenantId = details.tenantId();
                if (tenantId != null && !tenantId.isBlank()) {
                    TenantContext.setTenantId(tenantId);
                    entityManager
                        .createNativeQuery("SELECT set_config('app.current_tenant_id', :tenantId, true)")
                        .setParameter("tenantId", tenantId)
                        .getSingleResult();
                }
            }
            filterChain.doFilter(request, response);
        } finally {
            TenantContext.clear();
        }
    }

    public record AuthenticatedPrincipalDetails(String userId, String tenantId, boolean platformSuperAdmin) {}
}
