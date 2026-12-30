package com.huvvan.vehiclerental.booking.dto;
import java.time.Instant;
import java.util.UUID;
public record FailedOperationResponse(UUID bookingId,String bookingReference,String operationId,String operationType,String failureReason,int retryCount,Instant createdAt,Instant lastAttemptAt,String safeError){}
