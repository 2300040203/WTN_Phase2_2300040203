# 13. Security Implementation

Fastify uses Argon2id password hashes and JWT authentication. Spring services use JWT resource-server validation and role claims. CSRF is disabled for stateless APIs, CORS is restricted, and Zod/Jakarta validation is applied. Live unauthorized tests returned 401 and role endpoints enforce method-level authorization.

