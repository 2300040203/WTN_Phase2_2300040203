package com.huvvan.vehiclerental.booking;

import com.huvvan.vehiclerental.booking.dto.*;
import com.huvvan.vehiclerental.booking.entity.*;
import com.huvvan.vehiclerental.booking.repository.*;
import com.huvvan.vehiclerental.booking.service.BookingService;
import com.huvvan.vehiclerental.booking.service.impl.OutboxWorker;
import com.huvvan.vehiclerental.booking.service.impl.OutboxCallbackService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestTemplate;
import org.springframework.boot.test.mock.mockito.SpyBean;

import java.time.LocalDate;
import java.time.ZoneId;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doThrow;

@SpringBootTest
class BookingServiceIntegrationTests {
    @Autowired BookingService service;
    @Autowired RestTemplate restTemplate;
    @Autowired BookingRepository bookingRepository;
    @Autowired BookingStatusHistoryRepository historyRepository;
    @Autowired BookingOutboxRepository outboxRepository;
    @Autowired VehicleBookingLockRepository lockRepository;
    @Autowired OutboxWorker worker;
    @SpyBean OutboxCallbackService callbackService;
    MockRestServiceServer server;

    @BeforeEach
    void clean() {
        outboxRepository.deleteAll();
        historyRepository.deleteAll();
        bookingRepository.deleteAll();
        lockRepository.deleteAll();
        server = MockRestServiceServer.bindTo(restTemplate).build();
    }

    private void vehicleInfo(UUID vehicleId) {
        server.expect(requestTo("http://localhost:8083/internal/vehicles/" + vehicleId + "/booking-info"))
                .andRespond(withSuccess("""
                        {"vehicleId":"%s","vehicleStatus":"AVAILABLE","dailyRentalPrice":1200,
                         "securityDeposit":5000,"currencyCode":"INR","minimumRentalDays":1,
                         "maximumRentalDays":10,"eligible":true}
                        """.formatted(vehicleId), MediaType.APPLICATION_JSON));
    }

    @Test
    void serverPricingAndInitialHistoryArePersisted() {
        UUID vehicle = UUID.randomUUID();
        vehicleInfo(vehicle);
        BookingResponse response = service.create(new CreateBookingRequest(
                vehicle, LocalDate.of(2030,1,10), LocalDate.of(2030,1,12),
                "Pickup", "Return"), UUID.randomUUID());
        assertThat(response.dailyRate()).isEqualByComparingTo("1200");
        assertThat(response.rentalDays()).isEqualTo(2);
        assertThat(response.baseRentalAmount()).isEqualByComparingTo("2400");
        assertThat(response.totalAmount()).isEqualByComparingTo("7400");
        assertThat(historyRepository.count()).isEqualTo(1);
        assertThat(bookingRepository.findById(response.id()).orElseThrow().getBookingStatus())
                .isEqualTo(BookingStatus.PENDING);
        server.verify();
    }

    @Test
    void adjacentBookingsAreAllowed() {
        UUID vehicle = UUID.randomUUID();
        vehicleInfo(vehicle);
        vehicleInfo(vehicle);
        service.create(new CreateBookingRequest(vehicle, LocalDate.of(2030,2,10),
                LocalDate.of(2030,2,12), "A", "A"), UUID.randomUUID());
        service.create(new CreateBookingRequest(vehicle, LocalDate.of(2030,2,12),
                LocalDate.of(2030,2,15), "B", "B"), UUID.randomUUID());
        assertThat(bookingRepository.count()).isEqualTo(2);
        server.verify();
    }

    @Test
    void repeatedPickupUsesSameDeterministicOperation() {
        UUID vehicle = UUID.randomUUID();
        vehicleInfo(vehicle);
        LocalDate start=LocalDate.now(ZoneId.of("Asia/Kolkata"));
        BookingResponse booking = service.create(new CreateBookingRequest(vehicle,
                start, start.plusDays(2), "A", "A"),
                UUID.randomUUID());
        service.confirm(booking.id(), UUID.randomUUID());
        UUID staff = UUID.randomUUID();
        OperationResponse first = service.pickup(booking.id(),
                new ReasonRequest("Pickup"), staff);
        OperationResponse second = service.pickup(booking.id(),
                new ReasonRequest("Pickup"), staff);
        assertThat(first.operationId()).isEqualTo(second.operationId());
        assertThat(first.operationId()).hasSize(64);
        assertThat(outboxRepository.findByOperationId(first.operationId())).isPresent();
    }

