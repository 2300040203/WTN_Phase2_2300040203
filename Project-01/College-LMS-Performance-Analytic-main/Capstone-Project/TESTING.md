
## Examination management checks
- Static checks verify exam authoring, timed attempts, MCQ auto-scoring, descriptive grading, and result retrieval routes.
- Before live use, run Prisma migration/generation and verify the unique `(examId, studentId)` attempt constraint against PostgreSQL.
- Browser-test a published MCQ + descriptive exam with student and faculty accounts; verify deadline enforcement and grading totals.

## Performance analytics checks
- Static checks verify the analytics endpoint is protected and course scope is role-aware.
- Verify admin sees institution-wide data, faculty sees only assigned courses, and students see only enrolled courses.
- Compare analytics against attendance records, completed lessons, graded assignment submissions and submitted exam attempts in PostgreSQL.
