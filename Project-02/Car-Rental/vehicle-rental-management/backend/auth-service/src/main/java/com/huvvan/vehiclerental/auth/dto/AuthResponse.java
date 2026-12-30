package com.huvvan.vehiclerental.auth.dto;

import java.time.Instant;
import java.util.Set;
import java.util.UUID;

public record AuthResponse(
        UUID userId,
        String username,
        Set<String> roles,
        String accessToken,
        long accessTokenExpiresIn,
        String refreshToken,
        Instant refreshTokenExpiresAt
) {}
