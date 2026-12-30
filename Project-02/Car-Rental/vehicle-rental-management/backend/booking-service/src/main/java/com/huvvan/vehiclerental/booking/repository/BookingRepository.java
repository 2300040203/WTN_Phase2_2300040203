package com.huvvan.vehiclerental.booking.repository;
import com.huvvan.vehiclerental.booking.entity.*;import org.springframework.data.jpa.repository.*;import java.time.LocalDate;import java.util.*;
public interface BookingRepository extends JpaRepository<Booking,UUID>{
 Optional<Booking> findByBookingReference(String r);
 @Query("select count(b)>0 from Booking b where b.vehicleId=:vehicle and b.bookingStatus in ('PENDING','CONFIRMED','PICKED_UP') and b.startDate<:end and b.endDate>:start")
 boolean overlaps(UUID vehicle,LocalDate start,LocalDate end);
 @Lock(jakarta.persistence.LockModeType.PESSIMISTIC_WRITE) @Query("select b from Booking b where b.id=:id") Optional<Booking> findByIdForUpdate(UUID id);
}
