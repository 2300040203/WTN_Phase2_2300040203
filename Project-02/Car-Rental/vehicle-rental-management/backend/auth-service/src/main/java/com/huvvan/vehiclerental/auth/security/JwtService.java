package com.huvvan.vehiclerental.auth.security;

import com.huvvan.vehiclerental.auth.entity.User;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Base64;
import java.util.Date;
import java.util.List;
import java.util.UUID;

@Service
public class JwtService {
    private final SecretKey signingKey;
    private final String issuer;
    private final long accessTokenExpirySeconds;

    public JwtService(
            @Value("${security.jwt.signing-key}") String signingKey,
            @Value("${security.jwt.issuer}") String issuer,
            @Value("${security.jwt.access-token-expiry-seconds:900}") long accessTokenExpirySeconds) {
        if (signingKey == null || signingKey.isBlank()) {
            throw new IllegalStateException("JWT_SIGNING_KEY must be configured");
        }
        byte[] keyBytes;
        try {
            keyBytes = Base64.getDecoder().decode(signingKey);
        } catch (IllegalArgumentException exception) {
            keyBytes = signingKey.getBytes(StandardCharsets.UTF_8);
        }
        if (keyBytes.length < 32) {
            throw new IllegalStateException("JWT signing key must contain at least 256 bits");
        }
        this.signingKey = Keys.hmacShaKeyFor(keyBytes);
        this.issuer = issuer;
        this.accessTokenExpirySeconds = accessTokenExpirySeconds;
    }

    public String generateAccessToken(User user) {
        Instant now = Instant.now();
        Instant expiresAt = now.plusSeconds(accessTokenExpirySeconds);
        List<String> roles = user.getRoles().stream()
                .map(role -> role.getName().name())
                .toList();
        return Jwts.builder()
                .subject(user.getUsername())
                .issuer(issuer)
                .claim("userId", user.getId().toString())
                .claim("roles", roles)
                .issuedAt(Date.from(now))
                .expiration(Date.from(expiresAt))
                .signWith(signingKey)
                .compact();
    }

    public Claims validateAndGetClaims(String token) {
        return Jwts.parser()
                .verifyWith(signingKey)
                .build()
                .parseSignedClaims(token)
                .getPayload();
    }

    public long getAccessTokenExpirySeconds() {
        return accessTokenExpirySeconds;
    }

    public UUID getUserId(Claims claims) {
        return UUID.fromString(claims.get("userId", String.class));
    }
}
