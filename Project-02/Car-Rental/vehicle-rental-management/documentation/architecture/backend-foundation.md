# Backend Foundation

## Maven architecture

The backend is an aggregated Maven build rooted at `backend/pom.xml`. It uses:

- Spring Boot `3.5.16` through `spring-boot-starter-parent`
- Spring Cloud `2025.0.3`, the compatible release train for Spring Boot 3.5.x
- Java 21 language and bytecode level
- UTF-8 source and reporting encodings
- Maven compiler, Surefire, and Failsafe plugin management

The parent POM imports `spring-cloud-dependencies` for reproducible Spring Cloud dependency versions. Service POMs inherit the Spring Boot dependency management and plugin configuration from the parent.

Only `discovery-server` is registered as an active Maven module in this milestone. The remaining module directories are reserved for later milestones and contain no implementation or Maven POM.

## Eureka architecture

The discovery server is a standalone Eureka server packaged as `com.huvvan.vehiclerental.discovery`. It listens on port `8761`, does not register with itself, and does not fetch a registry.

The `/actuator/health` endpoint exposes health information, and `/` serves the Eureka dashboard.

## Service registration workflow

In later milestones, a Spring Cloud Eureka client service will:

1. Use `spring.application.name` as its Eureka service identifier.
2. Register with `http://localhost:8761/eureka/` locally.
3. Resolve peers by application name through Eureka.
4. Use environment-specific `EUREKA_DEFAULT_ZONE` configuration outside local development.

This foundation does not enable a service to register with Eureka because no other service implementation exists.

## Port allocation

| Component | Port |
|---|---:|
| Eureka discovery server | 8761 |
| API gateway | 8080 |
| Authentication service | Reserved |
| User service | Reserved |
| Vehicle service | Reserved |
| Booking service | Reserved |
| Payment service | Reserved |
| Notification service | Reserved |

Port numbers for later services should be assigned in their individual application configuration and documented before implementation.

## Build

Run from the repository root:

```powershell
cd backend
$env:JAVA_HOME="C:\Program Files\Eclipse Adoptium\jdk-21.0.13.10002-hotspot"
$env:Path="$env:JAVA_HOME\bin;C:\Tools\apache-maven-3.9.12\bin;$env:Path"
mvn clean install
```

## Run discovery server

```powershell
cd backend
mvn -pl discovery-server spring-boot:run
```

The dashboard is available at `http://localhost:8761/`. The health endpoint is available at `http://localhost:8761/actuator/health`.

## Test

```powershell
cd backend
mvn test
```

Tests verify application context startup, standalone Eureka properties, dashboard availability, and actuator health status.
