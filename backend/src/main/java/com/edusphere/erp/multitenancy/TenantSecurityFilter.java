package com.edusphere.erp.multitenancy;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.List;
import java.util.Map;

/**
 * Verifies Bearer tokens, populates Spring SecurityContext, and binds TenantContext + PostgreSQL RLS.
 */
@Component
public class TenantSecurityFilter extends OncePerRequestFilter {

    private final JwtTokenService tokenService;
    private final JdbcTemplate jdbcTemplate;

    public TenantSecurityFilter(JwtTokenService tokenService, JdbcTemplate jdbcTemplate) {
        this.tokenService = tokenService;
        this.jdbcTemplate = jdbcTemplate;
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain
    ) throws ServletException, IOException {
        try {
            String header = request.getHeader("Authorization");
            if (header != null && header.startsWith("Bearer ")) {
                Map<String, Object> claims = tokenService.verifyToken(header.substring(7));
                if (claims != null) {
                    String userId = String.valueOf(claims.get("userId"));
                    String tokenTenantId = String.valueOf(claims.getOrDefault("tenantId", ""));
                    boolean isSuperAdmin = Boolean.TRUE.equals(claims.get("platformSuperAdmin"));

                    // Only verified Platform Super Admins may switch workspace via X-Tenant-Id header
                    String requestedHeaderTenant = request.getHeader("X-Tenant-Id");
                    String effectiveTenantId = !tokenTenantId.isBlank()
                            ? tokenTenantId
                            : (isSuperAdmin && requestedHeaderTenant != null ? requestedHeaderTenant.trim() : "");

                    @SuppressWarnings("unchecked")
                    List<String> rawAuth = (List<String>) claims.getOrDefault("authorities", List.of());
                    List<SimpleGrantedAuthority> authorities = rawAuth.stream()
                            .map(SimpleGrantedAuthority::new)
                            .toList();

                    UsernamePasswordAuthenticationToken auth =
                            new UsernamePasswordAuthenticationToken(userId, null, authorities);
                    auth.setDetails(new AuthenticatedPrincipalDetails(userId, effectiveTenantId, isSuperAdmin));
                    SecurityContextHolder.getContext().setAuthentication(auth);

                    if (!effectiveTenantId.isBlank()) {
                        TenantContext.setTenantId(effectiveTenantId);
                        try {
                            jdbcTemplate.queryForObject(
                                    "SELECT set_config('app.current_tenant_id', ?, false)",
                                    String.class,
                                    effectiveTenantId
                            );
                        } catch (Exception ignored) {
                            // Allow non-PostgreSQL or read-only checks without failing filter
                        }
                    }
                }
            }
            filterChain.doFilter(request, response);
        } finally {
            TenantContext.clear();
            SecurityContextHolder.clearContext();
        }
    }

    public record AuthenticatedPrincipalDetails(String userId, String tenantId, boolean platformSuperAdmin) {}
}
