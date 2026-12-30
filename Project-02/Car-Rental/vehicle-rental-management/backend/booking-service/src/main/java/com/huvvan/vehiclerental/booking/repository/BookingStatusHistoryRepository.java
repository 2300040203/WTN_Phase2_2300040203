package com.huvvan.vehiclerental.booking.repository;
import com.huvvan.vehiclerental.booking.entity.*;import org.springframework.data.jpa.repository.JpaRepository;import java.util.UUID;
public interface BookingStatusHistoryRepository extends JpaRepository<BookingStatusHistory,UUID>{}
