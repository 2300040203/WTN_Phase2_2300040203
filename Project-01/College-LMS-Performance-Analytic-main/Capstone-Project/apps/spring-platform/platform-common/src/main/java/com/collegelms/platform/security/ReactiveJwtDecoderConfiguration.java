package com.collegelms.platform.security;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.NimbusReactiveJwtDecoder;
import org.springframework.security.oauth2.jwt.ReactiveJwtDecoder;

@Configuration(proxyBeanMethods = false)
public class ReactiveJwtDecoderConfiguration {
    @Bean
    ReactiveJwtDecoder reactiveJwtDecoder(@Value("${security.jwt.secret}") String secret) {
        return NimbusReactiveJwtDecoder.withSecretKey(JwtKeySupport.secretKey(secret))
                .macAlgorithm(MacAlgorithm.HS256)
                .build();
    }
}
