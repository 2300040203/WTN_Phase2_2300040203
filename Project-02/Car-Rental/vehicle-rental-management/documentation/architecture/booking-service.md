# Booking Service

## Responsibilities

Booking Service owns:

- Booking records
- Rental date overlap
- Customer booking ownership
- Booking lifecycle
- Pricing snapshots
- Booking status history
- Transactional outbox operations
- Pickup/return operation coordination

Vehicle Service owns vehicle master data and operational status.

## Database

Database: `booking_db`

Flyway migration: `V1__create_booking_schema.sql`

Tables:

- `bookings`
- `booking_status_history`
- `vehicle_booking_locks`
- `booking_outbox`

No cross-microservice foreign keys are created.

## Date availability

Rental intervals are half-open:

```text
[startDate, endDate)
```

Overlap condition:

```text
existing.start_date < requested.end_date
AND existing.end_date > requested.start_date
```

Blocking statuses:

- PENDING
- CONFIRMED
- PICKED_UP

Non-blocking:

- CANCELLED
- REJECTED
- COMPLETED

Adjacent bookings are allowed.

## Concurrency

Booking creation:

1. Calls Vehicle booking-info before coordination lock.
2. Ensures a per-vehicle lock row exists using MySQL atomic upsert.
3. Locks the row with `SELECT FOR UPDATE`.
4. Validates overlap.
5. Inserts booking/history atomically.

The accepted stale-status race is documented: Vehicle status may change after booking-info; pickup revalidates Vehicle operational status.

## Pricing

Booking pricing is obtained from Vehicle Service:

- Daily rate
- Security deposit
- Currency
- Minimum/maximum duration

The booking stores a snapshot:

- dailyRate
- rentalDays
- baseRentalAmount
- securityDeposit
- totalAmount
- currencyCode

`rentalDays = ChronoUnit.DAYS.between(startDate, endDate)`.

The end date is exclusive.

## Lifecycle

Allowed transitions:

- PENDING -> CONFIRMED
- PENDING -> CANCELLED
- PENDING -> REJECTED
- CONFIRMED -> CANCELLED
- CONFIRMED -> PICKED_UP
- PICKED_UP -> COMPLETED

PENDING/CONFIRMED do not globally reserve the Vehicle. Future non-overlapping bookings remain allowed.

## Outbox worker

Pickup/return operations are durable outbox records.

The worker:

- Claims records atomically.
- Preserves per-booking sequence ordering.
- Uses bounded exponential retry.
- Stops at retry limit.
- Classifies permanent failures.
- Recovers expired claims after application restart.
- Calls Vehicle internal APIs.
- Executes Booking callback transaction only after Vehicle success.

The callback transaction:

1. Locks booking.
2. Validates expected status.
3. Updates booking status.
4. Inserts booking history.
5. Stores Vehicle result.
6. Marks outbox processed.

Network calls do not run inside a long Booking database transaction.

## Vehicle internal integration

Endpoints:

- GET `/internal/vehicles/{id}/booking-info`
- POST `/internal/vehicles/{id}/mark-rented`
- POST `/internal/vehicles/{id}/release-after-return`

Internal endpoints require:

```text
X-Service-Id
X-Service-Secret
```

The caller identity is `booking-service`.

## Credential rotation

Vehicle Service supports current and previous Booking credentials:

- `BOOKING_VEHICLE_SERVICE_SECRET_CURRENT`
- `BOOKING_VEHICLE_SERVICE_SECRET_PREVIOUS`

Rotation procedure:

1. Configure new current credential and old previous credential.
2. Deploy Vehicle Service.
3. Deploy Booking Service using new credential.
4. Verify communication.
5. Remove previous credential.
6. Roll back by restoring previous credential if needed.

Never commit secrets. Never log secret values.

## Operation idempotency

Pickup/return operation ID:

```text
SHA-256(bookingId + ":" + operationType)
```

Payload hash uses canonical JSON containing:

- bookingId
- bookingReference
- vehicleId
- operationType
- changedBy
- reason
- actualReturnAt for return

Same operation ID and hash reuses existing result.

Same operation ID and different hash returns HTTP 409.

## Return timestamp

Actual return timestamp is captured once on first valid return request.

It is:

- UTC Instant
- Stored in outbox payload
- Reused across retries
- Persisted on booking after callback success

## Environment variables

| Variable | Required | Purpose |
|---|---:|---|
| `BOOKING_DB_URL` | No | MySQL JDBC URL |
| `BOOKING_DB_USERNAME` | Yes for MySQL | Database user |
| `BOOKING_DB_PASSWORD` | Yes for MySQL | Database password |
| `JWT_SIGNING_KEY` | Yes | Same Auth signing key |
| `VEHICLE_SERVICE_URL` | No | Vehicle base URL |
| `BOOKING_VEHICLE_SERVICE_SECRET_CURRENT` | Yes | Current Booking caller secret |
| `BOOKING_VEHICLE_SERVICE_SECRET_PREVIOUS` | No | Old credential during overlap |
| `RENTAL_TIME_ZONE` | No | Default Asia/Kolkata |
| `EUREKA_DEFAULT_ZONE` | No | Eureka URL |

## Testing

```powershell
cd backend
mvn -pl booking-service test
mvn clean install
```

Testcontainers MySQL test:

- Uses MySQL 8 container.
- Disabled without Docker.
- Exact Docker blocker is reported by Testcontainers.

Current environment Docker CLI exists, but Docker daemon unavailable:

```text
open //./pipe/dockerDesktopLinuxEngine: The system cannot find the file specified.
```

Therefore MySQL/Testcontainers concurrency verification remains unverified.

## Live verification

Live H2 test-profile verification performed:

- Auth register/login
- User profile creation
- Vehicle creation
- Booking create/confirm/pickup/return
- Booking status PENDING -> CONFIRMED -> PICKED_UP -> COMPLETED
- Eureka registrations
- Gateway vehicle route
- Internal gateway isolation
- Current/old internal credentials
- Invalid credential rejection

Real MySQL live verification was not performed.
