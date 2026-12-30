package com.huvvan.vehiclerental.payment.service;

import com.huvvan.vehiclerental.payment.dto.Dtos.*;
import com.huvvan.vehiclerental.payment.entity.*;
import com.huvvan.vehiclerental.payment.exception.PaymentExceptions;
import com.huvvan.vehiclerental.payment.integration.*;
import com.huvvan.vehiclerental.payment.provider.PaymentProvider;
import com.huvvan.vehiclerental.payment.repository.*;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.pdmodel.PDPage;
import org.apache.pdfbox.pdmodel.PDPageContentStream;
import org.apache.pdfbox.pdmodel.common.PDRectangle;
import org.apache.pdfbox.pdmodel.font.PDType1Font;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.io.ByteArrayOutputStream;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.UUID;

@Service
public class PaymentServiceImpl implements PaymentService {
    private final PaymentRepository payments;
    private final TransactionRepository transactions;
    private final RefundRepository refunds;
    private final InvoiceRepository invoicesRepository;
    private final BookingPaymentClient bookingClient;
    private final PaymentProvider provider;
    private final BookingPaymentLock bookingLock;
    private final PaymentCreationPersistence creationPersistence;
    private final InvoiceCreationService invoiceCreation;
    private final WebhookTransactionRecorder webhookRecorder;

    public PaymentServiceImpl(PaymentRepository payments,
                              TransactionRepository transactions,
                              RefundRepository refunds,
                              InvoiceRepository invoicesRepository,
                              BookingPaymentClient bookingClient,
                              PaymentProvider provider,
                              BookingPaymentLock bookingLock,
                              PaymentCreationPersistence creationPersistence,
                              InvoiceCreationService invoiceCreation,
                              WebhookTransactionRecorder webhookRecorder) {
        this.payments = payments;
        this.transactions = transactions;
        this.refunds = refunds;
        this.invoicesRepository = invoicesRepository;
        this.bookingClient = bookingClient;
        this.provider = provider;
        this.bookingLock = bookingLock;
        this.creationPersistence = creationPersistence;
        this.invoiceCreation = invoiceCreation;
        this.webhookRecorder = webhookRecorder;
    }

    @Override
    @Transactional
    public PaymentResponse create(CreatePaymentRequest request, UUID customerId) {
        var existing = payments.findByCustomerIdAndIdempotencyKey(
                customerId, request.idempotencyKey());
        if (existing.isPresent()) {
            return response(existing.get());
        }

        var lockHandle = bookingLock.acquire(request.bookingId());
        if (lockHandle == null) {
            throw new PaymentExceptions.Conflict(
                    "Another payment creation for this booking is in progress.");
        }

        try {
            existing = payments.findByCustomerIdAndIdempotencyKey(
                    customerId, request.idempotencyKey());
            if (existing.isPresent()) {
                return response(existing.get());
            }

            BookingInfo booking;
            try {
                booking = bookingClient.get(request.bookingId());
            } catch (Exception exception) {
                throw new PaymentExceptions.IntegrationFailure(
                        "Booking service unavailable.");
            }

            if (booking == null || !booking.customerId().equals(customerId)) {
                throw new PaymentExceptions.Forbidden("Booking ownership mismatch.");
            }
            if (!"PENDING".equals(booking.bookingStatus())
                    && !"CONFIRMED".equals(booking.bookingStatus())) {
                throw new PaymentExceptions.Conflict(
                        "Booking is not eligible for payment.");
            }
            if (request.amount().compareTo(booking.payableAmount()) != 0) {
                throw new PaymentExceptions.BadRequest(
                        "Amount does not match authoritative booking amount.");
            }
            if (!request.currency().equalsIgnoreCase(booking.currencyCode())) {
                throw new PaymentExceptions.BadRequest(
                        "Currency does not match booking currency.");
            }
            if (payments.existsByBookingIdAndPaymentStatusIn(
                    request.bookingId(),
                    List.of(PaymentStatus.INITIATED,
                            PaymentStatus.PROCESSING,
                            PaymentStatus.SUCCEEDED,
                            PaymentStatus.REFUND_PENDING,
                            PaymentStatus.PARTIALLY_REFUNDED,
                            PaymentStatus.REFUNDED))) {
                throw new PaymentExceptions.Conflict(
                        "Booking already has an active or successful payment.");
            }

            String reference = "PAY-" + UUID.randomUUID().toString()
                    .substring(0, 8).toUpperCase();
            var payment = new Payment(
                    reference,
                    request.bookingId(),
                    booking.bookingReference(),
                    customerId,
                    booking.payableAmount(),
                    booking.currencyCode(),
                    request.paymentMethod(),
                    "DEV_SIMULATED",
                    request.idempotencyKey());

            try {
                creationPersistence.save(payment);
            } catch (DataIntegrityViolationException exception) {
                var duplicate = payments.findByCustomerIdAndIdempotencyKey(
                        customerId, request.idempotencyKey());
                if (duplicate.isPresent()) {
                    return response(duplicate.get());
                }
                throw new PaymentExceptions.Conflict("Duplicate payment request.");
            }
            UUID persistedId = payment.getId();
            if (persistedId == null) {
                throw new PaymentExceptions.IntegrationFailure(
                        "Persisted payment ID was not assigned.");
            }
            payment = payments.findById(persistedId)
                    .orElseThrow(() -> new PaymentExceptions.IntegrationFailure(
                            "Persisted payment could not be reloaded."));

            try {
                var result = provider.create(
                        reference,
                        booking.payableAmount(),
                        booking.currencyCode(),
                        request.paymentMethod());
                payment.setProviderPaymentId(result.providerPaymentId());
                payment.setStatus(PaymentStatus.PROCESSING);
                transactions.save(new PaymentTransaction(
                        payment.getId(),
                        "DEV_SIMULATED",
                        result.transactionReference(),
                        "CREATE",
                        result.status(),
                        booking.payableAmount(),
                        booking.currencyCode()));
            } catch (Exception exception) {
                payment.setStatus(PaymentStatus.PROCESSING);
                transactions.save(new PaymentTransaction(
                        payment.getId(),
                        "DEV_SIMULATED",
                        "DEV-TIMEOUT-" + UUID.randomUUID(),
                        "CREATE",
                        "TIMEOUT",
                        booking.payableAmount(),
                        booking.currencyCode()));
            }
            return response(payment);
        } finally {
            lockHandle.close();
        }
    }

