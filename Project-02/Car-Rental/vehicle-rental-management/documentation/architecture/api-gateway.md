# API Gateway

## Responsibilities

The API Gateway is the public HTTP entry point for the Vehicle Rental Management System. It:

- registers with Eureka,
- fetches the Eureka service registry,
- routes approved API prefixes to discovered microservices,
- applies the frontend CORS policy,
- exposes health and info endpoints,
- converts upstream routing failures into consistent JSON responses.

The gateway does not implement authentication, JWT validation, business APIs, Kafka integration, or database access.

## Technology

- Java 21
- Spring Boot 3.5.16
- Spring Cloud 2025.0.3
- Spring Cloud Gateway WebFlux
- Eureka Discovery Client
- Spring Boot Actuator

The reactive Gateway starter is used. Spring MVC is not a gateway dependency.

## Routing architecture

Routes are explicitly configured in `application.yml`:

| Public prefix | Eureka application |
|---|---|
| `/api/auth/**` | `AUTH-SERVICE` |
| `/api/users/**` | `USER-SERVICE` |
| `/api/vehicles/**` | `VEHICLE-SERVICE` |
| `/api/bookings/**` | `BOOKING-SERVICE` |
| `/api/payments/**` | `PAYMENT-SERVICE` |
| `/api/notifications/**` | `NOTIFICATION-SERVICE` |

Each route uses an `lb://` URI, so requests are load-balanced through Eureka rather than a hardcoded host or port. Routes preserve the original request path.

Discovery-based unrestricted public routing is not enabled. Only the prefixes above are externally published.

## Eureka integration

The gateway runs with:

- `register-with-eureka: true`
- `fetch-registry: true`
- A five-second registry refresh interval
- The Eureka default zone `http://localhost:8761/eureka/`

The environment variable `EUREKA_DEFAULT_ZONE` overrides the default zone. Instance metadata identifies the management port and local zone.

## CORS policy

The gateway accepts browser requests only from `http://localhost:5173`.

Allowed methods:

- GET
- POST
- PUT
- PATCH
- DELETE
- OPTIONS

Credentials are allowed. The policy exposes `X-Request-ID` and accepts the application request headers defined in `GatewayCorsWebFilter`.

## Error handling

The reactive error handler returns JSON without stack traces or internal details:

```json
{
  "timestamp": "ISO-8601 timestamp",
  "status": 503,
  "error": "Service Unavailable",
  "code": "SERVICE_UNAVAILABLE",
  "message": "The requested upstream service is unavailable.",
  "path": "/api/auth/example"
}
```

Mapped conditions include:

| Condition | HTTP status | Code |
|---|---:|---|
| Unconfigured route | 404 | `ROUTE_NOT_FOUND` |
| Upstream connection failure or no instance | 503 | `SERVICE_UNAVAILABLE` |
| Upstream response timeout | 504 | `GATEWAY_TIMEOUT` |
| Other upstream/proxy failures | 502 | `BAD_GATEWAY` |

## Local startup

Start Eureka first:

```powershell
cd backend
$env:JAVA_HOME="C:\Program Files\Eclipse Adoptium\jdk-21.0.13.10002-hotspot"
$env:Path="$env:JAVA_HOME\bin;C:\Tools\apache-maven-3.9.12\bin;$env:Path"
mvn -pl discovery-server spring-boot:run
```

In another terminal, start the gateway:

```powershell
cd backend
$env:JAVA_HOME="C:\Program Files\Eclipse Adoptium\jdk-21.0.13.10002-hotspot"
$env:Path="$env:JAVA_HOME\bin;C:\Tools\apache-maven-3.9.12\bin;$env:Path"
mvn -pl api-gateway spring-boot:run
```

Useful URLs:

- Gateway health: `http://localhost:8080/actuator/health`
- Gateway info: `http://localhost:8080/actuator/info`
- Eureka dashboard: `http://localhost:8761/`

## API testing

Before downstream services exist, configured route calls will return a controlled `503 SERVICE_UNAVAILABLE` response.

```powershell
curl.exe -i http://localhost:8080/api/vehicles
curl.exe -i http://localhost:8080/api/not-configured/resource
curl.exe -i http://localhost:8080/actuator/health
```

Verify CORS with an approved preflight:

```powershell
curl.exe -i -X OPTIONS http://localhost:8080/api/vehicles `
  -H "Origin: http://localhost:5173" `
  -H "Access-Control-Request-Method: PATCH"
```

An origin outside `http://localhost:5173` must not receive CORS allow headers.

## Build and tests

```powershell
cd backend
mvn clean install
```

Tests verify application startup, Eureka configuration, explicit discovery routes, CORS behavior, health, invalid-route JSON, connection failures, and gateway timeouts.
