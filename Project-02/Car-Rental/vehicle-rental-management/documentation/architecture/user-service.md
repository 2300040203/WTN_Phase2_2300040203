# User Service

## Responsibilities

The User Service owns customer profile and contact data. It does not own passwords, refresh tokens, login credentials, account enabled/locked status, or JWT generation.

The Auth Service owns authentication and JWT generation. User Service validates Auth Service JWTs and uses the JWT `userId` UUID claim exclusively as `auth_user_id`.

## Email ownership

`user_profiles.email` is an independent profile contact email. It is supplied during profile creation and can be updated through profile APIs. It does not change the Auth Service login email. Authentication login email remains owned by Auth Service.

## Database

Database: `user_db`

Flyway migration: `V1__create_user_profiles.sql`

`user_profiles` contains:

- UUID primary key
- unique UUID `auth_user_id`
- first and last name
- independent contact email
- phone number
- date of birth
- gender
- profile image URL
- address fields
- profile status (`ACTIVE` or `INACTIVE`)
- UTC created/updated timestamps

`auth_user_id` is a logical reference to Auth Service `User.id`. No cross-database foreign key is created.

## JWT integration

User Service validates JJWT HMAC signatures and expiration. It validates issuer `vehicle-rental-auth`.

The JWT subject is the Auth Service username and is never used for database identity mapping. The `userId` claim is parsed as UUID and used as `auth_user_id`.

Missing or malformed `userId` is rejected. Invalid signature, incorrect issuer, expired token and malformed roles are rejected or denied according to authorization.

Signing key decoding matches Auth Service:

1. Attempt Base64 decoding.
2. If Base64 decoding fails, use UTF-8 bytes.
3. Reject keys shorter than 256 bits.

The key is supplied through `JWT_SIGNING_KEY`.

## Authorization

- CUSTOMER can manage only their own profile.
- ADMIN can view, search, update status and manage all profiles.
- STAFF has no arbitrary profile access.
- FLEET_MANAGER has no administrative profile access.
- `STAFF` and `FLEET_MANAGER` may own their own profile only through own-profile endpoints, but they cannot access arbitrary profiles.

Administrative endpoints require `ADMIN`.

## API

| Method | Path | Authorization |
|---|---|---|
| POST | `/api/users/profile` | Authenticated |
| GET | `/api/users/me` | Authenticated |
| PUT | `/api/users/me` | Authenticated |
| PATCH | `/api/users/me` | Authenticated |
| DELETE | `/api/users/me` | Authenticated |
| GET | `/api/users/{id}` | ADMIN |
| GET | `/api/users` | ADMIN |
| PATCH | `/api/users/{id}/status` | ADMIN |

PUT replaces editable profile information. Required fields must be supplied and optional fields may be cleared.

PATCH retains absent fields. Explicit null clears optional fields. Required fields cannot be cleared.

Unknown JSON properties are rejected. Restricted fields such as `authUserId`, role/password/authentication status are outside the request DTO and therefore rejected as unknown.

## Deactivation

`DELETE /api/users/me` sets profile status to `INACTIVE`. It does not delete the Auth account and does not modify Auth account enabled/locked status.

Customers cannot reactivate their own profiles. ADMIN can reactivate through `PATCH /api/users/{id}/status`.

Profile deactivation does not prevent authentication because authentication is owned by Auth Service.

## Environment variables

| Variable | Required | Purpose |
|---|---:|---|
| `USER_DB_URL` | No | MySQL JDBC URL |
| `USER_DB_USERNAME` | Yes for MySQL | Database user |
| `USER_DB_PASSWORD` | Yes for MySQL | Database password |
| `JWT_SIGNING_KEY` | Yes | Same Auth Service signing key |
| `EUREKA_DEFAULT_ZONE` | No | Eureka URL |

## Local startup

Start Eureka, then:

```powershell
cd backend
mvn -pl user-service spring-boot:run
```

The service listens on port 8082.

## Tests

```powershell
cd backend
mvn -pl user-service test
mvn clean install
```

Tests use isolated H2 and test-only JWT configuration. No production credentials are used.
