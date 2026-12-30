package com.huvvan.vehiclerental.payment.service;
import com.huvvan.vehiclerental.payment.entity.*;import com.huvvan.vehiclerental.payment.repository.*;import org.springframework.stereotype.Component;import org.springframework.transaction.annotation.*;
import java.util.UUID;
@Component public class InvoiceCreationService{private final InvoiceRepository r;public InvoiceCreationService(InvoiceRepository r){this.r=r;}@Transactional public void create(Payment p){if(r.findByPaymentId(p.getId()).isPresent())return;String n="INV-"+UUID.randomUUID().toString().substring(0,8).toUpperCase();r.saveAndFlush(new Invoice(n,p.getId(),p.getBookingId(),p.getCustomerId(),p.getAmount(),p.getCurrency()));}}
