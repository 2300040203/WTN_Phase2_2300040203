package com.huvvan.vehiclerental.vehicle.dto.request;
import jakarta.validation.constraints.*;
public record DeactivationRequest(@NotBlank @Size(max=500) String reason){}
