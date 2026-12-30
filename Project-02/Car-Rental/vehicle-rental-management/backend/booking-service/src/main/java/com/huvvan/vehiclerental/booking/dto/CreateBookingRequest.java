package com.huvvan.vehiclerental.booking.dto;
import jakarta.validation.constraints.*;import java.time.LocalDate;import java.util.UUID;
public record CreateBookingRequest(@NotNull UUID vehicleId,@NotNull LocalDate startDate,@NotNull LocalDate endDate,@NotBlank @Size(max=255) String pickupLocation,@NotBlank @Size(max=255) String returnLocation){}
