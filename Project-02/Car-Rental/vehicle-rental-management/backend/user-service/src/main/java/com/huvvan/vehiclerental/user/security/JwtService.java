package com.huvvan.vehiclerental.user.security;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.util.Base64;

@Service
public class JwtService {
    private final SecretKey key;
    private final String issuer;
    public JwtService(@Value("${security.jwt.signing-key}") String signingKey,
                      @Value("${security.jwt.issuer}") String issuer) {
        if(signingKey==null||signingKey.isBlank()) throw new IllegalStateException("JWT_SIGNING_KEY must be configured");
        byte[] bytes;
        try { bytes=Base64.getDecoder().decode(signingKey); }
        catch(IllegalArgumentException ex){ bytes=signingKey.getBytes(StandardCharsets.UTF_8); }
        if(bytes.length<32) throw new IllegalStateException("JWT signing key must contain at least 256 bits");
        key=Keys.hmacShaKeyFor(bytes); this.issuer=issuer;
    }
    public Claims validate(String token){
        Claims c=Jwts.parser().verifyWith(key).requireIssuer(issuer).build().parseSignedClaims(token).getPayload();
        return c;
    }
}
