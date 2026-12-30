# 6. Database Design

PostgreSQL LMS models include users, roles, students, faculty, departments, subjects, courses, enrollments, lessons, progress, assignments, submissions, exams, attendance, notifications, and AI interactions.

MySQL studentdb contains student, department, address, course, and enrollment data with Flyway migrations. course_db and marks_db are owned by their respective services with JPA-managed schemas.

Existing SQL and migrations are in `apps/spring-platform/student-service/src/main/resources/db/migration` and `apps/api/prisma/migrations`.

