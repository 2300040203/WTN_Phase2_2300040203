package com.huvvan.vehiclerental.booking.repository;
import com.huvvan.vehiclerental.booking.entity.*;import org.springframework.data.jpa.repository.*;import java.util.*;
public interface VehicleBookingLockRepository extends JpaRepository<VehicleBookingLock,UUID>{
 @Modifying @Query(value="INSERT INTO vehicle_booking_locks(vehicle_id) VALUES (:id) ON DUPLICATE KEY UPDATE vehicle_id=vehicle_id",nativeQuery=true) void ensure(UUID id);
 @Lock(jakarta.persistence.LockModeType.PESSIMISTIC_WRITE) @Query("select l from VehicleBookingLock l where l.vehicleId=:id") Optional<VehicleBookingLock> findByIdForUpdate(UUID id);
}
