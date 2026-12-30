# Database Design

PostgreSQL contains users, roles, students, faculty, departments, subjects, courses, enrollments, assignments, submissions, exams, attendance, progress and notifications through Prisma.

MySQL studentdb contains student, address, department and course entities. course_db and marks_db are separate service-owned schemas.

Relationship summary:
- Student -> Address: one-to-one
- Department -> Students: one-to-many
- Student <-> Course: many-to-many
- Course -> Enrollment/Lesson/Assignment/Exam: one-to-many
