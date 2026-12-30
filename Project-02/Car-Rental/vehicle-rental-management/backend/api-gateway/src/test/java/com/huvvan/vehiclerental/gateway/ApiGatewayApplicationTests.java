package com.huvvan.vehiclerental.gateway;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.reactive.AutoConfigureWebTestClient;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.cloud.gateway.route.RouteDefinition;
import org.springframework.cloud.gateway.route.RouteDefinitionLocator;
import org.springframework.core.env.Environment;
import org.springframework.test.web.reactive.server.WebTestClient;
import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@AutoConfigureWebTestClient
class ApiGatewayApplicationTests {

    @Autowired
    private Environment environment;

    @Autowired
    private RouteDefinitionLocator routeDefinitionLocator;

    @Autowired
    private WebTestClient webTestClient;

    @Test
    void contextLoads() {
        assertThat(environment.getProperty("spring.application.name"))
                .isEqualTo("api-gateway");
    }

    @Test
    void eurekaClientConfigurationIsExplicit() {
        assertThat(environment.getProperty("eureka.client.register-with-eureka",
                Boolean.class)).isTrue();
        assertThat(environment.getProperty("eureka.client.fetch-registry",
                Boolean.class)).isTrue();
        assertThat(environment.getProperty("eureka.client.service-url.defaultZone"))
                .isEqualTo("http://localhost:8761/eureka/");
    }

    @Test
    void explicitRoutesUseDiscoveryUris() {
        List<RouteDefinition> routes =
                routeDefinitionLocator.getRouteDefinitions().collectList().block();

        assertThat(routes).isNotNull();
        Map<String, String> routeUris = routes.stream().collect(
                java.util.stream.Collectors.toMap(RouteDefinition::getId,
                        route -> route.getUri().toString()));

        assertThat(routeUris).containsEntry("auth-service", "lb://AUTH-SERVICE");
        assertThat(routeUris).containsEntry("user-service", "lb://USER-SERVICE");
        assertThat(routeUris).containsEntry("vehicle-service", "lb://VEHICLE-SERVICE");
        assertThat(routeUris).containsEntry("booking-service", "lb://BOOKING-SERVICE");
        assertThat(routeUris).containsEntry("payment-service", "lb://PAYMENT-SERVICE");
        assertThat(routeUris).containsEntry("notification-service", "lb://NOTIFICATION-SERVICE");
    }

    @Test
    void corsAllowsConfiguredFrontendOriginAndMethods() {
        webTestClient.options()
                .uri("/api/vehicles")
                .header("Origin", "http://localhost:5173")
                .header("Access-Control-Request-Method", "PATCH")
                .exchange()
                .expectStatus().isOk()
                .expectHeader().valueEquals(
                        "Access-Control-Allow-Origin", "http://localhost:5173")
                .expectHeader().exists("Access-Control-Allow-Credentials");
    }

    @Test
    void corsRejectsUnapprovedOrigin() {
        webTestClient.get()
                .uri("/api/vehicles")
                .header("Origin", "https://example.invalid")
                .exchange()
                .expectStatus().isForbidden()
                .expectHeader().doesNotExist("Access-Control-Allow-Origin");
    }

    @Test
    void invalidRouteReturnsJsonProblem() {
        webTestClient.get()
                .uri("/api/not-configured/resource")
                .exchange()
                .expectStatus().isNotFound()
                .expectHeader().contentTypeCompatibleWith("application/json")
                .expectBody()
                .jsonPath("$.status").isEqualTo(404)
                .jsonPath("$.code").isEqualTo("ROUTE_NOT_FOUND")
                .jsonPath("$.path").isEqualTo("/api/not-configured/resource")
                .jsonPath("$.message").exists();
    }

    @Test
    void healthEndpointReturnsUp() {
        webTestClient.get()
                .uri("/actuator/health")
                .exchange()
                .expectStatus().isOk()
                .expectBody()
                .jsonPath("$.status").isEqualTo("UP");
    }
}
