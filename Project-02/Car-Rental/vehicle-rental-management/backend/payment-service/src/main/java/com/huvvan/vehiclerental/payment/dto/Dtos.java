package com.huvvan.vehiclerental.payment.dto;
import com.huvvan.vehiclerental.payment.entity.*;import jakarta.validation.constraints.*;import java.math.BigDecimal;import java.time.Instant;import java.util.UUID;
public class Dtos{
 public record CreatePaymentRequest(@NotNull UUID bookingId,@NotNull @DecimalMin("0.01") BigDecimal amount,@NotBlank @Size(min=3,max=3) String currency,@NotBlank String paymentMethod,@NotBlank @Size(max=100) String idempotencyKey,@Size(max=500) String description){}
 public record VerifyPaymentRequest(@NotBlank String providerPaymentId){}
 public record RefundRequest(@NotNull @DecimalMin("0.01") BigDecimal amount,@NotBlank @Size(max=500) String reason,@NotBlank @Size(max=100) String idempotencyKey){
  public RefundRequest(BigDecimal amount,String reason){this(amount,reason,null);}
 }
 public record WebhookRequest(@NotBlank String paymentReference,@NotBlank String event,@NotBlank String providerPaymentId,@NotBlank String eventId,@NotBlank String signature){
  public WebhookRequest(String paymentReference,String event,String providerPaymentId,String signature){
   this(paymentReference,event,providerPaymentId,providerPaymentId+":"+event,signature);
  }
 }
 public record PaymentResponse(UUID id,String paymentReference,UUID bookingId,String bookingReference,UUID customerId,BigDecimal amount,String currency,String paymentMethod,PaymentStatus paymentStatus,String provider,String providerPaymentId,Instant createdAt,Instant updatedAt,Instant completedAt){}
 public record TransactionResponse(UUID id,String provider,String providerReference,String transactionType,String transactionStatus,BigDecimal amount,String currency,Instant createdAt){}
 public record RefundResponse(UUID id,String refundReference,UUID paymentId,BigDecimal refundAmount,String refundReason,RefundStatus refundStatus,String providerRefundReference,Instant createdAt,Instant completedAt){}
 public record InvoiceResponse(UUID id,String invoiceNumber,UUID paymentId,UUID bookingId,UUID customerId,BigDecimal subtotal,BigDecimal taxAmount,BigDecimal totalAmount,String currency,Instant invoiceDate,String invoiceStatus){}
 public record BookingInfo(UUID id,String bookingReference,UUID customerId,BigDecimal payableAmount,String currencyCode,String bookingStatus){}
 public record ProviderResult(String providerPaymentId,String transactionReference,String status){}
}