    @Test
    void integratedBookingPickupReturnLifecycle() {
        UUID vehicle=UUID.randomUUID();
        vehicleInfo(vehicle);
        LocalDate start=LocalDate.now(ZoneId.of("Asia/Kolkata"));
        BookingResponse booking=service.create(new CreateBookingRequest(vehicle,start,start.plusDays(2),"A","A"),UUID.randomUUID());
        assertThat(booking.bookingStatus()).isEqualTo(BookingStatus.PENDING);
        service.confirm(booking.id(),UUID.randomUUID());
        UUID staff=UUID.randomUUID();
        OperationResponse pickup=service.pickup(booking.id(),new ReasonRequest("Pickup"),staff);
        server.verify();
        server=MockRestServiceServer.bindTo(restTemplate).build();
        server.expect(requestTo("http://localhost:8083/internal/vehicles/"+vehicle+"/mark-rented"))
                .andRespond(withSuccess("{\"operationId\":\""+pickup.operationId()+"\",\"resultStatus\":\"SUCCESS\",\"resultPayload\":\"{\\\"vehicleId\\\":\\\""+vehicle+"\\\",\\\"newStatus\\\":\\\"RENTED\\\"}\"}",MediaType.APPLICATION_JSON));
        worker.process();
        assertThat(bookingRepository.findById(booking.id()).orElseThrow().getBookingStatus()).isEqualTo(BookingStatus.PICKED_UP);
        server.verify();
        OperationResponse ret=service.returnVehicle(booking.id(),new ReasonRequest("Return"),staff);
        server=MockRestServiceServer.bindTo(restTemplate).build();
        server.expect(requestTo("http://localhost:8083/internal/vehicles/"+vehicle+"/release-after-return"))
                .andRespond(withSuccess("{\"operationId\":\""+ret.operationId()+"\",\"resultStatus\":\"SUCCESS\",\"resultPayload\":\"{\\\"vehicleId\\\":\\\""+vehicle+"\\\",\\\"newStatus\\\":\\\"AVAILABLE\\\"}\"}",MediaType.APPLICATION_JSON));
        worker.process();
        assertThat(bookingRepository.findById(booking.id()).orElseThrow().getBookingStatus()).isEqualTo(BookingStatus.COMPLETED);
        assertThat(historyRepository.count()).isEqualTo(4);
        assertThat(service.pickup(booking.id(),new ReasonRequest("Pickup"),staff).operationId()).isEqualTo(pickup.operationId());
        assertThat(service.returnVehicle(booking.id(),new ReasonRequest("Return"),staff).operationId()).isEqualTo(ret.operationId());
        server.verify();
    }

    @Test
    void pickupCallbackFailureRetriesSameOperationAndDoesNotDuplicateHistory() {
        UUID vehicle=UUID.randomUUID();
        vehicleInfo(vehicle);
        LocalDate start=LocalDate.now(ZoneId.of("Asia/Kolkata"));
        BookingResponse booking=service.create(new CreateBookingRequest(vehicle,start,start.plusDays(2),"A","A"),UUID.randomUUID());
        service.confirm(booking.id(),UUID.randomUUID());
        UUID staff=UUID.randomUUID();
        OperationResponse pickup=service.pickup(booking.id(),new ReasonRequest("Pickup"),staff);
        server.verify();
        server=MockRestServiceServer.bindTo(restTemplate).build();
        server.expect(requestTo("http://localhost:8083/internal/vehicles/"+vehicle+"/mark-rented"))
                .andRespond(withSuccess("{\"operationId\":\""+pickup.operationId()+"\",\"resultStatus\":\"SUCCESS\",\"resultPayload\":\"{\\\"vehicleId\\\":\\\""+vehicle+"\\\",\\\"newStatus\\\":\\\"RENTED\\\"}\"}",MediaType.APPLICATION_JSON));
        doThrow(new RuntimeException("forced callback failure")).doCallRealMethod()
                .when(callbackService).complete(any(), any());
        worker.process();
        assertThat(bookingRepository.findById(booking.id()).orElseThrow().getBookingStatus()).isEqualTo(BookingStatus.CONFIRMED);
        assertThat(outboxRepository.findByOperationId(pickup.operationId()).orElseThrow().getStatus()).isEqualTo(OutboxStatus.RETRY);
        server.verify();
        server=MockRestServiceServer.bindTo(restTemplate).build();
        server.expect(requestTo("http://localhost:8083/internal/vehicles/"+vehicle+"/mark-rented"))
                .andRespond(withSuccess("{\"operationId\":\""+pickup.operationId()+"\",\"resultStatus\":\"SUCCESS\",\"resultPayload\":\"{\\\"vehicleId\\\":\\\""+vehicle+"\\\",\\\"newStatus\\\":\\\"RENTED\\\"}\"}",MediaType.APPLICATION_JSON));
        var retryOperation=outboxRepository.findByOperationId(pickup.operationId()).orElseThrow();
        retryOperation.setNextRetryAt(java.time.Instant.now().minusSeconds(1));
        outboxRepository.save(retryOperation);
        worker.process();
        assertThat(bookingRepository.findById(booking.id()).orElseThrow().getBookingStatus()).isEqualTo(BookingStatus.PICKED_UP);
        assertThat(historyRepository.count()).isEqualTo(3);
        assertThat(outboxRepository.findByOperationId(pickup.operationId()).orElseThrow().getStatus()).isEqualTo(OutboxStatus.PROCESSED);
        server.verify();
    }

