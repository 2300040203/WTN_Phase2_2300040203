package com.huvvan.vehiclerental.user.config;

import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.http.*;
import org.springframework.http.MediaType;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.web.access.AccessDeniedHandler;
import org.springframework.stereotype.Component;
import java.io.IOException;
import java.time.Instant;
import java.util.LinkedHashMap;

@Component
public class CustomAccessDeniedHandler implements AccessDeniedHandler {
    private final ObjectMapper mapper; public CustomAccessDeniedHandler(ObjectMapper mapper){this.mapper=mapper;}
    @Override public void handle(HttpServletRequest r,HttpServletResponse s,AccessDeniedException ex)throws IOException{
        s.setStatus(403);s.setContentType(MediaType.APPLICATION_JSON_VALUE);
        var b=new LinkedHashMap<String,Object>();b.put("timestamp",Instant.now().toString());b.put("status",403);
        b.put("error","Forbidden");b.put("code","FORBIDDEN");b.put("message","Access is forbidden.");b.put("path",r.getRequestURI());
        mapper.writeValue(s.getOutputStream(),b);
    }
}
