package com.huvvan.vehiclerental.booking;

import com.huvvan.vehiclerental.booking.dto.*;
import com.huvvan.vehiclerental.booking.entity.*;
import com.huvvan.vehiclerental.booking.repository.*;
import com.huvvan.vehiclerental.booking.service.BookingService;
import com.huvvan.vehiclerental.booking.service.impl.OutboxWorker;
import com.huvvan.vehiclerental.vehicle.VehicleServiceApplication;
import com.huvvan.vehiclerental.vehicle.entity.*;
import com.huvvan.vehiclerental.vehicle.repository.*;
import org.h2.api.Trigger;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.web.context.WebServerApplicationContext;
import org.springframework.context.ConfigurableApplicationContext;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;

import java.math.BigDecimal;
import java.sql.Connection;
import java.sql.SQLException;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.Map;
import java.util.LinkedHashMap;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest
class RealVehicleFailureInjectionTests {
    static ConfigurableApplicationContext vehicleContext;
    static int vehiclePort;

    static {
        SpringApplication application = new SpringApplication(VehicleServiceApplication.class);
        Map<String,Object> defaults=new LinkedHashMap<>();
        defaults.put("spring.profiles.active","test");
        defaults.put("server.port","0");
        defaults.put("spring.datasource.url","jdbc:h2:mem:vehiclefailure;MODE=MySQL;DB_CLOSE_DELAY=-1;DATABASE_TO_LOWER=TRUE");
        defaults.put("spring.datasource.username","sa");
        defaults.put("spring.datasource.password","");
        defaults.put("spring.jpa.hibernate.ddl-auto","create-drop");
        defaults.put("spring.flyway.enabled","false");
        defaults.put("spring.cloud.discovery.enabled","false");
        defaults.put("eureka.client.enabled","false");
        defaults.put("security.jwt.signing-key","dGVzdC1zaWduaW5nLWtleS10aGF0LWlzLWxlZ2FzLWFuZC1zZWN1cmU=");
        defaults.put("security.jwt.issuer","vehicle-rental-auth");
        defaults.put("internal.booking-service.id","booking-service");
        defaults.put("internal.booking-service.secret-current","test-internal-secret-current");
        defaults.put("internal.booking-service.secret-previous","test-internal-secret-old");
        application.setDefaultProperties(defaults);
        vehicleContext = application.run();
        vehiclePort = ((WebServerApplicationContext) vehicleContext).getWebServer().getPort();
    }

    @DynamicPropertySource
    static void vehicleUrl(DynamicPropertyRegistry registry) {
        registry.add("vehicle-service.base-url", () -> "http://localhost:" + vehiclePort);
        registry.add("vehicle-service.service-secret", () -> "test-internal-secret-current");
    }

    @AfterAll
    static void closeVehicle() {
        if (vehicleContext != null) vehicleContext.close();
    }

    @Autowired BookingService bookingService;
    @Autowired BookingRepository bookingRepository;
    @Autowired BookingStatusHistoryRepository bookingHistoryRepository;
    @Autowired BookingOutboxRepository outboxRepository;
    @Autowired VehicleBookingLockRepository lockRepository;
    @Autowired OutboxWorker worker;
    @Autowired javax.sql.DataSource bookingDataSource;

    @BeforeEach
    void clean() {
        outboxRepository.deleteAll();
        bookingHistoryRepository.deleteAll();
        bookingRepository.deleteAll();
        lockRepository.deleteAll();
        VehicleRepository vehicles = vehicleContext.getBean(VehicleRepository.class);
        VehicleOperationLedgerRepository ledgers = vehicleContext.getBean(VehicleOperationLedgerRepository.class);
        VehicleStatusHistoryRepository histories = vehicleContext.getBean(VehicleStatusHistoryRepository.class);
        ledgers.deleteAll();
        histories.deleteAll();
        vehicles.deleteAll();
    }

