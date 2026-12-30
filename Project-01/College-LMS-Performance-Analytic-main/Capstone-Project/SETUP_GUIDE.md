# Setup and Execution Guide

## Primitives

- Docker Desktop
- Java 21 for Spring builds
- PNPM
- Existing LMS PostgreSQL

## Start LMS

```powershell
cd college-lms
docker compose up -d postgres
corepack pnpm --filter @lms/api dev
corepack pnpm dev:web
```

## Start isolated Wipro infrastructure

```powershell
$env:WIPRO_MYSQL_ROOT_PASSWORD="<local-root-password>"
$env:WIPRO_MYSQL_PASSWORD="<local-app-password>"
docker compose -f apps/spring-platform/docker-compose.wipro.yml up -d wipro-mysql wipro-kafka
```

Do not remove the Wipro named volume with `docker compose down -v`.

## Spring build

```powershell
docker run --rm -v "${PWD}/apps/spring-platform:/workspace" -w /workspace maven:3.9.11-eclipse-temurin-21 mvn test
docker run --rm -v "${PWD}/apps/spring-platform:/workspace" -w /workspace maven:3.9.11-eclipse-temurin-21 mvn package
```

Set `JWT_ACCESS_SECRET` to the exact existing LMS `JWT_ACCESS_SECRET`, and set MySQL/Kafka/Eureka environment variables for each process.
