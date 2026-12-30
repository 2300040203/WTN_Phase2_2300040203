# Architecture and Flow Diagrams

## Authentication flow

```mermaid
sequenceDiagram
    participant U as User
    participant W as Next.js
    participant F as Fastify
    participant P as PostgreSQL
    U->>W: Submit credentials
    W->>F: POST login
    F->>P: Lookup user and Argon2 hash
    P-->>F: User and role
    F-->>W: Signed JWT
    W-->>U: Role dashboard
```

## Kafka event flow

```mermaid
sequenceDiagram
    participant S as Student Service
    participant R as Redpanda
    participant M as Marks Service
    S->>R: Publish student-events JSON
    R-->>M: Deliver event
    M->>M: Deserialize and validate
    M-->>M: Record latest event
```

## Circuit breaker flow

```mermaid
stateDiagram-v2
    [*] --> CLOSED
    CLOSED --> OPEN: Failure threshold reached
    OPEN --> HALF_OPEN: Wait duration elapsed
    HALF_OPEN --> CLOSED: Permitted calls succeed
    HALF_OPEN --> OPEN: Permitted calls fail
```
