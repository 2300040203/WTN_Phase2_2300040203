package com.collegelms.platform.security;

import java.nio.charset.StandardCharsets;

import javax.crypto.spec.SecretKeySpec;

final class JwtKeySupport {
    private JwtKeySupport() {
    }

    static SecretKeySpec secretKey(String secret) {
        byte[] key = secret.getBytes(StandardCharsets.UTF_8);
        if (key.length < 32) {
            throw new IllegalStateException("JWT_ACCESS_SECRET must contain at least 32 bytes.");
        }
        return new SecretKeySpec(key, "HmacSHA256");
    }
}