    @Override
    @Transactional(readOnly = true)
    public PaymentResponse get(UUID id, UUID caller, boolean admin) {
        var payment = payments.findById(id)
                .orElseThrow(() -> new PaymentExceptions.NotFound("Payment not found."));
        authorize(payment, caller, admin);
        return response(payment);
    }

    @Override
    @Transactional(readOnly = true)
    public PaymentResponse getByReference(String reference, UUID caller, boolean admin) {
        var payment = payments.findByPaymentReference(reference)
                .orElseThrow(() -> new PaymentExceptions.NotFound("Payment not found."));
        authorize(payment, caller, admin);
        return response(payment);
    }

    @Override
    @Transactional(readOnly = true)
    public Page<PaymentResponse> my(UUID customerId, Pageable pageable) {
        return payments.findByCustomerId(customerId, pageable).map(this::response);
    }

    @Override
    @Transactional(readOnly = true)
    public Page<PaymentResponse> booking(UUID bookingId,
                                         UUID caller,
                                         boolean admin,
                                         Pageable pageable) {
        if (!admin) {
            BookingInfo booking;
            try {
                booking = bookingClient.get(bookingId);
            } catch (Exception exception) {
                throw new PaymentExceptions.IntegrationFailure(
                        "Booking service unavailable.");
            }
            if (booking == null || !booking.customerId().equals(caller)) {
                throw new PaymentExceptions.Forbidden("Booking ownership mismatch.");
            }
        }
        return payments.findByBookingId(bookingId, pageable).map(this::response);
    }