    @Test
    void expiredClaimIsReclaimedAndProcessed() {
        UUID vehicle=UUID.randomUUID();
        vehicleInfo(vehicle);
        LocalDate start=LocalDate.now(ZoneId.of("Asia/Kolkata"));
        BookingResponse booking=service.create(new CreateBookingRequest(vehicle,start,start.plusDays(2),"A","A"),UUID.randomUUID());
        service.confirm(booking.id(),UUID.randomUUID());
        OperationResponse pickup=service.pickup(booking.id(),new ReasonRequest("Pickup"),UUID.randomUUID());
        BookingOutbox operation=outboxRepository.findByOperationId(pickup.operationId()).orElseThrow();
        assertThat(outboxRepository.claim(operation.getId(),java.time.Instant.now(),java.time.Instant.now().minusSeconds(600),"worker-one")).isEqualTo(1);
        operation.setClaimedAt(java.time.Instant.now().minusSeconds(600));
        outboxRepository.save(operation);
        server.verify();
        server=MockRestServiceServer.bindTo(restTemplate).build();
        server.expect(requestTo("http://localhost:8083/internal/vehicles/"+vehicle+"/mark-rented"))
                .andRespond(withSuccess("{\"operationId\":\""+pickup.operationId()+"\",\"resultStatus\":\"SUCCESS\",\"resultPayload\":\"{\\\"vehicleId\\\":\\\""+vehicle+"\\\",\\\"newStatus\\\":\\\"RENTED\\\"}\"}",MediaType.APPLICATION_JSON));
        worker.process();
        assertThat(bookingRepository.findById(booking.id()).orElseThrow().getBookingStatus()).isEqualTo(BookingStatus.PICKED_UP);
        assertThat(outboxRepository.findByOperationId(pickup.operationId()).orElseThrow().getStatus()).isEqualTo(OutboxStatus.PROCESSED);
        server.verify();
    }

    @Test
    void sequenceOrderingBlocksLaterOperationDuringRecovery() {
        UUID vehicle=UUID.randomUUID();
        vehicleInfo(vehicle);
        LocalDate start=LocalDate.now(ZoneId.of("Asia/Kolkata"));
        BookingResponse booking=service.create(new CreateBookingRequest(vehicle,start,start.plusDays(2),"A","A"),UUID.randomUUID());
        UUID staff=UUID.randomUUID();
        String pickupId="1".repeat(64),returnId="2".repeat(64);
        String pickupPayload="{\"bookingId\":\""+booking.id()+"\",\"bookingReference\":\""+booking.bookingReference()+"\",\"vehicleId\":\""+vehicle+"\",\"operationType\":\"PICKUP\",\"changedBy\":\""+staff+"\",\"reason\":\"Pickup\"}";
        String returnPayload="{\"bookingId\":\""+booking.id()+"\",\"bookingReference\":\""+booking.bookingReference()+"\",\"vehicleId\":\""+vehicle+"\",\"operationType\":\"RETURN\",\"changedBy\":\""+staff+"\",\"reason\":\"Return\",\"actualReturnAt\":\"2026-12-30T00:00:00Z\"}";
        BookingOutbox pickup=outboxRepository.save(new BookingOutbox(pickupId,booking.id(),vehicle,OperationType.PICKUP,1,pickupPayload,"a".repeat(64),staff,"Pickup"));
        outboxRepository.save(new BookingOutbox(returnId,booking.id(),vehicle,OperationType.RETURN,2,returnPayload,"b".repeat(64),staff,"Return"));
        server.verify();
        assertThat(outboxRepository.earlierUnresolved(booking.id(),2)).isTrue();
        pickup.setStatus(OutboxStatus.PROCESSED);
        outboxRepository.save(pickup);
        assertThat(outboxRepository.earlierUnresolved(booking.id(),2)).isFalse();
    }

