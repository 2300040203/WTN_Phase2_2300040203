package com.huvvan.vehiclerental.vehicle.security;
import com.fasterxml.jackson.databind.ObjectMapper;import io.jsonwebtoken.*;import jakarta.servlet.*;import jakarta.servlet.http.*;import org.springframework.http.MediaType;import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;import org.springframework.security.core.authority.SimpleGrantedAuthority;import org.springframework.security.core.context.SecurityContextHolder;import org.springframework.stereotype.Component;import org.springframework.web.filter.OncePerRequestFilter;import java.io.IOException;import java.time.Instant;import java.util.*;
@Component public class JwtAuthenticationFilter extends OncePerRequestFilter {
 private final JwtService jwt;private final ObjectMapper mapper;
 public JwtAuthenticationFilter(JwtService jwt,ObjectMapper mapper){this.jwt=jwt;this.mapper=mapper;}
 @Override protected void doFilterInternal(HttpServletRequest r,HttpServletResponse s,FilterChain c)throws ServletException,IOException{
  String h=r.getHeader("Authorization");
  if(h!=null&&h.startsWith("Bearer ")){try{Claims x=jwt.validate(h.substring(7));String uid=x.get("userId",String.class);if(uid==null||uid.isBlank())throw new IllegalArgumentException();UUID id=UUID.fromString(uid);List<?> roles=x.get("roles",List.class);if(roles==null)throw new IllegalArgumentException();var authorities=roles.stream().map(String::valueOf).map(v->new SimpleGrantedAuthority("ROLE_"+v)).toList();var principal=new AuthenticatedUser(id,x.getSubject());SecurityContextHolder.getContext().setAuthentication(new UsernamePasswordAuthenticationToken(principal,null,authorities));}catch(JwtException|IllegalArgumentException|ClassCastException ex){SecurityContextHolder.clearContext();s.setStatus(401);s.setContentType(MediaType.APPLICATION_JSON_VALUE);var b=new LinkedHashMap<String,Object>();b.put("timestamp",Instant.now().toString());b.put("status",401);b.put("error","Unauthorized");b.put("code","INVALID_TOKEN");b.put("message","Bearer token is invalid.");b.put("path",r.getRequestURI());mapper.writeValue(s.getOutputStream(),b);return;}}
  c.doFilter(r,s);
 }
}
