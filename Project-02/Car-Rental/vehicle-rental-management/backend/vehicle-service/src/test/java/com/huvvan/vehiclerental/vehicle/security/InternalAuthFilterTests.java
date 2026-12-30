package com.huvvan.vehiclerental.vehicle.security;

import jakarta.servlet.http.HttpServletResponse;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.*;

import static org.assertj.core.api.Assertions.assertThat;

class InternalAuthFilterTests {
    private final InternalAuthFilter filter =
            new InternalAuthFilter("booking-service", "current-secret", "old-secret");

    @Test
    void currentAndPreviousCredentialsAreAcceptedDuringOverlap() throws Exception {
        assertThat(filterRequest("booking-service", "current-secret")).isEqualTo(200);
        assertThat(filterRequest("booking-service", "old-secret")).isEqualTo(200);
    }

    @Test
    void invalidCredentialAndWrongIdentityAreRejected() throws Exception {
        assertThat(filterRequest("booking-service", "bad")).isEqualTo(401);
        assertThat(filterRequest("other-service", "current-secret")).isEqualTo(401);
    }

    @Test
    void previousCredentialCanBeRemoved() throws Exception {
        InternalAuthFilter withoutPrevious =
                new InternalAuthFilter("booking-service", "current-secret", "");
        MockHttpServletRequest request = request("booking-service", "old-secret");
        MockHttpServletResponse response = new MockHttpServletResponse();
        withoutPrevious.doFilter(request, response, new MockFilterChain());
        assertThat(response.getStatus()).isEqualTo(401);
    }

    private int filterRequest(String id, String secret) throws Exception {
        MockHttpServletResponse response = new MockHttpServletResponse();
        filter.doFilter(request(id, secret), response, new MockFilterChain());
        return response.getStatus();
    }

    private MockHttpServletRequest request(String id, String secret) {
        MockHttpServletRequest request = new MockHttpServletRequest("POST", "/internal/vehicles/x/booking-info");
        request.addHeader("X-Service-Id", id);
        request.addHeader("X-Service-Secret", secret);
        return request;
    }
}
