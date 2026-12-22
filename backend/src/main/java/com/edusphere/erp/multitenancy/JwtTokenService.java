package com.edusphere.erp.multitenancy;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.util.Base64;
import java.util.List;
import java.util.Map;

@Component
public class JwtTokenService {

    private final byte[] secretBytes;
    private final ObjectMapper objectMapper = new ObjectMapper();

    public JwtTokenService(@Value("${app.jwt-secret:}") String configuredSecret) {
        if (configuredSecret != null && !configuredSecret.isBlank()) {
            this.secretBytes = configuredSecret.getBytes(StandardCharsets.UTF_8);
        } else {
            byte[] random = new byte[32];
            new SecureRandom().nextBytes(random);
            this.secretBytes = random;
        }
    }

    public String issueToken(
            String userId,
            String role,
            List<String> authorities,
            String tenantId,
            boolean platformSuperAdmin
    ) {
        try {
            long exp = System.currentTimeMillis() + 8 * 60 * 60 * 1000L;
            Map<String, Object> payload = Map.of(
                    "userId", userId,
                    "role", role,
                    "authorities", authorities,
                    "tenantId", tenantId == null ? "" : tenantId,
                    "platformSuperAdmin", platformSuperAdmin,
                    "exp", exp
            );
            String encoded = Base64.getUrlEncoder().withoutPadding()
                    .encodeToString(objectMapper.writeValueAsBytes(payload));
            String sig = sign(encoded);
            return encoded + "." + sig;
        } catch (Exception e) {
            throw new IllegalStateException("Failed to issue token", e);
        }
    }

    public Map<String, Object> verifyToken(String token) {
        try {
            String[] parts = token.split("\\.");
            if (parts.length != 2) return null;
            String expectedSig = sign(parts[0]);
            if (!MessageDigest.isEqual(
                    parts[1].getBytes(StandardCharsets.UTF_8),
                    expectedSig.getBytes(StandardCharsets.UTF_8))) {
                return null;
            }
            byte[] json = Base64.getUrlDecoder().decode(parts[0]);
            Map<String, Object> claims = objectMapper.readValue(json, new TypeReference<>() {});
            long exp = ((Number) claims.get("exp")).longValue();
            if (System.currentTimeMillis() > exp) return null;
            return claims;
        } catch (Exception e) {
            return null;
        }
    }

    private String sign(String data) throws Exception {
        Mac mac = Mac.getInstance("HmacSHA256");
        mac.init(new SecretKeySpec(secretBytes, "HmacSHA256"));
        byte[] raw = mac.doFinal(data.getBytes(StandardCharsets.UTF_8));
        return Base64.getUrlEncoder().withoutPadding().encodeToString(raw);
    }
}
