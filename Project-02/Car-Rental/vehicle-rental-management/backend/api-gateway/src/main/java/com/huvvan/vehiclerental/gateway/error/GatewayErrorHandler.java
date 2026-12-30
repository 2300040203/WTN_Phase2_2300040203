package com.huvvan.vehiclerental.gateway.error;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.server.ServerWebExchange;
import org.springframework.web.server.WebExceptionHandler;
import reactor.core.publisher.Mono;

import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Locale;
import java.util.concurrent.TimeoutException;

@Component
@Order(Ordered.HIGHEST_PRECEDENCE)
public class GatewayErrorHandler implements WebExceptionHandler {

    private final ObjectMapper objectMapper;

    public GatewayErrorHandler(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
    }

    @Override
    public Mono<Void> handle(ServerWebExchange exchange, Throwable exception) {
        ErrorResponse error = resolve(exchange, exception);
        exchange.getResponse().setStatusCode(HttpStatus.valueOf(error.status()));
        exchange.getResponse().getHeaders().setContentType(MediaType.APPLICATION_JSON);

        try {
            byte[] body = objectMapper.writeValueAsBytes(error.asMap());
            return exchange.getResponse().writeWith(Mono.just(
                    exchange.getResponse().bufferFactory().wrap(body)));
        } catch (JsonProcessingException writeException) {
            exchange.getResponse().setStatusCode(HttpStatus.INTERNAL_SERVER_ERROR);
            byte[] fallback = ("{\"timestamp\":\""
                    + Instant.now()
                    + "\",\"status\":500,\"error\":\"Internal Server Error\",\"code\":\"GATEWAY_INTERNAL_ERROR\"}")
                    .getBytes(java.nio.charset.StandardCharsets.UTF_8);
            return exchange.getResponse().writeWith(Mono.just(
                    exchange.getResponse().bufferFactory().wrap(fallback)));
        }
    }

    ErrorResponse resolve(ServerWebExchange exchange, Throwable exception) {
        Throwable root = rootCause(exception);
        String message = root.getMessage();
        String normalized = message == null
                ? ""
                : message.toLowerCase(Locale.ROOT).replace('\n', ' ');
        String path = exchange.getRequest().getURI().getRawPath();

        if (root instanceof TimeoutException
                || normalized.contains("timeout")
                || normalized.contains("timed out")) {
            return new ErrorResponse(HttpStatus.GATEWAY_TIMEOUT.value(),
                    "Gateway Timeout", "GATEWAY_TIMEOUT",
                    "The upstream service did not respond in time.", path);
        }

        if (root instanceof java.net.ConnectException
                || root instanceof java.net.UnknownHostException
                || normalized.contains("connection refused")
                || normalized.contains("unable to find instance")
                || normalized.contains("no instances available")
                || normalized.contains("no servers available")) {
            return new ErrorResponse(HttpStatus.SERVICE_UNAVAILABLE.value(),
                    "Service Unavailable", "SERVICE_UNAVAILABLE",
                    "The requested upstream service is unavailable.", path);
        }

        if (exception instanceof ResponseStatusException statusException) {
            HttpStatus status = HttpStatus.resolve(statusException.getStatusCode().value());
            if (status == HttpStatus.NOT_FOUND) {
                return invalidRoute(path);
            }
        }

        if (normalized.contains("no route") || normalized.contains("route_not_found")) {
            return invalidRoute(path);
        }

        return new ErrorResponse(HttpStatus.BAD_GATEWAY.value(),
                "Bad Gateway", "BAD_GATEWAY",
                "The gateway could not complete the upstream request.", path);
    }

    private ErrorResponse invalidRoute(String path) {
        return new ErrorResponse(HttpStatus.NOT_FOUND.value(),
                "Not Found", "ROUTE_NOT_FOUND",
                "No gateway route matches the requested path.", path);
    }

    private Throwable rootCause(Throwable throwable) {
        Throwable root = throwable;
        while (root.getCause() != null && root.getCause() != root) {
            root = root.getCause();
        }
        return root;
    }

    record ErrorResponse(int status, String error, String code, String message, String path) {
        Map<String, Object> asMap() {
            Map<String, Object> response = new LinkedHashMap<>();
            response.put("timestamp", Instant.now().toString());
            response.put("status", status);
            response.put("error", error);
            response.put("code", code);
            response.put("message", message);
            response.put("path", path);
            return response;
        }
    }
}
