# Monolithic and Microservices Architecture

## Monolithic LMS model

A monolithic LMS combines authentication, student, faculty, course, assignment, analytics and notification modules in one deployable process and database transaction boundary. The Fastify LMS API in `apps/api` represents this modular monolith: one process exposes role-aware academic workflows and uses one PostgreSQL Prisma schema.

## Microservices implementation

The Spring platform separates:

- Student Service: student and department records
- Course Service: course and enrollment records
- Marks Service: marks and Kafka student-registration notifications
- Eureka: service discovery
- API Gateway: route discovery and JWT enforcement

Each Spring service uses an independent MySQL database/schema and communicates through Eureka, OpenFeign and Kafka. This reduces shared deployment coupling while adding discovery, network, security and observability complexity.

## Module dependencies

- Course enrollment depends on the Student Service through OpenFeign.
- Marks consumes Student registration events through Kafka.
- The API Gateway routes to all three Spring services.
- Fastify LMS remains PostgreSQL-backed and is separate from the Spring MySQL platform.
