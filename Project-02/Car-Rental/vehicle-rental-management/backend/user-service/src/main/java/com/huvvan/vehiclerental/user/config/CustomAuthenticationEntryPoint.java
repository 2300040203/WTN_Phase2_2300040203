package com.huvvan.vehiclerental.user.config;

import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.http.*;
import org.springframework.http.*;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.web.AuthenticationEntryPoint;
import org.springframework.stereotype.Component;
import java.io.IOException;
import java.time.Instant;
import java.util.LinkedHashMap;

@Component
public class CustomAuthenticationEntryPoint implements AuthenticationEntryPoint {
    private final ObjectMapper mapper; public CustomAuthenticationEntryPoint(ObjectMapper mapper){this.mapper=mapper;}
    @Override public void commence(HttpServletRequest r,HttpServletResponse s,AuthenticationException ex)throws IOException{
        s.setStatus(401);s.setContentType(MediaType.APPLICATION_JSON_VALUE);
        var b=new LinkedHashMap<String,Object>();b.put("timestamp",Instant.now().toString());b.put("status",401);
        b.put("error","Unauthorized");b.put("code","AUTHENTICATION_REQUIRED");b.put("message","Authentication is required.");b.put("path",r.getRequestURI());
        mapper.writeValue(s.getOutputStream(),b);
    }
}
