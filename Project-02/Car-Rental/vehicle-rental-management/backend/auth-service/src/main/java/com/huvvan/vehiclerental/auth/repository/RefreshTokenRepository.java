package com.huvvan.vehiclerental.auth.repository;

import com.huvvan.vehiclerental.auth.entity.RefreshToken;
import com.huvvan.vehiclerental.auth.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

import java.time.Instant;
import java.util.Optional;
import java.util.UUID;

public interface RefreshTokenRepository extends JpaRepository<RefreshToken, UUID> {
    Optional<RefreshToken> findByTokenHash(String tokenHash);

    @Modifying
    @Query("update RefreshToken r set r.revoked = true where r.user = :user and r.revoked = false")
    void revokeAllActiveForUser(User user);

    @Modifying
    @Query("""
            update RefreshToken r set r.revoked = true
            where r.tokenHash = :tokenHash
              and r.revoked = false
              and r.expiresAt > :now
            """)
    int consumeIfActive(String tokenHash, Instant now);
}
