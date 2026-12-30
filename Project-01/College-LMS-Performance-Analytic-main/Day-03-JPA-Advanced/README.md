# Day 03 - JPA Advanced

## Objective

Provide topic-mapped evidence from the existing College LMS Spring platform for advanced JPA entity relationships and persistence. No day/date evidence was found, so this folder does not claim completion on a particular Wipro day.

## Concepts covered

- JPA entities
- One-to-one, many-to-one, and many-to-many relationships
- Join tables and join columns
- Lazy fetching
- Cascades and orphan removal
- Lifecycle callbacks
- Flyway schema migrations

## Implementation details

The `src/` folder contains selected existing entity, repository, and migration source from `Capstone-Project/apps/spring-platform/student-service/`. It includes Student, Address, Department, Course, repositories, and Flyway migrations. The complete source remains in the capstone project.

## Technologies used

- Java
- Jakarta Persistence
- Hibernate
- Spring Data JPA
- Flyway
- MySQL/PostgreSQL

## How to execute

Use the original Spring platform setup in `../Capstone-Project/apps/spring-platform/README.md` and `../Capstone-Project/README.md`. The selected source is evidence only; the complete runnable platform remains in the capstone.

## Expected output

The entities map the student, department, address, and course relationships. Flyway migrations create and evolve the database schema. No particular day completion is claimed.
