package com.huvvan.vehiclerental.vehicle.repository;
import com.huvvan.vehiclerental.vehicle.entity.*;import org.springframework.data.jpa.repository.*;import java.util.*;
public interface VehicleImageRepository extends JpaRepository<VehicleImage,UUID>{
 List<VehicleImage> findByVehicleIdOrderByDisplayOrderAsc(UUID id);
 @Modifying @Query("update VehicleImage i set i.primaryImage=false where i.vehicle.id=:vehicleId and i.primaryImage=true") int clearPrimary(UUID vehicleId);
}
