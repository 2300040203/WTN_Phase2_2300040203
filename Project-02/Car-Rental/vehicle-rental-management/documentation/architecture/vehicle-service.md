# Vehicle Service

## Responsibilities

Vehicle Service owns vehicle inventory, specifications, pricing, status, images, maintenance records and fleet operational transitions. It does not generate JWTs, own authentication credentials, implement booking, payment or Kafka.

## Database

Database: `vehicle_db`.

Flyway migration: `V1__create_vehicle_schema.sql`.

Tables:

- `vehicles`: UUID primary key, registration number, VIN, specifications, pricing, status, location, currency, rental duration and timestamps.
- `vehicle_images`: vehicle relationship, URL, display order, primary flag and timestamp.
- `vehicle_maintenance`: vehicle relationship, maintenance type, dates, odometer, cost, provider and status.
- `vehicle_status_history`: vehicle relationship, previous/new status, reason, changed-by UUID, change source and timestamp.

No cross-microservice foreign keys are created.

Unique constraints:

- Registration number
- VIN when supplied
- `(vehicle_id, display_order)`

## Status ownership

Public vehicle status endpoint supports only fleet operational transitions:

- AVAILABLE -> MAINTENANCE
- AVAILABLE -> INACTIVE
- MAINTENANCE -> AVAILABLE
- MAINTENANCE -> INACTIVE
- INACTIVE -> AVAILABLE

ADMIN can perform all permitted operational transitions. FLEET_MANAGER can perform permitted transitions except INACTIVE -> AVAILABLE.

Booking-owned transitions are rejected:

- AVAILABLE -> RESERVED
- RESERVED -> AVAILABLE
- RESERVED -> RENTED
- RENTED -> AVAILABLE

Future Booking Service integration should use a clearly separated internal operation. No fake booking functionality is implemented.

## Status history

Initial registration creates:

- previous_status: NULL
- new_status: AVAILABLE
- reason: Vehicle registered
- changed_by: authenticated Auth user UUID
- change_source: USER

Every successful status transition creates history in the same transaction. `changed_by` is nullable for future system changes. `change_source` values are USER, BOOKING and SYSTEM.

Status request fields:

- `newStatus`
- `reason`

Reason is mandatory.

## Currency and rental duration

Each vehicle has:

- `currency_code`, default INR
- `minimum_rental_days`, default 1
- `maximum_rental_days`, nullable

Currency code must be three uppercase letters. Minimum duration must be at least 1. Maximum, if supplied, must be >= minimum.

Monetary values use BigDecimal. No currency conversion is implemented.

## Registration and odometer

Registration number:

- Required
- Maximum 30 characters
- Trimmed and normalized
- Letters, digits, spaces, hyphens and dots accepted

VIN:

- Optional
- Maximum 50 characters
- Trimmed and normalized
- Unique when supplied
- No strict 17-character validation

Manufacturing year cannot be future. Minimum year is configurable through validation code.

Odometer unit is kilometres. Current odometer is non-negative. Ordinary PUT cannot change it. Future odometer operations must not decrease it.

## Maintenance

Types:

- SCHEDULED_MAINTENANCE
- ROUTINE_SERVICING
- REPAIR
- INSPECTION
- EMERGENCY_MAINTENANCE

Statuses:

- SCHEDULED
- IN_PROGRESS
- COMPLETED
- CANCELLED

Allowed transitions:

- SCHEDULED -> IN_PROGRESS
- SCHEDULED -> CANCELLED
- IN_PROGRESS -> COMPLETED
- IN_PROGRESS -> CANCELLED

Creation always starts SCHEDULED.

When SCHEDULED -> IN_PROGRESS:

- Vehicle must currently be AVAILABLE.
- Vehicle changes to MAINTENANCE.
- Status history is created.
- Maintenance and status updates occur in one transaction.

When maintenance becomes COMPLETED:

- Maintenance status becomes COMPLETED.
- Vehicle remains MAINTENANCE.
- An ADMIN or FLEET_MANAGER separately transitions vehicle to AVAILABLE or INACTIVE.

Maintenance odometer:

- Non-negative
- Historical readings may be lower than current odometer
- Must not exceed current odometer

Maintenance cost cannot be negative.

## Images

Image URLs are registered, not uploaded.

Only one primary image exists per vehicle. Primary assignment:

- Locks the parent vehicle row pessimistically.
- Clears existing primary image.
- Sets selected image primary.
- Performs both operations in one transaction.

`(vehicle_id, display_order)` is unique.

## Search

`GET /api/vehicles/search` supports:

- category
- brand
- model
- city
- state
- fuelType
- transmission
- seatingCapacity
- minPrice
- maxPrice
- minManufacturingYear
- maxManufacturingYear
- vehicleStatus
- page
- size
- sort

Price ranges and year ranges are validated. Filtering and pagination occur in the database.

Allowed sort fields:

- brand
- model
- category
- city
- basePricePerDay
- manufacturingYear
- createdAt
- updatedAt
- vehicleStatus

Unsupported sort fields are rejected.

## JWT and authorization

Vehicle Service validates:

- HMAC signature
- Expiration
- Issuer `vehicle-rental-auth`
- UUID `userId` claim
- Roles claim format

The JWT subject username is never used as identity UUID. `userId` is used for audit history.

Malformed Bearer tokens are rejected even on public browsing endpoints.

Public without Bearer:

- GET /api/vehicles
- GET /api/vehicles/search
- GET /api/vehicles/{id}
- GET /api/vehicles/{id}/images

Authorization:

- CUSTOMER: browse inventory.
- STAFF: browse inventory.
- ADMIN: all operations.
- FLEET_MANAGER: register/update/images/maintenance and permitted operational status transitions.
- FLEET_MANAGER cannot reactivate INACTIVE -> AVAILABLE.

## Soft deactivation

DELETE `/api/vehicles/{id}`:

- ADMIN only
- Requires nonblank reason
- Sets status INACTIVE
- Creates status history
- Does not physically delete data
- Rejects RESERVED/RENTED vehicles

Future Booking Service validation should be added through a clean interface boundary.

## Environment variables

| Variable | Required | Purpose |
|---|---:|---|
| `VEHICLE_DB_URL` | No | MySQL JDBC URL |
| `VEHICLE_DB_USERNAME` | Yes for MySQL | Database user |
| `VEHICLE_DB_PASSWORD` | Yes for MySQL | Database password |
| `JWT_SIGNING_KEY` | Yes | Same Auth Service signing key |
| `EUREKA_DEFAULT_ZONE` | No | Eureka URL |

## Tests

```powershell
cd backend
mvn -pl vehicle-service test
mvn clean install
```

Tests use isolated H2 and test-only JWT configuration. No production credentials are used.
