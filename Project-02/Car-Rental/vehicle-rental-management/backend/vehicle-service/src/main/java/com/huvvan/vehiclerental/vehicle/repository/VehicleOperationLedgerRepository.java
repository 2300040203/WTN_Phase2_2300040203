package com.huvvan.vehiclerental.vehicle.repository;
import com.huvvan.vehiclerental.vehicle.entity.*;import org.springframework.data.jpa.repository.JpaRepository;import java.util.*;
public interface VehicleOperationLedgerRepository extends JpaRepository<VehicleOperationLedger,UUID>{Optional<VehicleOperationLedger> findByOperationId(String operationId);}
