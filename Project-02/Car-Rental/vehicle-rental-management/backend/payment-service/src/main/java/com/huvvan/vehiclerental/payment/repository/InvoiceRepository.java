package com.huvvan.vehiclerental.payment.repository;
import com.huvvan.vehiclerental.payment.entity.Invoice;import org.springframework.data.jpa.repository.JpaRepository;import java.util.*;
public interface InvoiceRepository extends JpaRepository<Invoice,UUID>{Optional<Invoice> findByPaymentId(UUID p);Optional<Invoice> findByBookingId(UUID b);}
