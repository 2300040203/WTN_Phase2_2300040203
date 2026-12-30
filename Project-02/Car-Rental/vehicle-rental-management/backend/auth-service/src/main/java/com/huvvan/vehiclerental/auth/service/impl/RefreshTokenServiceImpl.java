package com.huvvan.vehiclerental.auth.service.impl;

import com.huvvan.vehiclerental.auth.entity.RefreshToken;
import com.huvvan.vehiclerental.auth.entity.User;
import com.huvvan.vehiclerental.auth.exception.AuthExceptions;
import com.huvvan.vehiclerental.auth.repository.RefreshTokenRepository;
import com.huvvan.vehiclerental.auth.service.RefreshTokenService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.Instant;
import java.util.Base64;
import java.util.HexFormat;

@Service
public class RefreshTokenServiceImpl implements RefreshTokenService {
    private final RefreshTokenRepository repository;
    private final SecureRandom secureRandom = new SecureRandom();
    private final long expirySeconds;

    public RefreshTokenServiceImpl(
            RefreshTokenRepository repository,
            @Value("${security.refresh-token.expiry-seconds:2592000}") long expirySeconds) {
        this.repository = repository;
        this.expirySeconds = expirySeconds;
    }

    @Override
    @Transactional
    public String create(User user) {
        byte[] bytes = new byte[48];
        secureRandom.nextBytes(bytes);
        String rawToken = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
        var token = new RefreshToken(
                user,
                hash(rawToken),
                Instant.now().plusSeconds(expirySeconds));
        repository.saveAndFlush(token);
        return rawToken;
    }

    @Override
    @Transactional
    public RefreshToken validate(String rawToken) {
        String tokenHash = hash(rawToken);
        var token = repository.findByTokenHash(tokenHash)
                .orElseThrow(AuthExceptions.InvalidRefreshTokenException::new);
        if (token.isRevoked()) {
            throw new AuthExceptions.InvalidRefreshTokenException();
        }
        if (token.isExpired()) {
            throw new AuthExceptions.ExpiredRefreshTokenException();
        }
        if (repository.consumeIfActive(tokenHash, Instant.now()) != 1) {
            throw new AuthExceptions.InvalidRefreshTokenException();
        }
        return token;
    }

    @Override
    @Transactional
    public void revoke(String rawToken) {
        repository.findByTokenHash(hash(rawToken)).ifPresent(token -> {
            token.revoke();
            repository.save(token);
        });
    }

    @Override
    public String hash(String rawToken) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            return HexFormat.of().formatHex(
                    digest.digest(rawToken.getBytes(StandardCharsets.UTF_8)));
        } catch (Exception exception) {
            throw new IllegalStateException("Unable to hash refresh token", exception);
        }
    }
}
