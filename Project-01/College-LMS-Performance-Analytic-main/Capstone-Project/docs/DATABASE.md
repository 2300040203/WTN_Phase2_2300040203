# Database design

The Prisma schema defines users, roles, departments, student/faculty profiles, academic years, semesters, subjects, courses, enrollments, lessons, materials, assignments, submissions, exams, questions, attempts, attendance sessions/records, notifications and AI conversations/messages.

Key constraints:
- Unique user email and roll number/employee ID.
- Unique student-course enrollment.
- Unique attendance record per session and student.
- Foreign keys with deliberate delete behavior.
- UUID primary keys and timestamps.

See `prisma/schema.prisma` for the executable schema.
