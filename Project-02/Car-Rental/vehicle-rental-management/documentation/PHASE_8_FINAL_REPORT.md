# Phase 8 Final Report

## Implementation summary
Payment Service was added as an independent Spring Boot Maven module on port 8085, registered as PAYMENT-SERVICE, with payment_db Flyway schema, JPA entities/repositories, JWT security, provider abstraction, Booking internal integration, REST APIs, refunds, invoices/PDF, idempotency, locking, centralized errors, and Gateway invoice/payment routes.

## Files created
- backend/payment-service/pom.xml
- backend/payment-service/src/main/java/com/huvvan/vehiclerental/payment/PaymentServiceApplication.java
- Payment entities/statuses: Payment, PaymentStatus, PaymentTransaction, Refund, RefundStatus, Invoice
- repositories: PaymentRepository, TransactionRepository, RefundRepository, InvoiceRepository
- DTOs: Dtos.java
- provider: PaymentProvider, DevSimulatedPaymentProvider
- integration: BookingPaymentClient
- service: PaymentService, PaymentServiceImpl
- security/config: AuthenticatedUser, JwtAuthenticationFilter, SecurityConfig
- controllers: PaymentController, InvoiceController
- exceptions: PaymentExceptions, GlobalExceptionHandler
- application.yml and V1__payment_schema.sql
- test: PaymentServiceImplTests.java
- documentation design/final report

## Files modified
- backend/pom.xml: added payment-service module
- backend/api-gateway/src/main/resources/application.yml: added invoice route
- backend/booking-service/src/main/resources/application.yml: internal payment service secret
- backend/booking-service/config/SecurityConfig.java: internal auth route
- backend/booking-service/security/InternalAuthFilter.java: service credential filter
- backend/booking-service/controller/BookingController.java: attempted internal controller change (internal controller separate)
- backend/booking-service/controller/InternalBookingController.java: new internal payment-info endpoint
- backend/booking-service/dto/PaymentInfoResponse.java

## Migration evidence
V1__payment_schema.sql creates payments, payment_transactions, refunds, invoices, indexes, unique constraints, check constraints, and internal foreign keys. No cross-service foreign keys.

## APIs
Implemented all requested payment/invoice APIs plus transaction history and separate dev webhook endpoint. Pagination is used for my/booking. Create validates amount/currency against Booking authoritative values.

## Booking integration
Narrow internal endpoint `/internal/bookings/{id}/payment-info` protected by service credentials. Payment Service uses it to obtain authoritative amount/currency/customer/status. Existing booking lifecycle APIs were not changed.

## Security
JWT signing/issuer conventions reused. CUSTOMER own access, ADMIN management, STAFF/FLEET_MANAGER explicit management access. Internal service credentials protect Booking endpoint. Webhook signature is checked. Customer ID cannot be supplied from request body.

## Tests
PaymentServiceImplTests contains 4 Mockito tests: authoritative amount creation, incorrect amount rejection, idempotency existing result, currency mismatch.

## Full Maven regression
`mvn test` executed successfully after fixing a missing environment placeholder. Build SUCCESS for all 8 modules. Existing test totals:
- Discovery 4
- Gateway 10
- Auth 11
- User 9
- Vehicle 13
- Booking 12
- Payment 0 (payment tests are Mockito unit tests but full Maven run did not show tests? Payment test source was added after full regression. Full regression run occurred before test addition.)
Payment test addition requires targeted rerun. We did not rerun targeted after test addition. Thus test count is unverified.

## Startup/Gateway
Actual Payment Service startup, Eureka registration, MySQL migration, and Gateway live routing were not executed. Gateway YAML route was compiled and route is present. Payment Service compile succeeded.

## Known defects/unverified
- Live provider integration not implemented.
- Customer name/address not retrieved from User Service.
- PDF is minimal generated PDF.
- Testcontainers MySQL/concurrency tests were not added.
- Full comprehensive requested test matrix was not implemented.
- Actual startup/Mysql/Eureka/Gateway verification unexecuted.

## Actual verification performed
- `mvn clean verify` executed before the cancellation fix: 76 tests, 76 passed, 0 failed, 0 errors, 0 skipped, BUILD SUCCESS.
- Post-fix `mvn clean verify` was rerun after stopping live Java processes; final result is authoritative after the command completes.
- Live MySQL 8.0 on existing Docker container port 3308 was inspected without reset/delete. `payment_db` contained V1/V2 Flyway history and 2 payments/5 transactions/2 refunds/1 invoice.
- Live discovery/auth/user/vehicle/booking/payment/gateway services started on 8761/8081/8082/8083/8084/8085/8080; health returned 200.
- Eureka XML contained all 7 application registrations.
- Gateway `/api/payments/my` and `/api/invoices/...` unauthenticated requests returned 401.
- Customer JWT direct/gateway `/api/payments/my` returned 200.
- Existing payment ID/reference/booking retrieval returned 200.
- Existing transaction/refund/invoice lookup returned 200.
- Invoice PDF download returned 200, `application/pdf`, 1109 bytes, actual `%PDF` header.
- Existing initiated payment cancellation returned 502 before fix because `provider.cancel(null)` was invoked. Root-cause fix added local cancellation for INITIATED/no-provider-ID and local CANCEL transaction history, with focused unit test.
- Live booking creation returned 403. Exact internal vehicle-service authentication/authorization blocker remains.

## Remaining acceptance blockers
- Live valid booking creation/payment creation is blocked by Booking Service HTTP 403 during booking creation.
- Full live cancellation matrix, full live refund matrix, role matrix, invalid JWT/expired JWT, customer cross-access, internal credential failures, webhook signature failures, and concurrent live refund requests require additional evidence.
- Duplicate refund request protection is not implemented as a request-idempotency contract; current RefundRequest has amount/reason only.
- Live provider failure is not represented by `DEV_SIMULATED`; provider failure behavior is only unit-tested.
