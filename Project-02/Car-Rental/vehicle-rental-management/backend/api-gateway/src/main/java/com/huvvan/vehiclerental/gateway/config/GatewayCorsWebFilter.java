package com.huvvan.vehiclerental.gateway.config;

import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ServerWebExchange;
import org.springframework.web.server.WebFilter;
import org.springframework.web.server.WebFilterChain;
import reactor.core.publisher.Mono;

import java.util.List;
import java.util.Set;

@Component
@Order(Ordered.HIGHEST_PRECEDENCE)
public class GatewayCorsWebFilter implements WebFilter {

    private static final String ALLOWED_ORIGIN = "http://localhost:5173";
    private static final Set<String> ALLOWED_METHODS = Set.of(
            "GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS");
    private static final List<String> ALLOWED_HEADERS = List.of(
            "Authorization",
            "Content-Type",
            "Accept",
            "Origin",
            "X-Requested-With",
            "X-Request-ID");

    @Override
    public Mono<Void> filter(ServerWebExchange exchange, WebFilterChain chain) {
        String origin = exchange.getRequest().getHeaders().getOrigin();
        boolean preflight = HttpMethod.OPTIONS.equals(exchange.getRequest().getMethod())
                && exchange.getRequest().getHeaders()
                .containsKey(HttpHeaders.ACCESS_CONTROL_REQUEST_METHOD);

        if (origin == null) {
            return chain.filter(exchange);
        }

        if (!ALLOWED_ORIGIN.equals(origin)) {
            if (preflight) {
                exchange.getResponse().setStatusCode(HttpStatus.FORBIDDEN);
                return exchange.getResponse().setComplete();
            }
            exchange.getResponse().setStatusCode(HttpStatus.FORBIDDEN);
            return exchange.getResponse().setComplete();
        }

        HttpHeaders headers = exchange.getResponse().getHeaders();
        headers.set(HttpHeaders.ACCESS_CONTROL_ALLOW_ORIGIN, ALLOWED_ORIGIN);
        headers.set(HttpHeaders.ACCESS_CONTROL_ALLOW_CREDENTIALS, "true");
        headers.set(HttpHeaders.ACCESS_CONTROL_ALLOW_METHODS,
                String.join(", ", ALLOWED_METHODS));
        headers.set(HttpHeaders.ACCESS_CONTROL_ALLOW_HEADERS,
                String.join(", ", ALLOWED_HEADERS));
        headers.set(HttpHeaders.ACCESS_CONTROL_EXPOSE_HEADERS, "X-Request-ID");
        headers.set(HttpHeaders.ACCESS_CONTROL_MAX_AGE, "3600");

        if (preflight) {
            String requestedMethod =
                    exchange.getRequest().getHeaders()
                            .getFirst(HttpHeaders.ACCESS_CONTROL_REQUEST_METHOD);
            if (requestedMethod == null
                    || !ALLOWED_METHODS.contains(requestedMethod.toUpperCase())) {
                exchange.getResponse().setStatusCode(HttpStatus.METHOD_NOT_ALLOWED);
                return exchange.getResponse().setComplete();
            }
            exchange.getResponse().setStatusCode(HttpStatus.OK);
            return exchange.getResponse().setComplete();
        }

        return chain.filter(exchange);
    }
}
