# Architecture Overview

## System boundaries

The Vehicle Rental Management System is a distributed application composed of independent Spring Boot services behind an API gateway. The React frontend communicates with the gateway rather than calling services directly.

## Planned components

1. **React/Vite frontend** - Browser application for customers and administrators.
2. **Spring Cloud Gateway** - Single external HTTP entry point, routing, CORS, and gateway policies.
3. **Netflix Eureka** - Service registration and discovery for internal service-to-service traffic.
4. **Authentication service** - Identity, credentials, JWT issuance, and authorization claims.
5. **Vehicle service** - Vehicle catalog, specifications, availability records, and inventory status.
6. **Rental service** - Rental lifecycle, reservation coordination, and rental history.
7. **Apache Kafka** - Asynchronous domain-event transport.
8. **MySQL 8** - Independent service-owned databases.

Additional bounded contexts may be introduced only when they have a clear ownership boundary.

## Clean architecture by microservice

Each service should follow:

```text
com.vehiclerental.<service>
├── api                 # Controllers and REST DTOs
├── application         # Use cases and application services
├── domain              # Domain models and business rules
├── infrastructure      # JPA, Kafka, clients, and external adapters
└── config              # Framework and integration configuration
```

Package names must use lowercase dot-separated names and match the service module name.

## Database ownership

- Each microservice owns its schema and database.
- Services must not read another service's database directly.
- Cross-service data is obtained through APIs or domain events.
- JPA entities are persistence concerns and must not be returned from REST controllers.
- Migrations are to be owned by each service.

## API conventions

- Use nouns and plural resource names.
- Use HTTP status codes consistently.
- Use DTO request and response models.
- Validate request DTOs at the API boundary.
- Correlate requests with trace identifiers.
- Return an established problem-details response for errors.
- Document public endpoints with OpenAPI.

## Event conventions

Domain events must use stable names and versioned schemas. Event topics should describe the producer's domain, for example `vehicle-events` or `rental-events`. Consumers must tolerate additive, backward-compatible schema evolution.

## Security architecture

- Spring Security protects every service.
- JWT claims contain a principal identifier and authorization roles; sensitive data is not placed in tokens.
- The gateway applies edge concerns such as routing and CORS.
- Services perform authorization checks appropriate to their protected operations.
- Secrets are supplied by environment variables or a secret manager.

## Observability

Production services should expose health, metrics, and structured logs. Distributed tracing and centralized log aggregation should be added before production rollout.

## Deployment model

The local environment uses Docker Compose for infrastructure. Each service will have an independently buildable Maven module and Docker image. Production service discovery and gateway configuration must remain environment-specific.
