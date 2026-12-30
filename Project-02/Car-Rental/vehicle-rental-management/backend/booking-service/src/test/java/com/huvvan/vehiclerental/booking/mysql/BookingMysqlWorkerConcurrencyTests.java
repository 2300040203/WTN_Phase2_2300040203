package com.huvvan.vehiclerental.booking.mysql;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.huvvan.vehiclerental.booking.entity.*;
import com.huvvan.vehiclerental.booking.integration.VehicleBookingClient;
import com.huvvan.vehiclerental.booking.repository.*;
import com.huvvan.vehiclerental.booking.service.impl.OutboxCallbackService;
import com.huvvan.vehiclerental.booking.service.impl.OutboxWorker;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.testcontainers.containers.MySQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.UUID;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@Testcontainers(disabledWithoutDocker = true)
@SpringBootTest
class BookingMysqlWorkerConcurrencyTests {
    @Container
    static final MySQLContainer<?> MYSQL = new MySQLContainer<>("mysql:8.0")
            .withDatabaseName("booking_worker_test")
            .withUsername("test")
            .withPassword("test");

    @DynamicPropertySource
    static void mysqlProperties(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", MYSQL::getJdbcUrl);
        registry.add("spring.datasource.username", MYSQL::getUsername);
        registry.add("spring.datasource.password", MYSQL::getPassword);
        registry.add("spring.datasource.driver-class-name", () -> "com.mysql.cj.jdbc.Driver");
        registry.add("spring.jpa.hibernate.ddl-auto", () -> "none");
        registry.add("spring.flyway.enabled", () -> "true");
        registry.add("spring.flyway.locations", () -> "filesystem:src/main/resources/db/migration");
        registry.add("spring.cloud.discovery.enabled", () -> "false");
        registry.add("eureka.client.enabled", () -> "false");
    }

    @Autowired BookingOutboxRepository outboxRepository;
    @Autowired BookingRepository bookingRepository;
    @Autowired BookingStatusHistoryRepository historyRepository;
    @Autowired OutboxCallbackService callbackService;
    @Autowired ObjectMapper objectMapper;

    @BeforeEach
    void clean() {
        outboxRepository.deleteAll();
        historyRepository.deleteAll();
        bookingRepository.deleteAll();
    }

    @Test
    void twoIndependentWorkersClaimAndProcessOneOperationOnce() throws Exception {
        UUID vehicleId = UUID.randomUUID();
        UUID staff = UUID.randomUUID();
        Booking booking = bookingRepository.saveAndFlush(new Booking(
                "BK-MYSQL-WORKER", UUID.randomUUID(), vehicleId,
                LocalDate.now(), LocalDate.now().plusDays(2), "A", "A",
                new BigDecimal("1200"), 2, new BigDecimal("2400"),
                new BigDecimal("5000"), "INR", "Asia/Kolkata"));
        booking.setBookingStatus(BookingStatus.CONFIRMED);
        bookingRepository.saveAndFlush(booking);

        String operationId = "mysql-worker-" + UUID.randomUUID();
        String payloadHash = "a".repeat(64);
        BookingOutbox operation = outboxRepository.saveAndFlush(new BookingOutbox(
                operationId, booking.getId(), vehicleId, OperationType.PICKUP, 1,
                "{\"bookingReference\":\"BK-MYSQL-WORKER\"}", payloadHash, staff, "Pickup"));

        VehicleBookingClient client = mock(VehicleBookingClient.class);
        when(client.markRented(any(UUID.class), anyString(), anyString(), any(UUID.class),
                anyString(), any(UUID.class), anyString()))
                .thenReturn("{\"previousStatus\":\"AVAILABLE\",\"newStatus\":\"RENTED\"}");
        OutboxWorker first = new OutboxWorker(outboxRepository, bookingRepository,
                historyRepository, client, objectMapper, callbackService);
        OutboxWorker second = new OutboxWorker(outboxRepository, bookingRepository,
                historyRepository, client, objectMapper, callbackService);

        ExecutorService pool = Executors.newFixedThreadPool(2);
        Future<?> firstRun = pool.submit(first::process);
        Future<?> secondRun = pool.submit(second::process);
        firstRun.get();
        secondRun.get();
        pool.shutdown();

        ArgumentCaptor<String> operationCaptor = ArgumentCaptor.forClass(String.class);
        ArgumentCaptor<String> hashCaptor = ArgumentCaptor.forClass(String.class);
        verify(client, times(1)).markRented(eq(vehicleId), operationCaptor.capture(),
                hashCaptor.capture(), eq(booking.getId()), eq("BK-MYSQL-WORKER"),
                eq(staff), eq("Pickup"));
        assertThat(operationCaptor.getValue()).isEqualTo(operationId);
        assertThat(hashCaptor.getValue()).isEqualTo(payloadHash);
        assertThat(outboxRepository.findByOperationId(operationId).orElseThrow().getStatus())
                .isEqualTo(OutboxStatus.PROCESSED);
        assertThat(bookingRepository.findById(booking.getId()).orElseThrow().getBookingStatus())
                .isEqualTo(BookingStatus.PICKED_UP);
        assertThat(historyRepository.count()).isEqualTo(1);
        assertThat(outboxRepository.findByOperationId(operationId).orElseThrow().getPayloadHash())
                .isEqualTo(payloadHash);
        assertThat(operation.getOperationId()).isEqualTo(operationId);
    }
}
