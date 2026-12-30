package com.huvvan.vehiclerental.payment.repository;
import com.huvvan.vehiclerental.payment.entity.PaymentTransaction;import org.springframework.data.jpa.repository.JpaRepository;import java.util.*;
public interface TransactionRepository extends JpaRepository<PaymentTransaction,UUID>{List<PaymentTransaction> findByPaymentIdOrderByCreatedAtDesc(UUID p);Optional<PaymentTransaction> findByProviderReference(String r);}
