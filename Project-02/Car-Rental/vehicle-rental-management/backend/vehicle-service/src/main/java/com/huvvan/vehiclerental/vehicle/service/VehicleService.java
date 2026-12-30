package com.huvvan.vehiclerental.vehicle.service;
import com.huvvan.vehiclerental.vehicle.dto.request.*;import com.huvvan.vehiclerental.vehicle.dto.response.*;import com.huvvan.vehiclerental.vehicle.entity.*;import org.springframework.data.domain.*;import java.math.BigDecimal;import java.util.*;
public interface VehicleService {
 VehicleResponse create(CreateVehicleRequest r,UUID changedBy); VehicleResponse get(UUID id); Page<VehicleResponse> list(Pageable p);
 Page<VehicleResponse> search(Category category,String brand,String model,String city,String state,FuelType fuel,Transmission transmission,Integer seats,BigDecimal min,BigDecimal max,Integer minYear,Integer maxYear,VehicleStatus status,Pageable p);
 VehicleResponse update(UUID id,UpdateVehicleRequest r); VehicleResponse status(UUID id,StatusRequest r,UUID changedBy,boolean admin);
 VehicleResponse deactivate(UUID id,DeactivationRequest r,UUID changedBy);
 ImageResponse addImage(UUID id,ImageRequest r); List<ImageResponse> images(UUID id); void deleteImage(UUID id,UUID imageId);
 MaintenanceResponse createMaintenance(UUID id,MaintenanceRequest r); List<MaintenanceResponse> maintenance(UUID id); MaintenanceResponse patchMaintenance(UUID id,UUID mid,MaintenancePatchRequest r,UUID changedBy);
}
