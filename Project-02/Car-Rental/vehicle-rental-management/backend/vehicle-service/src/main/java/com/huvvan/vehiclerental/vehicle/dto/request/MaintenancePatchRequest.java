package com.huvvan.vehiclerental.vehicle.dto.request;
import com.huvvan.vehiclerental.vehicle.entity.MaintenanceStatus;import jakarta.validation.constraints.*;import java.math.BigDecimal;import java.time.LocalDate;
public record MaintenancePatchRequest(MaintenanceStatus status,@Size(max=2000) String description,LocalDate nextServiceDate,@DecimalMin("0") BigDecimal odometerReading,@DecimalMin("0") BigDecimal serviceCost,@Size(max=150) String serviceProvider){}
