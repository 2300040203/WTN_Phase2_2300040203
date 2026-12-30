package com.huvvan.vehiclerental.vehicle.mapper;
import com.huvvan.vehiclerental.vehicle.dto.response.*;import com.huvvan.vehiclerental.vehicle.entity.*;import org.springframework.stereotype.Component;
@Component public class VehicleMapper {
 public VehicleResponse toResponse(Vehicle v){return new VehicleResponse(v.getId(),v.getRegistrationNumber(),v.getVin(),v.getBrand(),v.getModel(),v.getVariant(),v.getManufacturingYear(),v.getCategory(),v.getFuelType(),v.getTransmission(),v.getSeatingCapacity(),v.getEngineCapacityCc(),v.getMileage(),v.getColor(),v.getDescription(),v.getBasePricePerDay(),v.getSecurityDeposit(),v.getCurrentOdometer(),v.getVehicleStatus(),v.getCity(),v.getState(),v.getCountry(),v.getCurrencyCode(),v.getMinimumRentalDays(),v.getMaximumRentalDays(),v.getCreatedAt(),v.getUpdatedAt());}
 public ImageResponse toResponse(VehicleImage i){return new ImageResponse(i.getId(),i.getImageUrl(),i.getDisplayOrder(),i.isPrimaryImage());}
 public MaintenanceResponse toResponse(VehicleMaintenance m){return new MaintenanceResponse(m.getId(),m.getMaintenanceType(),m.getDescription(),m.getServiceDate(),m.getNextServiceDate(),m.getOdometerReading(),m.getServiceCost(),m.getServiceProvider(),m.getMaintenanceStatus());}
}
