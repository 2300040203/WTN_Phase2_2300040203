# Project Conventions

## Engineering principles

- Follow clean architecture and separation of concerns.
- Keep microservices independently deployable.
- Enforce bounded-context and database ownership boundaries.
- Prefer explicit interfaces and dependency inversion.
- Design for testability and replaceable infrastructure adapters.
- Keep REST API, persistence, messaging, and domain models separate.

## Package naming

Use service-specific names:

```text
com.vehiclerental.<service>
com.vehiclerental.<service>.api
com.vehiclerental.<service>.application
com.vehiclerental.<service>.domain
com.vehiclerental.<service>.infrastructure
com.vehiclerental.<service>.config
```

Example: `com.vehiclerental.vehicle.domain`.

## Java conventions

- Java 21 is the target runtime.
- Use Maven for builds and module dependency management.
- Follow standard Java naming and formatting conventions.
- Constructor injection is preferred for required dependencies.
- Use immutable DTO records for simple response models where appropriate.
- Validate external request DTO fields with Jakarta Validation.
- Never expose JPA entities through controllers.
- Do not use raw types or suppress warnings without justification.

## REST conventions

- Use plural resource paths, such as `/api/v1/vehicles`.
- Use `/api/v1/...` for versioned public endpoints.
- Map operations to standard HTTP methods.
- Return `201` for resource creation and `204` for successful deletion with no body.
- Use `400`, `401`, `403`, `404`, `409`, `422`, and `5xx` consistently.
- Use RFC 9457 problem details for structured errors.
- Include pagination, sorting, and filtering in list endpoint contracts.

## Data conventions

- Use Flyway or Liquibase for schema migrations unless a later decision documents otherwise.
- Never access another service's database.
- Use UUID or ULID identifiers for externally visible resources unless a compatibility requirement dictates otherwise.
- Map JPA entities to DTOs in application or adapter boundaries.
- Avoid cascading operations across bounded contexts.

## Configuration and secrets

- Read configuration from environment variables or external configuration providers.
- Keep defaults suitable only for local development.
- Never commit credentials or private signing keys.
- Define required variables in `.env.example` without real secret values.
- Use secret rotation and least-privilege database accounts in production.

## Frontend conventions

- Use Vite and a component-based React structure.
- Keep API access behind reusable client modules.
- Separate page, feature, shared UI, and service concerns.
- Do not store plaintext secrets or long-lived credentials in the browser.
- Use secure token storage and handling policies approved by the security implementation.

## Testing conventions

- Use JUnit 5 and Mockito for Java unit tests.
- Use Spring test slices for focused integration tests.
- Test DTO validation and REST contracts.
- Test application use cases independently of frameworks.
- Mock only external boundaries in unit tests.
- Keep tests deterministic and isolated.

## Git conventions

- Use focused commits with imperative summaries.
- Rebase or merge according to the team workflow without rewriting shared history.
- Add tests and documentation with related implementation changes.
- Do not commit generated builds, IDE metadata, logs, environment files, or secrets.
