# Development Roadmap

## Milestone 0 - Project initialization

Status: complete

- Create repository structure
- Define architecture and conventions
- Establish documentation and ignore rules
- Prepare local infrastructure composition

## Milestone 1 - Shared backend foundation

- Create the Maven parent module
- Add Java 21 toolchain configuration
- Establish common quality and dependency management settings
- Add environment-driven configuration conventions
- Add reusable API error and validation patterns

## Milestone 2 - Discovery and gateway

- Implement Spring Cloud Gateway
- Implement Netflix Eureka server
- Define routes and gateway security
- Add gateway health and OpenAPI aggregation

## Milestone 3 - Authentication

- Implement authentication service
- Integrate Spring Security and JWT
- Add password hashing and role/permission models
- Add authentication integration tests

## Milestone 4 - Vehicle inventory

- Implement vehicle bounded context
- Create service-owned MySQL schema
- Add REST DTOs and validation
- Publish vehicle-related domain events

## Milestone 5 - Rental lifecycle

- Implement rental bounded context
- Create reservation and lifecycle use cases
- Integrate inventory checks
- Publish rental domain events

## Milestone 6 - Frontend

- Initialize React/Vite application
- Add routing, authentication, and API client
- Build customer and administrator workflows
- Add component and integration tests

## Milestone 7 - Quality and operations

- Expand unit and integration test coverage
- Add OpenAPI documentation
- Add structured logging and distributed tracing
- Add Docker images and production-oriented Compose configuration
- Add CI pipeline

Approval to proceed is required before Milestone 1 and before business-service implementation begins.
