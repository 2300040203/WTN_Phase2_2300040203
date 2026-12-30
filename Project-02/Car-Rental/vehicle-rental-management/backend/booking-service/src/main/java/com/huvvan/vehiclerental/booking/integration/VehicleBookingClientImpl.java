package com.huvvan.vehiclerental.booking.integration;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.*;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestTemplate;

import java.math.BigDecimal;
import java.util.*;

@Component
public class VehicleBookingClientImpl implements VehicleBookingClient {
    private final RestTemplate restTemplate;
    private final ObjectMapper objectMapper;
    private final String baseUrl;
    private final String serviceId;
    private final String serviceSecret;

    public VehicleBookingClientImpl(RestTemplate restTemplate, ObjectMapper objectMapper,
                                    @Value("${vehicle-service.base-url}") String baseUrl,
                                    @Value("${vehicle-service.service-id}") String serviceId,
                                    @Value("${vehicle-service.service-secret}") String serviceSecret) {
        this.restTemplate = restTemplate;
        this.objectMapper = objectMapper;
        this.baseUrl = baseUrl;
        this.serviceId = serviceId;
        this.serviceSecret = serviceSecret;
    }

    @Override
    public VehicleBookingInfo getBookingInfo(UUID vehicleId) {
        Map<?, ?> body = restTemplate.exchange(baseUrl + "/internal/vehicles/" + vehicleId + "/booking-info",
                HttpMethod.GET, request(null), Map.class).getBody();
        if (body == null) throw new IllegalStateException("Vehicle booking-info response is empty");
        return new VehicleBookingInfo(
                UUID.fromString(String.valueOf(body.get("vehicleId"))),
                String.valueOf(body.get("vehicleStatus")),
                new BigDecimal(String.valueOf(body.get("dailyRentalPrice"))),
                new BigDecimal(String.valueOf(body.get("securityDeposit"))),
                String.valueOf(body.get("currencyCode")),
                Integer.parseInt(String.valueOf(body.get("minimumRentalDays"))),
                body.get("maximumRentalDays") == null || String.valueOf(body.get("maximumRentalDays")).isBlank()
                        ? null : Integer.parseInt(String.valueOf(body.get("maximumRentalDays"))),
                Boolean.parseBoolean(String.valueOf(body.get("eligible"))));
    }

    @Override
    public String markRented(UUID vehicleId, String operationId, String payloadHash,
                             UUID bookingId, String bookingReference, UUID changedBy,
                             String reason) {
        return operation(vehicleId, "mark-rented", operationId, payloadHash, bookingId,
                bookingReference, changedBy, reason, null);
    }

    @Override
    public String releaseAfterReturn(UUID vehicleId, String operationId, String payloadHash,
                                     UUID bookingId, String bookingReference, UUID changedBy,
                                     String reason, String actualReturnAt) {
        return operation(vehicleId, "release-after-return", operationId, payloadHash, bookingId,
                bookingReference, changedBy, reason, actualReturnAt);
    }

    private String operation(UUID vehicleId, String endpoint, String operationId,
                             String payloadHash, UUID bookingId, String bookingReference,
                             UUID changedBy, String reason, String actualReturnAt) {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("operationId", operationId);
        body.put("payloadHash", payloadHash);
        body.put("bookingId", bookingId);
        body.put("bookingReference", bookingReference);
        body.put("vehicleId", vehicleId);
        body.put("operationType", endpoint.equals("mark-rented") ? "PICKUP" : "RETURN");
        body.put("changedBy", changedBy);
        body.put("reason", reason);
        if (actualReturnAt != null) body.put("actualReturnAt", actualReturnAt);
        ResponseEntity<Map> response = restTemplate.exchange(
                baseUrl + "/internal/vehicles/" + vehicleId + "/" + endpoint,
                HttpMethod.POST, request(body), Map.class);
        return objectMapper.valueToTree(response.getBody()).toString();
    }

    private HttpEntity<?> request(Object body) {
        HttpHeaders headers = new HttpHeaders();
        headers.set("X-Service-Id", serviceId);
        headers.set("X-Service-Secret", serviceSecret);
        headers.setContentType(MediaType.APPLICATION_JSON);
        return new HttpEntity<>(body, headers);
    }
}
