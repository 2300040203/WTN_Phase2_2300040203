package com.huvvan.vehiclerental.vehicle.repository;
import com.huvvan.vehiclerental.vehicle.entity.*;import org.springframework.data.jpa.repository.JpaRepository;import java.util.*;
public interface VehicleMaintenanceRepository extends JpaRepository<VehicleMaintenance,UUID>{List<VehicleMaintenance> findByVehicleIdOrderByServiceDateDesc(UUID id);}
