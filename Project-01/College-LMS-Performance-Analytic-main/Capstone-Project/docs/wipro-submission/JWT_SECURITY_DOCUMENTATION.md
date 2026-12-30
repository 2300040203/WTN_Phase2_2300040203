# JWT Security Documentation

Fastify issues HS256 access tokens containing user id, email, role and name. Spring and Gateway decode the token with the same shared application secret. Spring method authorization uses `ROLE_ADMIN`, `ROLE_FACULTY` and `ROLE_STUDENT`.

Verified behavior:
- No token: 401
- Wrong role: 403
- Valid admin/faculty/student tokens: role-appropriate access
- Gateway preflight OPTIONS: permitted
