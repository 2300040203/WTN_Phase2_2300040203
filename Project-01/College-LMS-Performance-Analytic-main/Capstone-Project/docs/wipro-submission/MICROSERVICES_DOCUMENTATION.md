# Microservices Documentation

Student Service runs on 8081, Course Service on 8082, Marks Service on 8083, Eureka on 8761 and Gateway on 8080.

Eureka registers all Spring applications. Gateway uses discovery URIs. Course enrollment calls Student through OpenFeign with bearer-token propagation. Marks consumes Kafka registration events and persists notification records.
