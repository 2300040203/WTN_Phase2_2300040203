package com.huvvan.vehiclerental.payment.service;
import com.huvvan.vehiclerental.payment.entity.Payment;import com.huvvan.vehiclerental.payment.repository.PaymentRepository;import org.springframework.stereotype.Component;import org.springframework.transaction.annotation.*;
@Component public class PaymentCreationPersistence{private final PaymentRepository r;public PaymentCreationPersistence(PaymentRepository r){this.r=r;}@Transactional(propagation=Propagation.REQUIRES_NEW)public Payment save(Payment p){return r.saveAndFlush(p);}}
