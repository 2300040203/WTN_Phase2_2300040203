package com.huvvan.vehiclerental.vehicle.security;
import jakarta.servlet.*;import jakarta.servlet.http.*;import org.springframework.beans.factory.annotation.Value;import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;import org.springframework.security.core.authority.SimpleGrantedAuthority;import org.springframework.security.core.context.SecurityContextHolder;import org.springframework.stereotype.Component;import org.springframework.web.filter.OncePerRequestFilter;import java.io.IOException;import java.nio.charset.StandardCharsets;import java.security.MessageDigest;import java.util.List;
@Component public class InternalAuthFilter extends OncePerRequestFilter {
 private final String expectedId;private final String currentSecret;private final String previousSecret;
 public InternalAuthFilter(@Value("${internal.booking-service.id:booking-service}")String id,
   @Value("${internal.booking-service.secret-current:${BOOKING_VEHICLE_SERVICE_SECRET_CURRENT:${BOOKING_VEHICLE_SERVICE_SECRET}}}")String current,
   @Value("${internal.booking-service.secret-previous:${BOOKING_VEHICLE_SERVICE_SECRET_PREVIOUS:}}")String previous){expectedId=id;currentSecret=current;previousSecret=previous;}
 @Override protected void doFilterInternal(HttpServletRequest r,HttpServletResponse s,FilterChain c)throws ServletException,IOException{
  if(!r.getRequestURI().startsWith("/internal/")){c.doFilter(r,s);return;}
  String id=r.getHeader("X-Service-Id"),secret=r.getHeader("X-Service-Secret");
  boolean secretValid=secret!=null&&!secret.isBlank()&&(MessageDigest.isEqual(currentSecret.getBytes(StandardCharsets.UTF_8),secret.getBytes(StandardCharsets.UTF_8))||(previousSecret!=null&&!previousSecret.isBlank()&&MessageDigest.isEqual(previousSecret.getBytes(StandardCharsets.UTF_8),secret.getBytes(StandardCharsets.UTF_8))));
  if(id==null||secret==null||id.isBlank()||secret.isBlank()||!MessageDigest.isEqual(expectedId.getBytes(StandardCharsets.UTF_8),id.getBytes(StandardCharsets.UTF_8))||!secretValid){s.setStatus(401);return;}
  SecurityContextHolder.getContext().setAuthentication(new UsernamePasswordAuthenticationToken("booking-service",null,List.of(new SimpleGrantedAuthority("ROLE_INTERNAL_SERVICE"))));c.doFilter(r,s);
 }
}
