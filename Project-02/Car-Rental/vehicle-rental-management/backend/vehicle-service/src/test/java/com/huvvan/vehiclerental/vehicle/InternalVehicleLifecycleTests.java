package com.huvvan.vehiclerental.vehicle;

import com.huvvan.vehiclerental.vehicle.entity.*;
import com.huvvan.vehiclerental.vehicle.repository.*;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import java.math.BigDecimal;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
class InternalVehicleLifecycleTests {
    @Autowired MockMvc mvc;
    @Autowired VehicleRepository vehicleRepository;
    @Autowired VehicleStatusHistoryRepository historyRepository;
    @Autowired VehicleOperationLedgerRepository ledgerRepository;

    @BeforeEach
    void clean() {
        ledgerRepository.deleteAll();
        historyRepository.deleteAll();
        vehicleRepository.deleteAll();
    }

    @Test
    void pickupAndReturnStateHistoryAndLedgerIdempotency() throws Exception {
        Vehicle vehicle = new Vehicle("TEST-VEHICLE", "Toyota", "Corolla", 2024,
                Category.SEDAN, FuelType.PETROL, Transmission.AUTOMATIC, 5,
                new BigDecimal("1200"), new BigDecimal("5000"));
        vehicleRepository.saveAndFlush(vehicle);
        historyRepository.save(new VehicleStatusHistory(vehicle, null,
                VehicleStatus.AVAILABLE, "Vehicle registered", UUID.randomUUID(), ChangeSource.USER));
        UUID operationId = UUID.randomUUID();
        String pickup = """
                {"operationId":"%s","payloadHash":"%s","bookingId":"%s","bookingReference":"BK-TEST",
                 "vehicleId":"%s","operationType":"PICKUP","changedBy":"%s","reason":"Pickup"}
                """.formatted(operationId, "a".repeat(64), UUID.randomUUID(), vehicle.getId(), UUID.randomUUID());
        mvc.perform(post("/internal/vehicles/" + vehicle.getId() + "/mark-rented")
                        .header("X-Service-Id", "booking-service")
                        .header("X-Service-Secret", "test-internal-secret-current")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(pickup))
                .andExpect(status().isOk());
        assertThat(vehicleRepository.findById(vehicle.getId()).orElseThrow().getVehicleStatus())
                .isEqualTo(VehicleStatus.RENTED);
        assertThat(historyRepository.count()).isEqualTo(2);
        assertThat(ledgerRepository.findByOperationId(operationId.toString())).isPresent();
        mvc.perform(post("/internal/vehicles/" + vehicle.getId() + "/mark-rented")
                        .header("X-Service-Id", "booking-service")
                        .header("X-Service-Secret", "test-internal-secret-current")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(pickup))
                .andExpect(status().isOk());
        assertThat(historyRepository.count()).isEqualTo(2);
        assertThat(ledgerRepository.count()).isEqualTo(1);

        UUID returnOperation = UUID.randomUUID();
        String release = """
                {"operationId":"%s","payloadHash":"%s","bookingId":"%s","bookingReference":"BK-TEST",
                 "vehicleId":"%s","operationType":"RETURN","changedBy":"%s","reason":"Return",
                 "actualReturnAt":"2026-12-30T00:00:00Z"}
                """.formatted(returnOperation, "b".repeat(64), UUID.randomUUID(), vehicle.getId(), UUID.randomUUID());
        mvc.perform(post("/internal/vehicles/" + vehicle.getId() + "/release-after-return")
                        .header("X-Service-Id", "booking-service")
                        .header("X-Service-Secret", "test-internal-secret-current")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(release))
                .andExpect(status().isOk());
        assertThat(vehicleRepository.findById(vehicle.getId()).orElseThrow().getVehicleStatus())
                .isEqualTo(VehicleStatus.AVAILABLE);
        assertThat(historyRepository.count()).isEqualTo(3);
        assertThat(ledgerRepository.count()).isEqualTo(2);
        mvc.perform(post("/internal/vehicles/" + vehicle.getId() + "/release-after-return")
                        .header("X-Service-Id", "booking-service")
                        .header("X-Service-Secret", "test-internal-secret-current")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(release))
                .andExpect(status().isOk());
        assertThat(historyRepository.count()).isEqualTo(3);
        assertThat(ledgerRepository.count()).isEqualTo(2);
    }

    @Test
    void gasolineBookingInfoLoadsExistingDatabaseValue() throws Exception {
        Vehicle vehicle = new Vehicle("GASOLINE-VEHICLE", "Toyota", "Corolla", 2024,
                Category.SEDAN, FuelType.GASOLINE, Transmission.AUTOMATIC, 5,
                new BigDecimal("1200"), new BigDecimal("5000"));
        vehicleRepository.saveAndFlush(vehicle);
        mvc.perform(get("/internal/vehicles/" + vehicle.getId() + "/booking-info")
                        .header("X-Service-Id", "booking-service")
                        .header("X-Service-Secret", "test-internal-secret-current"))
                .andExpect(status().isOk());
    }
}
