package com.huvvan.vehiclerental.vehicle.repository;
import com.huvvan.vehiclerental.vehicle.entity.Vehicle;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.*;
import java.util.*;
public interface VehicleRepository extends JpaRepository<Vehicle,UUID>,JpaSpecificationExecutor<Vehicle>{
 boolean existsByRegistrationNumberIgnoreCase(String v); boolean existsByVinIgnoreCase(String v);
 Optional<Vehicle> findByRegistrationNumberIgnoreCase(String v);
 @Lock(LockModeType.PESSIMISTIC_WRITE) @Query("select v from Vehicle v where v.id=:id") Optional<Vehicle> findByIdForUpdate(UUID id);
}
