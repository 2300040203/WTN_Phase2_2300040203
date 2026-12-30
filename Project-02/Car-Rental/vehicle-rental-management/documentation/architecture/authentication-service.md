# Authentication Service

## Responsibilities

The authentication service owns identity and credential state for the Vehicle Rental Management System. It provides public registration/login operations, signed JWT access tokens, hashed refresh tokens, logout/revocation, and role-based authorization.

The service does not implement rental, vehicle, payment, notification, or customer-profile business logic.

## Module

- Package: `com.huvvan.vehiclerental.auth`
- Application name: `AUTH-SERVICE`
- Port: `8081`
- Eureka default zone: `http://localhost:8761/eureka/`

## Database

The isolated MySQL database is `auth_db`.

Entities:

| Entity | Purpose |
|---|---|
| `auth_users` | Username, normalized email, BCrypt password hash, enabled/locked state, timestamps |
| `roles` | `CUSTOMER`, `ADMIN`, `FLEET_MANAGER`, and `STAFF` |
| `auth_user_roles` | Many-to-many user-role relationship |
| `refresh_tokens` | SHA-256 refresh-token digest, expiration, revocation state, owner |

Passwords and refresh-token values are never stored as plaintext. Refresh-token database rows contain only a SHA-256 digest.

Flyway migration: `src/main/resources/db/migration/V1__create_auth_schema.sql`.

## Public endpoints

| Method | Path | Purpose |
|---|---|---|
| `POST` | `/api/auth/register` | Register a CUSTOMER account |
| `POST` | `/api/auth/login` | Authenticate and issue token pair |
| `POST` | `/api/auth/refresh` | Rotate a valid refresh token |
| `POST` | `/api/auth/logout` | Revoke a refresh token |

Protected endpoints:

| Method | Path | Authorization |
|---|---|---|
| `GET` | `/api/auth/me` | Any authenticated role |
| `GET` | `/api/auth/admin/test` | `ADMIN` |

Gateway route: `/api/auth/** -> lb://AUTH-SERVICE`.

## Registration

Public registration:

1. Validates username, email, and password strength.
2. Rejects duplicate usernames and email addresses case-insensitively.
3. Encodes the password with BCrypt.
4. Assigns only the `CUSTOMER` role.
5. Returns a DTO without password or password-hash fields.

Privileged roles cannot be assigned through public registration.

## Login

Login accepts a username or email and password. Spring Security uses `AuthUserDetailsService` and BCrypt verification. Disabled or locked accounts are rejected.

Successful login returns:

- JWT access token
- Access-token expiry duration
- Cryptographically secure random refresh token
- Refresh-token expiry timestamp
- User and assigned role information

## JWT lifecycle

- JJWT signs access tokens using an HMAC-SHA signing key.
- Tokens contain subject, issuer, user ID, roles, issued-at, and expiration claims.
- `JwtAuthenticationFilter` reads the `Authorization: Bearer` header.
- The custom authentication entry point rejects unauthenticated requests with JSON.
- Invalid signatures, malformed tokens, and expired tokens are rejected.
- The signing key must contain at least 256 bits.

No JWT or password is logged.

## Refresh-token lifecycle

Refresh tokens are 48-byte cryptographically random URL-safe values. Only their SHA-256 digest is stored.

During refresh:

1. Find the token by digest.
2. Reject missing, revoked, or expired tokens.
3. Revoke the presented token.
4. Issue a new refresh token.

Reusing a revoked token is rejected. Logout revokes the presented token.

## Environment variables

| Variable | Required | Purpose |
|---|---:|---|
| `JWT_SIGNING_KEY` | Yes | Base64 or UTF-8 signing key with at least 256 bits |
| `JWT_ACCESS_TOKEN_EXPIRY_SECONDS` | No | Access-token lifetime, default 900 |
| `REFRESH_TOKEN_EXPIRY_SECONDS` | No | Refresh lifetime, default 2592000 |
| `AUTH_DB_URL` | No | MySQL JDBC URL |
| `AUTH_DB_USERNAME` | Yes for local MySQL | Database user |
| `AUTH_DB_PASSWORD` | Yes for local MySQL | Database password |
| `EUREKA_DEFAULT_ZONE` | No | Eureka URL, default localhost |

Generate a local signing key with PowerShell:

```powershell
$bytes = New-Object byte[] 32
[Security.Cryptography.RandomNumberGenerator]::Fill($bytes)
$env:JWT_SIGNING_KEY = [Convert]::ToBase64String($bytes)
```

Never commit the generated key or database credentials.

## Local startup

Start Eureka:

```powershell
cd backend
$env:JAVA_HOME="C:\Program Files\Eclipse Adoptium\jdk-21.0.13.10002-hotspot"
$env:Path="$env:JAVA_HOME\bin;C:\Tools\apache-maven-3.9.12\bin;$env:Path"
mvn -pl discovery-server spring-boot:run
```

Start auth-service after setting database and JWT variables:

```powershell
cd backend
$env:JAVA_HOME="C:\Program Files\Eclipse Adoptium\jdk-21.0.13.10002-hotspot"
$env:Path="$env:JAVA_HOME\bin;C:\Tools\apache-maven-3.9.12\bin;$env:Path"
mvn -pl auth-service spring-boot:run
```

Open:

- `http://localhost:8081/actuator/health`
- `http://localhost:8081/swagger-ui.html`
- `http://localhost:8761/`

## API testing

Registration:

```powershell
curl.exe -i -X POST http://localhost:8081/api/auth/register `
  -H "Content-Type: application/json" `
  -d '{\"username\":\"customer1\",\"email\":\"customer1@example.com\",\"password\":\"StrongPass1!\"}'
```

Login:

```powershell
curl.exe -i -X POST http://localhost:8081/api/auth/login `
  -H "Content-Type: application/json" `
  -d '{\"usernameOrEmail\":\"customer1\",\"password\":\"StrongPass1!\"}'
```

Unauthenticated protected endpoint:

```powershell
curl.exe -i http://localhost:8081/api/auth/me
```

## Build and tests

```powershell
cd backend
mvn clean install
```

Tests use H2 only and disable Eureka and Flyway. No production database credentials are used.
