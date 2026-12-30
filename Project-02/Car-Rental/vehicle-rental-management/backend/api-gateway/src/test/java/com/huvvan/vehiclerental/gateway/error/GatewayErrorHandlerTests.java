package com.huvvan.vehiclerental.gateway.error;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.mock.http.server.reactive.MockServerHttpRequest;
import org.springframework.mock.web.server.MockServerWebExchange;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatus;

import java.net.ConnectException;
import java.util.concurrent.TimeoutException;

import static org.assertj.core.api.Assertions.assertThat;

class GatewayErrorHandlerTests {

    private final GatewayErrorHandler handler =
            new GatewayErrorHandler(new ObjectMapper());

    @Test
    void connectionFailureReturnsServiceUnavailableResponse() {
        MockServerWebExchange exchange = MockServerWebExchange.from(
                MockServerHttpRequest.get("/api/auth/login").build());

        GatewayErrorHandler.ErrorResponse response = handler.resolve(
                exchange, new ConnectException("Connection refused"));

        assertThat(response.status()).isEqualTo(HttpStatus.SERVICE_UNAVAILABLE.value());
        assertThat(response.code()).isEqualTo("SERVICE_UNAVAILABLE");
        assertThat(response.path()).isEqualTo("/api/auth/login");
    }

    @Test
    void timeoutReturnsGatewayTimeoutResponse() {
        MockServerWebExchange exchange = MockServerWebExchange.from(
                MockServerHttpRequest.get("/api/bookings/123").build());

        GatewayErrorHandler.ErrorResponse response =
                handler.resolve(exchange, new TimeoutException("Timed out"));

        assertThat(response.status()).isEqualTo(HttpStatus.GATEWAY_TIMEOUT.value());
        assertThat(response.code()).isEqualTo("GATEWAY_TIMEOUT");
    }

    @Test
    void invalidRouteReturnsNotFoundResponse() {
        MockServerWebExchange exchange = MockServerWebExchange.from(
                MockServerHttpRequest.get("/api/unknown").build());

        GatewayErrorHandler.ErrorResponse response = handler.resolve(
                exchange,
                new ResponseStatusException(HttpStatus.NOT_FOUND, "No route"));

        assertThat(response.status()).isEqualTo(HttpStatus.NOT_FOUND.value());
        assertThat(response.code()).isEqualTo("ROUTE_NOT_FOUND");
    }
}
