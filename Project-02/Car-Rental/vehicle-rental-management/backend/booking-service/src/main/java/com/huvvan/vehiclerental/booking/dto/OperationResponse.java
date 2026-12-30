package com.huvvan.vehiclerental.booking.dto;
import java.time.Instant;
public record OperationResponse(String operationId,String operationType,String operationStatus,Instant createdAt,Instant processedAt,int retryCount,String lastError,String resultStatus,String resultSummary){}