    @Override
    @Transactional
    public PaymentResponse verify(UUID id,
                                  VerifyPaymentRequest request,
                                  UUID caller,
                                  boolean admin) {
        var payment = payments.findByIdForUpdate(id)
                .orElseThrow(() -> new PaymentExceptions.NotFound("Payment not found."));
        authorize(payment, caller, admin);
        if (payment.getPaymentStatus() == PaymentStatus.SUCCEEDED) {
            return response(payment);
        }
        if (payment.getPaymentStatus() != PaymentStatus.PROCESSING
                && payment.getPaymentStatus() != PaymentStatus.INITIATED) {
            throw new PaymentExceptions.Conflict("Payment cannot be verified.");
        }

        String providerId = request == null || request.providerPaymentId() == null
                ? payment.getProviderPaymentId()
                : request.providerPaymentId();
        try {
            ProviderResult result;
            if (providerId == null) {
                result = provider.status(payment.getPaymentReference());
                payment.setProviderPaymentId(result.providerPaymentId());
            } else {
                result = provider.verify(providerId);
                payment.setProviderPaymentId(result.providerPaymentId());
            }
            transactions.save(new PaymentTransaction(
                    payment.getId(),
                    "DEV_SIMULATED",
                    result.transactionReference(),
                    "VERIFY",
                    result.status(),
                    payment.getAmount(),
                    payment.getCurrency()));
            if ("SUCCEEDED".equals(result.status())) {
                payment.setStatus(PaymentStatus.SUCCEEDED);
                ensureInvoice(payment);
            } else if ("FAILED".equals(result.status())) {
                payment.setStatus(PaymentStatus.FAILED);
            } else {
                payment.setStatus(PaymentStatus.PROCESSING);
            }
        } catch (Exception exception) {
            payment.setStatus(PaymentStatus.PROCESSING);
            throw new PaymentExceptions.IntegrationFailure(
                    "Provider timeout; retry verification.");
        }
        return response(payment);
    }

    @Override
    @Transactional
    public PaymentResponse cancel(UUID id, UUID caller, boolean admin) {
        var payment = payments.findByIdForUpdate(id)
                .orElseThrow(() -> new PaymentExceptions.NotFound("Payment not found."));
        authorize(payment, caller, admin);
        if (payment.getPaymentStatus() != PaymentStatus.INITIATED
                && payment.getPaymentStatus() != PaymentStatus.PROCESSING) {
            throw new PaymentExceptions.Conflict("Payment cannot be cancelled.");
        }
        if (payment.getPaymentStatus() == PaymentStatus.INITIATED
                && payment.getProviderPaymentId() == null) {
            transactions.save(new PaymentTransaction(
                    payment.getId(),
                    "DEV_SIMULATED",
                    "DEV-CANCEL-LOCAL-" + UUID.randomUUID(),
                    "CANCEL",
                    "SUCCEEDED",
                    payment.getAmount(),
                    payment.getCurrency()));
            payment.setStatus(PaymentStatus.CANCELLED);
            return response(payment);
        }
        try {
            var result = provider.cancel(payment.getProviderPaymentId());
            if (!"SUCCEEDED".equals(result.status())) {
                throw new PaymentExceptions.IntegrationFailure(
                        "Provider cancellation failed.");
            }
            transactions.save(new PaymentTransaction(
                    payment.getId(),
                    "DEV_SIMULATED",
                    result.transactionReference(),
                    "CANCEL",
                    result.status(),
                    payment.getAmount(),
                    payment.getCurrency()));
            payment.setStatus(PaymentStatus.CANCELLED);
        } catch (PaymentExceptions.IntegrationFailure exception) {
            throw exception;
        } catch (Exception exception) {
            throw new PaymentExceptions.IntegrationFailure(
                    "Provider cancellation unavailable.");
        }
        return response(payment);
    }