    @Test
    void realHttpPickupVehicleSuccessBookingCallbackFailureThenRetry() throws Exception {
        VehicleRepository vehicles = vehicleContext.getBean(VehicleRepository.class);
        VehicleStatusHistoryRepository histories = vehicleContext.getBean(VehicleStatusHistoryRepository.class);
        VehicleOperationLedgerRepository ledgers = vehicleContext.getBean(VehicleOperationLedgerRepository.class);
        Vehicle vehicle = new Vehicle("REAL-PICKUP", "Toyota", "Corolla", 2024,
                Category.SEDAN, FuelType.PETROL, Transmission.AUTOMATIC, 5,
                new BigDecimal("1200"), new BigDecimal("5000"));
        vehicles.saveAndFlush(vehicle);
        histories.save(new VehicleStatusHistory(vehicle, null, VehicleStatus.AVAILABLE,
                "Vehicle registered", UUID.randomUUID(), com.huvvan.vehiclerental.vehicle.entity.ChangeSource.USER));

        LocalDate start = LocalDate.now(ZoneId.of("Asia/Kolkata"));
        BookingResponse booking = bookingService.create(new CreateBookingRequest(
                vehicle.getId(), start, start.plusDays(2), "A", "A"), UUID.randomUUID());
        bookingService.confirm(booking.id(), UUID.randomUUID());
        OperationResponse pickup = bookingService.pickup(booking.id(),
                new ReasonRequest("Pickup"), UUID.randomUUID());

        try (Connection connection = bookingDataSource.getConnection();
             java.sql.Statement statement = connection.createStatement()) {
            statement.execute("CREATE TRIGGER fail_history BEFORE INSERT ON booking_status_history " +
                    "FOR EACH ROW CALL \"" + FailBookingHistoryTrigger.class.getName() + "\"");
        }

        worker.process();
        assertThat(bookingRepository.findById(booking.id()).orElseThrow().getBookingStatus())
                .isEqualTo(BookingStatus.CONFIRMED);
        assertThat(outboxRepository.findByOperationId(pickup.operationId()).orElseThrow().getStatus())
                .isEqualTo(OutboxStatus.RETRY);
        assertThat(vehicles.findById(vehicle.getId()).orElseThrow().getVehicleStatus())
                .isEqualTo(VehicleStatus.RENTED);
        assertThat(ledgers.findByOperationId(pickup.operationId())).isPresent();
        assertThat(ledgers.findByOperationId(pickup.operationId()).orElseThrow().getPayloadHash())
                .isEqualTo(outboxRepository.findByOperationId(pickup.operationId()).orElseThrow().getPayloadHash());
        assertThat(histories.count()).isEqualTo(2);

        try (Connection connection = bookingDataSource.getConnection();
             java.sql.Statement statement = connection.createStatement()) {
            statement.execute("DROP TRIGGER fail_history");
        }
        var retry = outboxRepository.findByOperationId(pickup.operationId()).orElseThrow();
        retry.setNextRetryAt(java.time.Instant.now().minusSeconds(1));
        outboxRepository.save(retry);
        worker.process();
        assertThat(bookingRepository.findById(booking.id()).orElseThrow().getBookingStatus())
                .isEqualTo(BookingStatus.PICKED_UP);
        assertThat(ledgers.findByOperationId(pickup.operationId())).isPresent();
        assertThat(ledgers.findByOperationId(pickup.operationId()).orElseThrow().getPayloadHash())
                .isEqualTo(outboxRepository.findByOperationId(pickup.operationId()).orElseThrow().getPayloadHash());
        assertThat(histories.count()).isEqualTo(2);
        assertThat(bookingHistoryRepository.count()).isEqualTo(3);
    }

