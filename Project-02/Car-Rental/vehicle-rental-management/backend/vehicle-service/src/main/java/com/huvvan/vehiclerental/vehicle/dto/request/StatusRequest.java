package com.huvvan.vehiclerental.vehicle.dto.request;
import com.huvvan.vehiclerental.vehicle.entity.VehicleStatus;import jakarta.validation.constraints.*;
public record StatusRequest(@NotNull VehicleStatus newStatus,@NotBlank @Size(max=500) String reason){}
