package com.huvvan.vehiclerental.auth.security;

import com.huvvan.vehiclerental.auth.entity.Role;
import com.huvvan.vehiclerental.auth.entity.RoleName;
import com.huvvan.vehiclerental.auth.entity.User;
import io.jsonwebtoken.ExpiredJwtException;
import io.jsonwebtoken.security.SignatureException;
import org.junit.jupiter.api.Test;

import java.util.Base64;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class JwtServiceTests {

    private final String key = Base64.getEncoder().encodeToString(
            "test-signing-key-that-is-long-enough-for-hs256".getBytes());

    @Test
    void generatedTokenContainsIdentityRolesAndValidSignature() {
        JwtService service = new JwtService(key, "test-issuer", 900);
        User user = new User("jwtuser", "jwt@example.com", "unused");
        user.setId(UUID.randomUUID());
        user.addRole(new Role(RoleName.ADMIN));

        String token = service.generateAccessToken(user);
        var claims = service.validateAndGetClaims(token);

        assertThat(claims.getSubject()).isEqualTo("jwtuser");
        assertThat(claims.getIssuer()).isEqualTo("test-issuer");
        assertThat(claims.get("roles", java.util.List.class))
                .contains("ADMIN");
    }

    @Test
    void expiredTokenIsRejected() {
        JwtService service = new JwtService(key, "test-issuer", -1);
        User user = new User("expired", "expired@example.com", "unused");
        user.setId(UUID.randomUUID());

        String token = service.generateAccessToken(user);

        assertThatThrownBy(() -> service.validateAndGetClaims(token))
                .isInstanceOf(ExpiredJwtException.class);
    }

    @Test
    void tokenSignedWithDifferentKeyIsRejected() {
        JwtService generator = new JwtService(key, "test-issuer", 900);
        JwtService validator = new JwtService(
                Base64.getEncoder().encodeToString(
                        "different-signing-key-that-is-long-enough!".getBytes()),
                "test-issuer",
                900);
        User user = new User("jwtuser", "jwt@example.com", "unused");
        user.setId(UUID.randomUUID());

        String token = generator.generateAccessToken(user);

        assertThatThrownBy(() -> validator.validateAndGetClaims(token))
                .isInstanceOf(SignatureException.class);
    }
}
