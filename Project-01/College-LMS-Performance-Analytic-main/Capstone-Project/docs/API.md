# API reference

Base URL: `http://localhost:4000/api/v1`. Protected routes require `Authorization: Bearer <accessToken>`.

| Method | Path | Access | Purpose |
|---|---|---|---|
| GET | `/health` | Public | API health |
| POST | `/auth/login` | Public | Login; Argon2 password verification |
| GET | `/users/me` | Authenticated | Current user |
| GET/POST | `/departments` | Public/Admin | List/create departments |
| GET | `/students` | Admin | List students |
| GET | `/faculty` | Admin | List faculty |
| GET/POST | `/courses` | Public/Faculty/Admin | List/create courses |
| POST | `/courses/:courseId/enroll` | Student | Enroll current student |
| GET | `/courses/mine` | Student | Current student's courses |
| GET/POST | `/courses/:courseId/lessons` | Authenticated/Faculty | List/create lessons |
| POST | `/lessons/:lessonId/complete` | Enrolled student | Mark lesson complete |
| GET/POST | `/assignments` | Authenticated/Faculty | List/create assignments |
| POST | `/assignments/:assignmentId/submit` | Student | Submit or update answer |
| GET | `/assignments/:assignmentId/submissions` | Course faculty/Admin | Review submissions |
| PATCH | `/submissions/:submissionId/grade` | Course faculty/Admin | Grade submission |
| POST | `/attendance/sessions` | Faculty/Admin | Create attendance session |
| POST | `/attendance/sessions/:sessionId/records` | Course faculty/Admin | Upsert attendance records |
| GET | `/attendance/me` | Student | View own attendance |

## Request examples

Create assignment:
```json
{
  "courseId": "course-uuid",
  "title": "Normalization exercise",
  "description": "Normalize the given relation to 3NF.",
  "dueDate": "2027-01-15T18:00:00.000Z",
  "totalMarks": 20
}
```

Submit assignment:
```json
{"textAnswer":"My solution and explanation."}
```

Create attendance session:
```json
{"courseId":"course-uuid","sessionDate":"2026-12-01T04:30:00.000Z","topic":"SQL joins"}
```

Mark attendance:
```json
{"records":[{"studentId":"student-uuid","status":"PRESENT"}]}
```

The API validates payloads and applies role and ownership checks. This starter still needs rate limiting, refresh-token rotation, audit trails, formal privacy review and broader integration testing before any production deployment.
