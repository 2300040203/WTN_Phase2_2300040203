package com.collegelms.gateway;

import com.collegelms.platform.security.SharedJwtConfiguration;
import com.collegelms.platform.security.ReactiveJwtDecoderConfiguration;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.context.annotation.Import;

@SpringBootApplication
@Import({SharedJwtConfiguration.class, ReactiveJwtDecoderConfiguration.class})
public class ApiGatewayApplication {
    public static void main(String[] args) {
        SpringApplication.run(ApiGatewayApplication.class, args);
    }
}
