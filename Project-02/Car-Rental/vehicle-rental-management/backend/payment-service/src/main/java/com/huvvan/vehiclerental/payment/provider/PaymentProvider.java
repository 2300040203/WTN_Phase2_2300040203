package com.huvvan.vehiclerental.payment.provider;
import com.huvvan.vehiclerental.payment.dto.Dtos.ProviderResult;import java.math.BigDecimal;
public interface PaymentProvider{ProviderResult create(String paymentReference,BigDecimal amount,String currency,String method);ProviderResult verify(String providerPaymentId);ProviderResult status(String providerPaymentId);ProviderResult refund(String providerPaymentId,String refundReference,BigDecimal amount,String currency);ProviderResult cancel(String providerPaymentId);boolean verifyWebhook(String payload,String signature);}
