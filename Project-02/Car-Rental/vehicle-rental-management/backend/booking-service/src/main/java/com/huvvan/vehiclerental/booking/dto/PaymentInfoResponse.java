package com.huvvan.vehiclerental.booking.dto;
import com.huvvan.vehiclerental.booking.entity.BookingStatus;import java.math.BigDecimal;import java.util.UUID;
public record PaymentInfoResponse(UUID id,String bookingReference,UUID customerId,BigDecimal payableAmount,String currencyCode,BookingStatus bookingStatus){}
