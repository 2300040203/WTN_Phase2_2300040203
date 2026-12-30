package com.huvvan.vehiclerental.vehicle.security;
import io.jsonwebtoken.*;import io.jsonwebtoken.security.Keys;import org.springframework.beans.factory.annotation.Value;import org.springframework.stereotype.Service;import javax.crypto.SecretKey;import java.nio.charset.StandardCharsets;import java.util.Base64;
@Service public class JwtService {
 private final SecretKey key;private final String issuer;
 public JwtService(@Value("${security.jwt.signing-key}")String s,@Value("${security.jwt.issuer}")String i){if(s==null||s.isBlank())throw new IllegalStateException("JWT_SIGNING_KEY required");byte[] b;try{b=Base64.getDecoder().decode(s);}catch(IllegalArgumentException ex){b=s.getBytes(StandardCharsets.UTF_8);}if(b.length<32)throw new IllegalStateException("JWT key must contain at least 256 bits");key=Keys.hmacShaKeyFor(b);issuer=i;}
 public Claims validate(String token){return Jwts.parser().verifyWith(key).requireIssuer(issuer).build().parseSignedClaims(token).getPayload();}
}