    @Test
    void returnCallbackFailureRetriesSameOperationAndPreservesReturnTimestamp() {
        UUID vehicle=UUID.randomUUID();
        vehicleInfo(vehicle);
        LocalDate start=LocalDate.now(ZoneId.of("Asia/Kolkata"));
        BookingResponse booking=service.create(new CreateBookingRequest(vehicle,start,start.plusDays(2),"A","A"),UUID.randomUUID());
        service.confirm(booking.id(),UUID.randomUUID());
        UUID staff=UUID.randomUUID();
        OperationResponse pickup=service.pickup(booking.id(),new ReasonRequest("Pickup"),staff);
        server.verify();
        server=MockRestServiceServer.bindTo(restTemplate).build();
        server.expect(requestTo("http://localhost:8083/internal/vehicles/"+vehicle+"/mark-rented"))
                .andRespond(withSuccess("{\"operationId\":\""+pickup.operationId()+"\",\"resultStatus\":\"SUCCESS\",\"resultPayload\":\"{\\\"vehicleId\\\":\\\""+vehicle+"\\\",\\\"newStatus\\\":\\\"RENTED\\\"}\"}",MediaType.APPLICATION_JSON));
        worker.process();
        server.verify();
        OperationResponse ret=service.returnVehicle(booking.id(),new ReasonRequest("Return"),staff);
        String originalReturn=outboxRepository.findByOperationId(ret.operationId()).orElseThrow().getPayload();
        server=MockRestServiceServer.bindTo(restTemplate).build();
        server.expect(requestTo("http://localhost:8083/internal/vehicles/"+vehicle+"/release-after-return"))
                .andRespond(withSuccess("{\"operationId\":\""+ret.operationId()+"\",\"resultStatus\":\"SUCCESS\",\"resultPayload\":\"{\\\"vehicleId\\\":\\\""+vehicle+"\\\",\\\"newStatus\\\":\\\"AVAILABLE\\\"}\"}",MediaType.APPLICATION_JSON));
        doThrow(new RuntimeException("forced return callback failure")).doCallRealMethod()
                .when(callbackService).complete(any(), any());
        worker.process();
        assertThat(bookingRepository.findById(booking.id()).orElseThrow().getBookingStatus()).isEqualTo(BookingStatus.PICKED_UP);
        assertThat(outboxRepository.findByOperationId(ret.operationId()).orElseThrow().getStatus()).isEqualTo(OutboxStatus.RETRY);
        server.verify();
        server=MockRestServiceServer.bindTo(restTemplate).build();
        server.expect(requestTo("http://localhost:8083/internal/vehicles/"+vehicle+"/release-after-return"))
                .andRespond(withSuccess("{\"operationId\":\""+ret.operationId()+"\",\"resultStatus\":\"SUCCESS\",\"resultPayload\":\"{\\\"vehicleId\\\":\\\""+vehicle+"\\\",\\\"newStatus\\\":\\\"AVAILABLE\\\"}\"}",MediaType.APPLICATION_JSON));
        var retryOperation=outboxRepository.findByOperationId(ret.operationId()).orElseThrow();
        retryOperation.setNextRetryAt(java.time.Instant.now().minusSeconds(1));
        outboxRepository.save(retryOperation);
        worker.process();
        Booking completed=bookingRepository.findById(booking.id()).orElseThrow();
        assertThat(completed.getBookingStatus()).isEqualTo(BookingStatus.COMPLETED);
        assertThat(completed.getActualReturnAt()).isNotNull();
        assertThat(outboxRepository.findByOperationId(ret.operationId()).orElseThrow().getPayload()).isEqualTo(originalReturn);
        assertThat(historyRepository.count()).isEqualTo(4);
        server.verify();
    }
}
