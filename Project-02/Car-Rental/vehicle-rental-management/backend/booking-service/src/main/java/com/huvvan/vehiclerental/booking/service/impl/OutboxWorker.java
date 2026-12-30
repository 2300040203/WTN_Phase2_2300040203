package com.huvvan.vehiclerental.booking.service.impl;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.huvvan.vehiclerental.booking.entity.*;
import com.huvvan.vehiclerental.booking.integration.VehicleBookingClient;
import com.huvvan.vehiclerental.booking.repository.*;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestClientException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.UUID;

@Component
public class OutboxWorker {
    private static final Logger log = LoggerFactory.getLogger(OutboxWorker.class);
    private final BookingOutboxRepository outboxRepository;
    private final BookingRepository bookingRepository;
    private final BookingStatusHistoryRepository historyRepository;
    private final VehicleBookingClient vehicleClient;
    private final ObjectMapper objectMapper;
    private final OutboxCallbackService callbackService;
    private final String workerId = "booking-worker-" + UUID.randomUUID();

    public OutboxWorker(BookingOutboxRepository outboxRepository,
                        BookingRepository bookingRepository,
                        BookingStatusHistoryRepository historyRepository,
                        VehicleBookingClient vehicleClient,
                        ObjectMapper objectMapper,
                        OutboxCallbackService callbackService) {
        this.outboxRepository = outboxRepository;
        this.bookingRepository = bookingRepository;
        this.historyRepository = historyRepository;
        this.vehicleClient = vehicleClient;
        this.objectMapper = objectMapper;
        this.callbackService = callbackService;
    }

    @Scheduled(fixedDelay = 5000)
    public void process() {
        Instant now=Instant.now();
        for (BookingOutbox operation : outboxRepository.findCandidates(now,now.minus(5,ChronoUnit.MINUTES))) {
            if (outboxRepository.earlierUnresolved(operation.getBookingId(), operation.getSequenceNumber())) continue;
            int claimed = outboxRepository.claim(operation.getId(), now, now.minus(5,ChronoUnit.MINUTES), workerId);
            if (claimed != 1) {
                log.warn("Outbox claim lost operationId={} workerId={}", operation.getOperationId(), workerId);
                continue;
            }
            log.info("Outbox claimed operationId={} operationType={} workerId={}",
                    operation.getOperationId(), operation.getOperationType(), workerId);
            try {
                JsonNode payload = objectMapper.readTree(operation.getPayload());
                String result;
                if (operation.getOperationType() == OperationType.PICKUP) {
                    result = vehicleClient.markRented(operation.getVehicleId(), operation.getOperationId(),
                            operation.getPayloadHash(), operation.getBookingId(),
                            payload.get("bookingReference").asText(), operation.getChangedBy(),
                            operation.getReason());
                } else {
                    result = vehicleClient.releaseAfterReturn(operation.getVehicleId(), operation.getOperationId(),
                            operation.getPayloadHash(), operation.getBookingId(),
                            payload.get("bookingReference").asText(), operation.getChangedBy(),
                            operation.getReason(), payload.get("actualReturnAt").asText());
                }
                callbackService.complete(operation.getId(), result);
            } catch (HttpClientErrorException ex) {
                log.warn("Permanent outbox failure operationId={} status={} error={}",
                        operation.getOperationId(), ex.getStatusCode().value(), ex.getResponseBodyAsString());
                callbackService.permanent(operation.getId(), ex.getStatusCode().value() + ": " + ex.getResponseBodyAsString());
            } catch (RestClientException ex) {
                log.warn("Retryable outbox failure operationId={} error={}",
                        operation.getOperationId(), ex.getMessage());
                callbackService.retry(operation.getId(), ex.getMessage());
            } catch (Exception ex) {
                log.warn("Retryable outbox failure operationId={} error={}",
                        operation.getOperationId(), ex.getMessage());
                callbackService.retry(operation.getId(), ex.getMessage());
            }
        }
    }

}
