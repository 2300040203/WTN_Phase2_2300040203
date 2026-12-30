# Testing and verification guide

## Automated static checks

From the project root:
```powershell
node --test tests/*.test.mjs
```

These tests verify repository structure, expected Prisma models, API route registration, hashed seed passwords and frontend/AI files. They are not substitutes for runtime integration tests.

## Dependency and schema checks

```powershell
corepack enable
pnpm install
pnpm --filter @lms/api prisma:generate
pnpm --filter @lms/api exec prisma validate
pnpm --filter @lms/api build
pnpm --filter @lms/web build
```

## Database and API smoke tests

Start PostgreSQL and MinIO:
```powershell
docker compose up -d
```

Configure `apps/api/.env` from `.env.example`, then:
```powershell
pnpm db:generate
pnpm db:migrate
pnpm db:seed
pnpm dev:api
```

In another terminal:
```powershell
$login = Invoke-RestMethod -Method Post -Uri http://localhost:4000/api/v1/auth/login -ContentType "application/json" -Body '{"email":"student@college.test","password":"Student@12345"}'
$headers = @{ Authorization = "Bearer $($login.accessToken)" }
Invoke-RestMethod http://localhost:4000/api/v1/users/me -Headers $headers\nInvoke-RestMethod http://localhost:4000/api/v1/dashboard/summary -Headers $headers
Invoke-RestMethod http://localhost:4000/api/v1/courses/mine -Headers $headers
Invoke-RestMethod http://localhost:4000/api/v1/assignments -Headers $headers
Invoke-RestMethod http://localhost:4000/api/v1/attendance/me -Headers $headers
```

## Expected outcomes

- Health endpoint returns `{ "status": "ok" }`.
- Demo login returns an access token.
- `/users/me` returns the logged-in student identity.
- `/dashboard/summary` returns role-specific dashboard metrics and course/deadline data.\n- `/students/me/progress` returns completed lesson IDs for the signed-in student.
- `/submissions/me` returns only the authenticated student's assignment submissions, marks and feedback.
- `POST /assignments/:assignmentId/submit` creates or updates a student submission while the assignment is open.
- Faculty can inspect submissions for their own courses and grade them using `PATCH /submissions/:submissionId/grade`.\n- `/courses/:courseId/lessons` returns published lessons for enrolled students and accessible staff.\n- Faculty/admin can publish lessons with `POST /courses/:courseId/lessons`; enrolled students can mark lessons complete with `POST /lessons/:lessonId/complete`.\n- `/courses/mine` includes the seeded DBMS course.
- Assignment and attendance endpoints return JSON arrays (possibly empty until faculty creates records).

## Manual scenarios still required

1. Admin creates a department and course.
2. Faculty creates a lesson and assignment for their own course.
3. Student enrolled in the course views the lesson and submits an assignment.
4. Faculty reviews and grades the submission.
5. Faculty creates an attendance session and marks enrolled students.
6. Student sees their attendance record.
7. A student cannot access a non-enrolled course's lessons or assignments.
8. A faculty member cannot modify another faculty member's course.

## Known remaining limitations

- Refresh-token rotation, password reset and email verification are not implemented.
- File upload/download endpoints and signed MinIO URLs are not implemented yet; the schema stores object keys.
- Exam authoring, timed attempts and automated grading are represented in the schema but their complete APIs/UI remain future work.
- AI endpoint currently returns a deterministic educational fallback, not LLM-generated answers.
- No live PostgreSQL, Docker daemon or browser was available during this packaging run, so integration/E2E tests were not executed here.
