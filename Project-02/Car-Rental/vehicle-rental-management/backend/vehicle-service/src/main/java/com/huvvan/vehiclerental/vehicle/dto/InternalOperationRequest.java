package com.huvvan.vehiclerental.vehicle.dto;
import jakarta.validation.constraints.*;import java.time.Instant;import java.util.UUID;
public record InternalOperationRequest(@NotBlank String operationId,@NotBlank String payloadHash,@NotNull UUID bookingId,@NotBlank String bookingReference,@NotNull UUID vehicleId,@NotBlank String operationType,@NotNull UUID changedBy,@NotBlank String reason,Instant actualReturnAt){}
