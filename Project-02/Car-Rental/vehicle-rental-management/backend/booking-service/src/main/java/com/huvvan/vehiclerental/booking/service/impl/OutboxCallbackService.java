package com.huvvan.vehiclerental.booking.service.impl;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.huvvan.vehiclerental.booking.entity.*;
import com.huvvan.vehiclerental.booking.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.UUID;

@Service
public class OutboxCallbackService {
    private final BookingOutboxRepository outboxRepository;
    private final BookingRepository bookingRepository;
    private final BookingStatusHistoryRepository historyRepository;
    private final ObjectMapper objectMapper;

    public OutboxCallbackService(BookingOutboxRepository outboxRepository,
                                 BookingRepository bookingRepository,
                                 BookingStatusHistoryRepository historyRepository,
                                 ObjectMapper objectMapper) {
        this.outboxRepository = outboxRepository;
        this.bookingRepository = bookingRepository;
        this.historyRepository = historyRepository;
        this.objectMapper = objectMapper;
    }

    @Transactional
    public void complete(UUID operationId, String result) {
        BookingOutbox operation = outboxRepository.findById(operationId).orElseThrow();
        Booking booking = bookingRepository.findByIdForUpdate(operation.getBookingId()).orElseThrow();
        BookingStatus expected = operation.getOperationType() == OperationType.PICKUP
                ? BookingStatus.CONFIRMED : BookingStatus.PICKED_UP;
        BookingStatus next = operation.getOperationType() == OperationType.PICKUP
                ? BookingStatus.PICKED_UP : BookingStatus.COMPLETED;
        if (booking.getBookingStatus() != expected) {
            operation.setStatus(OutboxStatus.PERMANENT_FAILURE);
            operation.setResultStatus(ResultStatus.CONFLICT);
            operation.setResultError("Booking state mismatch");
            return;
        }
        JsonNode resultNode;
        try {
            resultNode = objectMapper.readTree(result);
        } catch (Exception ex) {
            throw new IllegalStateException(ex);
        }
        booking.setBookingStatus(next);
        if (operation.getOperationType() == OperationType.PICKUP) {
            booking.setActualPickupAt(Instant.now());
        } else {
            try {
                JsonNode payload = objectMapper.readTree(operation.getPayload());
                booking.setActualReturnAt(Instant.parse(payload.get("actualReturnAt").asText()));
            } catch (Exception ex) {
                throw new IllegalStateException(ex);
            }
        }
        historyRepository.save(new BookingStatusHistory(booking, expected, next,
                operation.getReason(), operation.getChangedBy(), ChangeSource.USER));
        operation.setResultStatus(ResultStatus.SUCCESS);
        operation.setResultPayload(result);
        operation.setPreviousVehicleStatus(resultNode.path("previousStatus").asText(null));
        operation.setNewVehicleStatus(resultNode.path("newStatus").asText(null));
        operation.setStatus(OutboxStatus.PROCESSED);
        operation.setProcessedAt(Instant.now());
        operation.setLastError(null);
    }

    @Transactional
    public void retry(UUID operationId, String error) {
        BookingOutbox operation = outboxRepository.findById(operationId).orElseThrow();
        operation.setStatus(OutboxStatus.RETRY);
        int attempts = operation.getAttemptCount() + 1;
        operation.setAttemptCount(attempts);
        if (attempts >= 10) {
            permanent(operationId, "Retry limit reached");
            return;
        }
        operation.setNextRetryAt(Instant.now().plus(5L * (1L << Math.min(attempts, 6)),
                ChronoUnit.SECONDS));
        operation.setLastError(error);
        operation.setResultStatus(ResultStatus.RETRYABLE_FAILURE);
        operation.setResultError(error);
    }

    @Transactional
    public void permanent(UUID operationId, String error) {
        BookingOutbox operation = outboxRepository.findById(operationId).orElseThrow();
        operation.setStatus(OutboxStatus.PERMANENT_FAILURE);
        operation.setResultStatus(ResultStatus.PERMANENT_FAILURE);
        operation.setResultError(error);
        operation.setLastError(error);
    }
}
