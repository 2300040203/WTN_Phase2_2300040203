# Database Design

## Existing LMS database

- Engine: PostgreSQL 16
- Container port: 5434
- Database: `college_lms`
- Ownership: Prisma/Fastify LMS application
- Existing schema, migrations and seeded records are preserved.

## Spring platform database

The repository defines `apps/spring-platform/docker-compose.wipro.yml` and initializes:

- `studentdb`
- `course_db`
- `marks_db`

The dedicated MySQL service is isolated on host port 3308 and uses volume `wipro_studentdb_data`.

## Spring entities

- Student: department many-to-one, address one-to-one, courses many-to-many.
- Course: code, name, description, credits, department, active state and student enrollment IDs.
- Mark: student ID, course ID, assessment, score and maximum score.
