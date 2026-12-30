# 10. Setup and Execution Guide

## Existing infrastructure

```powershell
docker compose up -d postgres
docker compose -f apps/spring-platform/docker-compose.wipro.yml --env-file apps/spring-platform/.env up -d
```

## Fastify and Next

```powershell
npx pnpm --filter @lms/api dev
npx pnpm --filter @lms/web dev
```

## Spring platform

Build from `apps/spring-platform` with Maven or use the existing JARs. Start Eureka, student, course, marks, and gateway on ports 8761, 8081, 8082, 8083, and 8080.

