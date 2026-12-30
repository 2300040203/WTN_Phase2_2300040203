# API Documentation

Fastify APIs use `/api/v1` and JWT bearer authentication.

Spring APIs use `/api/v1/students`, `/api/v1/departments`, `/api/v1/courses`, `/api/v1/marks`, `/api/v1/notifications` and `/api/v1/events`.

Examples:
- `POST /api/v1/auth/login`
- `GET /api/v1/dashboard/summary`
- `POST /api/v1/students`
- `PUT /api/v1/students/{id}`
- `DELETE /api/v1/students/{id}`
- `POST /api/v1/courses/{courseId}/enrollments/{studentId}`
- `POST /api/v1/marks`
- `PUT /api/v1/marks/{id}`
- `DELETE /api/v1/marks/{id}`

Unauthorized requests return 401; forbidden role requests return 403.
