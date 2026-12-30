package com.huvvan.vehiclerental.user.security;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import jakarta.servlet.*;
import jakarta.servlet.http.*;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;
import java.io.IOException;
import java.util.*;

@Component
public class JwtAuthenticationFilter extends OncePerRequestFilter {
    private final JwtService jwtService;
    public JwtAuthenticationFilter(JwtService jwtService){this.jwtService=jwtService;}
    @Override protected void doFilterInternal(HttpServletRequest r,HttpServletResponse s,FilterChain chain)
        throws ServletException,IOException {
        String h=r.getHeader("Authorization");
        if(h!=null&&h.startsWith("Bearer ")){
            try{
                Claims c=jwtService.validate(h.substring(7));
                String userId=c.get("userId",String.class);
                if(userId==null||userId.isBlank()) throw new IllegalArgumentException("Missing userId");
                UUID id=UUID.fromString(userId);
                List<?> roles=c.get("roles",List.class);
                if(roles==null) roles=List.of();
                var authorities=roles.stream().map(String::valueOf)
                    .map(v->new SimpleGrantedAuthority("ROLE_"+v)).toList();
                var principal=new AuthenticatedUser(id,c.getSubject());
                var auth=new UsernamePasswordAuthenticationToken(principal,null,authorities);
                SecurityContextHolder.getContext().setAuthentication(auth);
            }catch(JwtException|IllegalArgumentException|ClassCastException ex){
                SecurityContextHolder.clearContext();
            }
        }
        chain.doFilter(r,s);
    }
}
