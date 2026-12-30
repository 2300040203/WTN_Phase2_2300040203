# Phase 8 Payment Service Design

## Architecture
Payment Service is an independent Spring Boot 3.5.16/JDK 21 service on port 8085, registered as `PAYMENT-SERVICE`. It uses MySQL `payment_db`, Flyway, JPA/Hibernate, Spring Security/JWT, Eureka, Gateway routing, REST/validation/OpenAPI, and a provider abstraction.

## Booking integration contract
Payment Service calls `GET /internal/bookings/{bookingId}/payment-info` on Booking Service with `X-Service-Id: payment-service` and `X-Service-Secret`. The response contains booking ID/reference, customer ID, authoritative payable amount, currency, and booking status. Payment Service verifies customer ownership and compares frontend amount/currency to authoritative values. Only PENDING/CONFIRMED bookings are eligible. No Booking database is accessed directly.

## Database
- `payments`: payment reference, booking/customer, amount/currency, method/status/provider/idempotency/audit timestamps.
- `payment_transactions`: provider attempts/results with unique provider transaction reference.
- `refunds`: full/partial refund records and provider refund reference.
- `invoices`: unique payment invoice, booking/customer, subtotal/tax/total/currency/date/status.

No cross-service foreign keys. Payment reference, customer+idempotency, provider transaction reference, refund reference, invoice number/payment are unique.

## Lifecycle
INITIATED -> PROCESSING -> SUCCEEDED/FAILED/CANCELLED. SUCCEEDED -> REFUND_PENDING -> PARTIALLY_REFUNDED/REFUNDED. Public APIs cannot set arbitrary status.

## Provider
`PaymentProvider` abstracts create, verify, status, refund, and webhook verification. `DEV_SIMULATED` is explicitly a development/test provider and does not represent real payment processing. Live provider integration requires credentials/configuration and is not implemented.

## Idempotency/reliability
Customer+idempotency key is unique. Repeated successful creation returns existing payment. Provider transaction references are unique. Webhook provider references are deduplicated. Pessimistic payment locking protects verify/refund. Refund balance is calculated from successful refunds. Provider timeout leaves payment PROCESSING for safe verification retry.

## Refund
Full/partial refund amount is validated against the remaining refundable balance. Concurrent refund calls lock the payment row. Provider failure leaves refund FAILED and payment REFUND_PENDING for retry/recovery.

## Invoice
Invoice is created only after SUCCEEDED verification/webhook. Unique invoice number and unique payment invoice constraint prevent duplicates. Tax is ZERO because no configured tax policy exists. PDF download is generated from invoice data. Customer details are represented by customer ID; User Service customer-detail integration is a known limitation.

## Security
Existing JWT signing key/issuer conventions are reused. CUSTOMER access is own-payment/invoice only. ADMIN has management access. STAFF and FLEET_MANAGER are explicitly granted management read/refund access. Internal Booking calls use service credentials. Webhooks are separate and provider signature checked. Customer ID is never accepted from request body.

## APIs
POST /api/payments; GET /api/payments/{id}; GET /api/payments/reference/{ref}; GET /api/payments/my; GET /api/payments/booking/{bookingId}; POST /api/payments/{id}/verify; POST /api/payments/{id}/cancel; POST /api/payments/{id}/refund; GET /api/payments/{id}/refunds; GET /api/payments/{id}/transactions; POST /api/payments/webhooks/dev; GET /api/invoices/{id}; GET /api/invoices/booking/{bookingId}; GET /api/invoices/{id}/download.

## Environment
PAYMENT_DB_URL/USERNAME/PASSWORD, JWT_SIGNING_KEY, EUREKA_DEFAULT_ZONE, BOOKING_SERVICE_URL, BOOKING_PAYMENT_SERVICE_SECRET_CURRENT, BOOKING_PAYMENT_SERVICE_SECRET, PAYMENT_PROVIDER, PAYMENT_WEBHOOK_SECRET.

## Setup
Create MySQL `payment_db`, set environment variables, run `mvn -pl payment-service spring-boot:run` from backend, and start Eureka/Gateway/Booking.

## Known limitations
- Live gateway is not integrated.
- Customer name/address integration with User Service is not implemented.
- PDF is a minimal generated PDF, not a styled production invoice.
- Live provider integration is intentionally not implemented; `DEV_SIMULATED` is development-only.
- The full requested live API/security/concurrency matrix is not proven by a single automated suite; evidence must be collected per endpoint and role.

## Actual Phase 8 verification evidence
- Full Maven `clean verify` executed with all 8 reactor modules. The initial run before the cancellation fix produced 76 tests: 76 passed, 0 failed, 0 errors, 0 skipped. The post-fix rerun is the authoritative final result.
- Live MySQL 8.0 was verified on the existing Docker container port 3308. `payment_db` existed with `flyway_schema_history`, `payments`, `payment_transactions`, `refunds`, and `invoices`.
- Flyway history contained V1 `payment schema` and V2 `successful booking constraint`, both successful. Payment startup validated 2 migrations and reported schema version 2/current.
- Existing payment records remained accessible: 2 payments, 5 transactions, 2 refunds, 1 invoice. Existing data was not reset or deleted.
- Live discovery, auth, user, vehicle, booking, payment, and gateway services started on ports 8761/8081/8082/8083/8084/8085/8080. Health endpoints returned HTTP 200.
- Eureka registration XML contained API-GATEWAY, AUTH-SERVICE, USER-SERVICE, VEHICLE-SERVICE, BOOKING-SERVICE, and PAYMENT-SERVICE.
- Gateway unauthenticated payment/invoice routes returned HTTP 401, proving routes reached authenticated Payment Service.
- Payment direct and gateway customer JWT requests returned HTTP 200 for `/api/payments/my`.
- Existing payment retrieval by ID/reference/booking returned HTTP 200. Transaction/refund/invoice lookup returned HTTP 200.
- Existing invoice PDF download returned HTTP 200, `Content-Type: application/pdf`, 1109 bytes, and the actual file header was `%PDF`.
- Existing payment data was not modified by the retrieval/PDF checks.
- The existing `PAY-1F385FB7` initiated payment cancellation through the live API returned HTTP 502 before the root-cause fix because provider cancellation was called with a null provider payment ID. The service was changed to locally cancel INITIATED payments with no provider ID and record a local CANCEL transaction. A focused unit test was added for this behavior.
- Live booking creation through Booking Service returned HTTP 403 during the verification run. The exact internal vehicle-service authentication/authorization blocker remains to be resolved before a new valid booking can be created for live payment creation.
