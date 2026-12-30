# Development update

## Expanded starter release

### Added
- Student course enrollment and enrolled-course listing.
- Lesson publishing/listing and student completion tracking.
- Assignment creation, submission/updating, faculty review and grading.
- Attendance session creation, bulk attendance marking and student attendance history.
- Faculty ownership checks for course, lesson, assignment and attendance operations.
- Student enrollment checks when reading lessons and assignments.
- Argon2id password hashing for seeded demonstration accounts.
- Assignments frontend page connected to the API.
- Static automated project-structure tests and a local API smoke-test runbook.

### Corrected
- Replaced plaintext demo password marker with Argon2 hash verification.
- Fixed assignment-list access-control error handling.
- Added ESM package configuration for NodeNext/top-level await.
- Clarified frontend and backend environment file locations.

### Verification performed in this packaging environment
- Node static tests: 6 passed, 0 failed.
- Python AI-service syntax compilation: passed.
- JSON configuration parsing: passed.
- Docker Compose YAML parsing: passed.

### Not verified here
- Dependency installation and full TypeScript build (network access to npm registry unavailable).
- Prisma client generation/schema validation against Prisma CLI.
- PostgreSQL migrations and database seeding.
- Docker container startup.
- Live HTTP integration tests and browser end-to-end tests.


## Role-based dashboard milestone

### Added
- Authenticated `/api/v1/dashboard/summary` endpoint with separate Admin, Faculty and Student responses.
- Admin metrics for students, faculty, courses, assignments, departments and pending grading reviews.
- Faculty metrics scoped to the authenticated faculty member's courses, enrollments, assignments and pending reviews.
- Student metrics for enrolled courses, assignments, lesson completion and attendance rate, plus upcoming assignment deadlines.
- Dashboard login form, bearer-token session persistence, sign-out and refresh.
- Dashboard cards and course lists now render API/PostgreSQL results rather than hard-coded sample metrics.
- Assignments page automatically reuses the signed-in session token.

### Verification
- Node static tests: 7 passed, 0 failed.
- Python AI-service syntax compilation: passed.
- Root and app package JSON parsing: passed.
- Full Next.js/TypeScript build, Prisma validation and live API/database tests remain unverified because dependencies and a running PostgreSQL/Docker environment are not available in this workspace.


## Course learning workspace milestone

### Added
- Dynamic course detail page for lesson consumption and authoring.
- Faculty/admin lesson publishing with title, content and sequence validation through the existing API.
- Student lesson completion action and completed-state feedback.
- Student progress retrieval endpoint scoped to the authenticated student.
- Course visibility in the API is now role-aware: students see published courses, faculty see their own courses, and admins see all courses.
- Dashboard course cards open the corresponding course workspace.

### Verification
- Node static tests: 8 passed, 0 failed.
- Full Next.js/TypeScript build and live database/browser checks remain pending installation of dependencies and a running PostgreSQL service.


## Assignment submission and grading milestone

### Added
- Student-facing text submission form for each assigned course task.
- Student submission history and status, including marks and faculty feedback.
- Faculty/admin submission review lists with student identity and submitted answer.
- Grade entry with marks bounded by each assignment's maximum score and written feedback.
- Faculty assignment listings are now scoped to courses owned by the authenticated faculty member.
- Added authenticated `GET /api/v1/submissions/me` endpoint for the student's own submissions.
- Assignment page now loads the signed-in session automatically and no longer asks users to paste access tokens.

### Verification
- Node static tests: 9 passed, 0 failed.
- JSON and Python syntax checks: passed.
- Full Next.js build and live API/PostgreSQL/browser workflow remain unverified in this workspace.
