package com.huvvan.vehiclerental.vehicle.dto.response;
import com.huvvan.vehiclerental.vehicle.entity.*;import java.math.BigDecimal;import java.time.LocalDate;import java.util.UUID;
public record MaintenanceResponse(UUID id,MaintenanceType maintenanceType,String description,LocalDate serviceDate,LocalDate nextServiceDate,BigDecimal odometerReading,BigDecimal serviceCost,String serviceProvider,MaintenanceStatus maintenanceStatus){}
