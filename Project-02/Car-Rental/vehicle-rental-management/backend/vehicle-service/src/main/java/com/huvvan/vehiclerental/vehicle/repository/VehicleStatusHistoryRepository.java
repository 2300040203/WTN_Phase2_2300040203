package com.huvvan.vehiclerental.vehicle.repository;
import com.huvvan.vehiclerental.vehicle.entity.*;import org.springframework.data.jpa.repository.JpaRepository;import java.util.UUID;
public interface VehicleStatusHistoryRepository extends JpaRepository<VehicleStatusHistory,UUID>{}