    @Override
    @Transactional
    public RefundResponse refund(UUID id,
                                 RefundRequest request,
                                 UUID caller,
                                 boolean admin) {
        var payment = payments.findByIdForUpdate(id)
                .orElseThrow(() -> new PaymentExceptions.NotFound("Payment not found."));
        authorize(payment, caller, admin);
        if (request.idempotencyKey() != null) {
            var duplicate = refunds.findByPaymentIdAndIdempotencyKey(
                    id, request.idempotencyKey());
            if (duplicate.isPresent()) {
                return refundResponse(duplicate.get());
            }
        }
        Refund refund;
        if (payment.getPaymentStatus() == PaymentStatus.REFUND_PENDING) {
            refund = refunds.findByPaymentIdOrderByCreatedAtDesc(id).stream()
                    .filter(item -> item.getRefundStatus() == RefundStatus.FAILED
                            && item.getRefundAmount().compareTo(request.amount()) == 0
                            && item.getRefundReason().equals(request.reason()))
                    .findFirst()
                    .orElseThrow(() -> new PaymentExceptions.Conflict(
                            "No failed refund can be retried."));
            refund.setStatus(RefundStatus.PROCESSING);
        } else {
            if (payment.getPaymentStatus() != PaymentStatus.SUCCEEDED
                    && payment.getPaymentStatus() != PaymentStatus.PARTIALLY_REFUNDED) {
                throw new PaymentExceptions.Conflict("Payment is not refundable.");
            }
            refund = new Refund(
                    "REF-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase(),
                    id,
                    request.amount(),
                    request.reason(),
                    request.idempotencyKey());
            refunds.save(refund);
            payment.setStatus(PaymentStatus.REFUND_PENDING);
        }

        BigDecimal refunded = refunds.findByPaymentIdOrderByCreatedAtDesc(id).stream()
                .filter(item -> item.getRefundStatus() == RefundStatus.SUCCEEDED)
                .map(Refund::getRefundAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        if (request.amount().compareTo(payment.getAmount().subtract(refunded)) > 0) {
            throw new PaymentExceptions.BadRequest(
                    "Refund exceeds refundable balance.");
        }

        try {
            var result = provider.refund(
                    payment.getProviderPaymentId(),
                    refund.getRefundReference(),
                    request.amount(),
                    payment.getCurrency());
            refund.setProviderRefundReference(result.providerPaymentId());
            refund.setStatus(RefundStatus.SUCCEEDED);
            transactions.save(new PaymentTransaction(
                    id,
                    "DEV_SIMULATED",
                    result.transactionReference(),
                    "REFUND",
                    "SUCCEEDED",
                    request.amount(),
                    payment.getCurrency()));
            BigDecimal total = refunded.add(request.amount());
            payment.setStatus(total.compareTo(payment.getAmount()) == 0
                    ? PaymentStatus.REFUNDED
                    : PaymentStatus.PARTIALLY_REFUNDED);
        } catch (Exception exception) {
            refund.setStatus(RefundStatus.FAILED);
            payment.setStatus(PaymentStatus.REFUND_PENDING);
        }
        return refundResponse(refund);
    }

    @Override
    @Transactional(readOnly = true)
    public List<RefundResponse> refunds(UUID id, UUID caller, boolean admin) {
        var payment = payments.findById(id)
                .orElseThrow(() -> new PaymentExceptions.NotFound("Payment not found."));
        authorize(payment, caller, admin);
        return refunds.findByPaymentIdOrderByCreatedAtDesc(id).stream()
                .map(this::refundResponse).toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<TransactionResponse> transactions(UUID id,
                                                   UUID caller,
                                                   boolean admin) {
        var payment = payments.findById(id)
                .orElseThrow(() -> new PaymentExceptions.NotFound("Payment not found."));
        authorize(payment, caller, admin);
        return transactions.findByPaymentIdOrderByCreatedAtDesc(id).stream()
                .map(item -> new TransactionResponse(
                        item.getId(),
                        item.getProvider(),
                        item.getProviderReference(),
                        item.getTransactionType(),
                        item.getTransactionStatus(),
                        item.getAmount(),
                        item.getCurrency(),
                        item.getCreatedAt()))
                .toList();
    }

    @Override
    @Transactional
    public PaymentResponse webhook(WebhookRequest request) {
        if (!provider.verifyWebhook(request.paymentReference(), request.signature())) {
            throw new PaymentExceptions.Forbidden("Invalid webhook signature.");
        }
        var payment = payments.findByPaymentReference(request.paymentReference())
                .orElseThrow(() -> new PaymentExceptions.NotFound("Payment not found."));
        if (!webhookRecorder.record(payment, request.eventId(), request.event())) {
            return response(payment);
        }
        if ("SUCCEEDED".equals(request.event())
                && payment.getPaymentStatus() != PaymentStatus.SUCCEEDED) {
            payment.setStatus(PaymentStatus.SUCCEEDED);
            ensureInvoice(payment);
        }
        return response(payment);
    }

    @Override
    @Transactional(readOnly = true)
    public InvoiceResponse invoice(UUID id, UUID caller, boolean admin) {
        var invoice = invoicesRepository.findById(id)
                .orElseThrow(() -> new PaymentExceptions.NotFound("Invoice not found."));
        var payment = payments.findById(invoice.getPaymentId()).orElseThrow();
        authorize(payment, caller, admin);
        return invoiceResponse(invoice);
    }

    @Override
    @Transactional(readOnly = true)
    public InvoiceResponse invoiceByBooking(UUID bookingId,
                                            UUID caller,
                                            boolean admin) {
        var invoice = invoicesRepository.findByBookingId(bookingId)
                .orElseThrow(() -> new PaymentExceptions.NotFound("Invoice not found."));
        var payment = payments.findById(invoice.getPaymentId()).orElseThrow();
        authorize(payment, caller, admin);
        return invoiceResponse(invoice);
    }

    @Override
    @Transactional(readOnly = true)
    public byte[] invoicePdf(UUID id, UUID caller, boolean admin) {
        var invoice = invoicesRepository.findById(id)
                .orElseThrow(() -> new PaymentExceptions.NotFound("Invoice not found."));
        var payment = payments.findById(invoice.getPaymentId()).orElseThrow();
        authorize(payment, caller, admin);
        try (var document = new PDDocument()) {
            var page = new PDPage(PDRectangle.A4);
            document.addPage(page);
            try (var stream = new PDPageContentStream(document, page)) {
                stream.beginText();
                stream.setFont(PDType1Font.HELVETICA_BOLD, 16);
                stream.newLineAtOffset(50, 780);
                stream.showText("Vehicle Rental Invoice");
                stream.setFont(PDType1Font.HELVETICA, 11);
                stream.newLineAtOffset(0, -30);
                stream.showText("Invoice: " + invoice.getInvoiceNumber());
                stream.newLineAtOffset(0, -18);
                stream.showText("Booking: " + invoice.getBookingId());
                stream.newLineAtOffset(0, -18);
                stream.showText("Customer: " + invoice.getCustomerId());
                stream.newLineAtOffset(0, -18);
                stream.showText("Subtotal: " + invoice.getSubtotal()
                        + " " + invoice.getCurrency());
                stream.newLineAtOffset(0, -18);
                stream.showText("Tax: " + invoice.getTaxAmount()
                        + " " + invoice.getCurrency());
                stream.newLineAtOffset(0, -18);
                stream.showText("Total: " + invoice.getTotalAmount()
                        + " " + invoice.getCurrency());
                stream.newLineAtOffset(0, -18);
                stream.showText("Date: " + invoice.getInvoiceDate());
                stream.endText();
            }
            var output = new ByteArrayOutputStream();
            document.save(output);
            return output.toByteArray();
        } catch (Exception exception) {
            throw new IllegalStateException("Unable to generate invoice PDF", exception);
        }
    }

    private void ensureInvoice(Payment payment) {
        try {
            invoiceCreation.create(payment);
        } catch (DataIntegrityViolationException ignored) {
            // Another transaction already created the unique invoice.
        }
    }

    private void authorize(Payment payment, UUID caller, boolean admin) {
        if (!admin && !payment.getCustomerId().equals(caller)) {
            throw new PaymentExceptions.Forbidden("Payment access denied.");
        }
    }

    private PaymentResponse response(Payment payment) {
        return new PaymentResponse(
                payment.getId(),
                payment.getPaymentReference(),
                payment.getBookingId(),
                payment.getBookingReference(),
                payment.getCustomerId(),
                payment.getAmount(),
                payment.getCurrency(),
                payment.getPaymentMethod(),
                payment.getPaymentStatus(),
                payment.getProvider(),
                payment.getProviderPaymentId(),
                payment.getCreatedAt(),
                payment.getUpdatedAt(),
                payment.getCompletedAt());
    }

    private RefundResponse refundResponse(Refund refund) {
        return new RefundResponse(
                refund.getId(),
                refund.getRefundReference(),
                refund.getPaymentId(),
                refund.getRefundAmount(),
                refund.getRefundReason(),
                refund.getRefundStatus(),
                refund.getProviderRefundReference(),
                refund.getCreatedAt(),
                refund.getCompletedAt());
    }

    private InvoiceResponse invoiceResponse(Invoice invoice) {
        return new InvoiceResponse(
                invoice.getId(),
                invoice.getInvoiceNumber(),
                invoice.getPaymentId(),
                invoice.getBookingId(),
                invoice.getCustomerId(),
                invoice.getSubtotal(),
                invoice.getTaxAmount(),
                invoice.getTotalAmount(),
                invoice.getCurrency(),
                invoice.getInvoiceDate(),
                invoice.getInvoiceStatus());
    }
}