    @Test
    void realHttpReturnVehicleSuccessBookingCallbackFailureThenRetry() throws Exception {
        VehicleRepository vehicles = vehicleContext.getBean(VehicleRepository.class);
        VehicleStatusHistoryRepository histories = vehicleContext.getBean(VehicleStatusHistoryRepository.class);
        VehicleOperationLedgerRepository ledgers = vehicleContext.getBean(VehicleOperationLedgerRepository.class);
        Vehicle vehicle = new Vehicle("REAL-RETURN", "Toyota", "Corolla", 2024,
                Category.SEDAN, FuelType.PETROL, Transmission.AUTOMATIC, 5,
                new BigDecimal("1200"), new BigDecimal("5000"));
        vehicles.saveAndFlush(vehicle);
        histories.save(new VehicleStatusHistory(vehicle, null, VehicleStatus.AVAILABLE,
                "Vehicle registered", UUID.randomUUID(), com.huvvan.vehiclerental.vehicle.entity.ChangeSource.USER));

        LocalDate start = LocalDate.now(ZoneId.of("Asia/Kolkata"));
        BookingResponse booking = bookingService.create(new CreateBookingRequest(
                vehicle.getId(), start, start.plusDays(2), "A", "A"), UUID.randomUUID());
        bookingService.confirm(booking.id(), UUID.randomUUID());
        UUID staff = UUID.randomUUID();
        OperationResponse pickup = bookingService.pickup(booking.id(),
                new ReasonRequest("Pickup"), staff);
        worker.process();
        assertThat(bookingRepository.findById(booking.id()).orElseThrow().getBookingStatus())
                .isEqualTo(BookingStatus.PICKED_UP);
        OperationResponse returnOperation = bookingService.returnVehicle(booking.id(),
                new ReasonRequest("Return"), staff);
        String originalPayload = outboxRepository.findByOperationId(returnOperation.operationId())
                .orElseThrow().getPayload();

        try (Connection connection = bookingDataSource.getConnection();
             java.sql.Statement statement = connection.createStatement()) {
            statement.execute("CREATE TRIGGER fail_history BEFORE INSERT ON booking_status_history " +
                    "FOR EACH ROW CALL \"" + FailBookingHistoryTrigger.class.getName() + "\"");
        }
        worker.process();
        assertThat(bookingRepository.findById(booking.id()).orElseThrow().getBookingStatus())
                .isEqualTo(BookingStatus.PICKED_UP);
        assertThat(outboxRepository.findByOperationId(returnOperation.operationId()).orElseThrow().getStatus())
                .isEqualTo(OutboxStatus.RETRY);
        assertThat(vehicles.findById(vehicle.getId()).orElseThrow().getVehicleStatus())
                .isEqualTo(VehicleStatus.AVAILABLE);
        assertThat(ledgers.findByOperationId(returnOperation.operationId())).isPresent();
        assertThat(ledgers.findByOperationId(returnOperation.operationId()).orElseThrow().getPayloadHash())
                .isEqualTo(outboxRepository.findByOperationId(returnOperation.operationId()).orElseThrow().getPayloadHash());
        assertThat(histories.count()).isEqualTo(3);

        try (Connection connection = bookingDataSource.getConnection();
             java.sql.Statement statement = connection.createStatement()) {
            statement.execute("DROP TRIGGER fail_history");
        }
        var retry = outboxRepository.findByOperationId(returnOperation.operationId()).orElseThrow();
        retry.setNextRetryAt(java.time.Instant.now().minusSeconds(1));
        outboxRepository.save(retry);
        worker.process();
        Booking completed = bookingRepository.findById(booking.id()).orElseThrow();
        assertThat(completed.getBookingStatus()).isEqualTo(BookingStatus.COMPLETED);
        assertThat(completed.getActualReturnAt()).isNotNull();
        assertThat(outboxRepository.findByOperationId(returnOperation.operationId()).orElseThrow().getPayload())
                .isEqualTo(originalPayload);
        assertThat(ledgers.findByOperationId(returnOperation.operationId())).isPresent();
        assertThat(ledgers.findByOperationId(returnOperation.operationId()).orElseThrow().getPayloadHash())
                .isEqualTo(outboxRepository.findByOperationId(returnOperation.operationId()).orElseThrow().getPayloadHash());
        assertThat(histories.count()).isEqualTo(3);
        assertThat(bookingHistoryRepository.count()).isEqualTo(4);
    }

    public static class FailBookingHistoryTrigger implements Trigger {
        @Override public void init(Connection connection, String schemaName, String triggerName,
                                  String tableName, boolean before, int type) {}
        @Override public void fire(Connection connection, Object[] oldRow, Object[] newRow)
                throws SQLException {
            throw new SQLException("forced booking callback failure");
        }
        @Override public void close() {}
        @Override public void remove() {}
    }
}
