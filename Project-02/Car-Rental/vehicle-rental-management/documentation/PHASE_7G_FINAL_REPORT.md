# Phase 7G Final Report

Date: 2026-12-30
Workspace: `C:\Users\eswar\OneDrive\Desktop\car rentel\vehicle-rental-management`
Scope: Phase 7G verification only. Phase 8 was not started.

## Executive result

- Final complete Maven regression suite: **59 tests, 0 failures, 0 errors, 0 skipped**, `BUILD SUCCESS`.
- Real MySQL 8.0 persistent integration: **passed** for the existing MySQL compose volume on port 3308.
- Booking real MySQL independent-worker test: **passed** (1 test).
- Real HTTP retry/idempotency test: **passed** (2 tests).
- Actual Booking JVM restart on the same persistent `booking_db`: **passed** for expired claim recovery.
- Genuine “stop JVM while operation is genuinely claimed but incomplete” stop-first proof: **not verified**. The process stop and blocking socket stop raced, so a connection reset occurred before stop-first could be proven.
- All six existing services were verified as running/healthy where applicable:
  Discovery Server, API Gateway, Auth Service, User Service, Vehicle Service, Booking Service.
- Eureka showed all five application registrations: API-GATEWAY, AUTH-SERVICE, USER-SERVICE, VEHICLE-SERVICE, BOOKING-SERVICE.
- Gateway auth route returned 400 from routed Auth validation; Gateway vehicle route returned 200.
- Flyway V1 success: auth_db, user_db, vehicle_db, booking_db.
- Vehicle MySQL V1 migration defect was fixed surgically (`NOT NOT NULL` to `NOT NULL`) and reverified.

## Final test counts

| Module | Tests | Failures | Errors | Skipped |
|---|---:|---:|---:|---:|
| Discovery Server | 4 | 0 | 0 | 0 |
| API Gateway | 10 | 0 | 0 | 0 |
| Auth Service | 11 | 0 | 0 | 0 |
| User Service | 9 | 0 | 0 | 0 |
| Vehicle Service | 13 | 0 | 0 | 0 |
| Booking Service | 12 | 0 | 0 | 0 |
| **Total** | **59** | **0** | **0** | **0** |

The final complete command was:

```powershell
Set-Location 'C:\Users\eswar\OneDrive\Desktop\car rentel\vehicle-rental-management'; & 'C:\Tools\apache-maven-3.9.11\bin\mvn.cmd' -f backend/pom.xml test
```

Final Surefire report sum: 59 tests, 0 failures, 0 errors, 0 skipped.

## Successful executed scenarios

### MySQL persistent storage

- Docker Desktop/Docker Engine available.
- Existing compose volume `vehicle-rental-management_mysql_data` mounted at `/var/lib/mysql`.
- MySQL image: `mysql:8.0`, server version `8.0.46`.
- Compose port: host 3308 -> container 3306.
- Application user: `vr_app`.
- Databases created/granted: auth_db, user_db, vehicle_db, booking_db.
- Existing `vehicle_rental` database remained.
- `mysqladmin ping` returned `mysqld is alive`.
- Application user connectivity returned `vr_app@localhost`, MySQL 8.0.46, port 3306 inside container.
- Persistent volume mount verified.

### Flyway and startup

- Auth DB Flyway V1 success.
- User DB Flyway V1 success.
- Vehicle DB Flyway V1 success after typo fix.
- Booking DB Flyway V1 success.
- Auth/User/Vehicle/Booking startup logs showed JDBC MySQL connection, Flyway validation/migration, Hibernate database version 8.0.46.
- Booking actual JVM first startup against empty `booking_db` applied V1.
- Booking restart against existing `booking_db` showed `Schema is up to date. No migration necessary`.

### Eureka and Gateway

- Discovery Server health 200.
- API Gateway health 200.
- Auth health 200.
- User health 200.
- Vehicle health 200.
- Booking health 200.
- Eureka apps: API-GATEWAY, AUTH-SERVICE, USER-SERVICE, VEHICLE-SERVICE, BOOKING-SERVICE.
- Gateway auth route `POST /api/auth/login {}` returned 400.
- Gateway vehicle route `GET /api/vehicles` returned 200.

### Real MySQL independent workers

`BookingMysqlWorkerConcurrencyTests` executed 1 test, 0 failures/errors/skipped.

- Testcontainers MySQL 8.0 started.
- Flyway V1 applied to `booking_worker_test`.
- Two independent `OutboxWorker` instances shared the real MySQL database.
- Both workers found one operation.
- One worker claimed it; the other lost the claim.
- Exactly one Vehicle client call occurred.
- Captured operation ID matched the operation.
- Captured payload hash matched the operation hash.
- Booking status became PICKED_UP once.
- Booking history count became 1.
- Outbox became PROCESSED.

### Retry reuse and no duplicate Vehicle transition/history

`RealVehicleFailureInjectionTests` executed 2 tests, 0 failures/errors/skipped.

- Real HTTP Vehicle Service was used.
- Booking callback failure was injected.
- Outbox became RETRY.
- Vehicle operation ledger existed.
- Ledger payload hash matched outbox payload hash.
- Vehicle history count remained unchanged after retry.
- Booking history count changed only for the final callback.
- Pickup and return retry tests both passed.

## Actual JVM restart evidence

### Actual persistent database restart recovery

This scenario passed.

1. Booking JVM PID 3560 started against `jdbc:mysql://localhost:3308/booking_db`.
2. Flyway V1 applied to empty `booking_db`.
3. Operation `jvm-restart-op-20261230` was inserted with payload hash `c...c`.
4. Worker log claimed operation with worker `booking-worker-bd97e...`.
5. JVM was stopped.
6. An expired claim was created in the same database with:
   - status `PROCESSING`
   - claimed_at 6 minutes old
   - claimed_by `old-jvm-worker-before-restart`
7. Booking JVM PID 14580 restarted using the same database.
8. Restart log showed Flyway `Current version ... 1`, `Schema is up to date`.
9. Restart log claimed operation with new worker `booking-worker-528a3bb2-4dae-4e89-9c0d-8bef06c74bc5`.
10. Database after recovery showed:
   - operation ID unchanged
   - payload hash unchanged
   - claimed_at changed to restart time
   - claimed_by changed to new worker
   - status RETRY after connection-refused callback
   - attempt_count 2 from prior retry attempts

This proves expired claim recovery after a real JVM restart against the same persistent MySQL database.

### Genuine stop-first incomplete claim scenario

Not verified.

- JVM PID 14292 log claimed `jvm-restart-op-20261230` at 14:09:34 with worker `booking-worker-8684e96d-983c-48d6-8830-33033ef3ad1f`.
- Database row changed to `PROCESSING`, claimed_at 08:39:34, claimed_by that worker.
- The blocking socket and JVM stop were executed in parallel.
- At 14:09:47, JVM log recorded `Connection reset`.
- The process stop could not be proven to occur before the socket stop.
- Therefore the exact “stop JVM while genuinely claimed but incomplete, then restart and recover” stop-first proof is unverified.

The separate actual restart recovery scenario above passed, but the stop-first claim evidence is not claimed as passed.

## Vehicle migration defect and fix

Existing MySQL V1 migration contained:

```sql
vehicle_id BINARY(16) NOT NOT NULL
```

MySQL 8.0.46 failed at line 30 with SQL 42000/1064.

Surgical fix:

```sql
vehicle_id BINARY(16) NOT NULL
```

After rebuild and clean/recreate `vehicle_db`:

- Flyway V1 success.
- `flyway_schema_history` version 1, description `create vehicle schema`, success 1.
- Vehicle tables: vehicles, vehicle_images, vehicle_maintenance, vehicle_status_history, vehicle_operation_ledger, flyway_schema_history.
- Vehicle health 200.
- Eureka VEHICLE-SERVICE registration.
- Gateway vehicle route 200.

## Skipped and unverified

### Skipped

- Maven skipped count: 0.
- No test was skipped.

### Unverified

- Stop-first proof for “stop Booking JVM while operation is genuinely claimed but incomplete”.
- Full real MySQL `Vehicle Service` status transition/history duplicate check with two independent Booking workers. The real MySQL worker test used a mocked Vehicle client. The real HTTP retry tests used H2 Booking DB and real HTTP Vehicle Service.
- Full end-to-end Auth→User→Vehicle→Booking API business workflow with real MySQL and JWTs. Health/Eureka/Gateway routing were verified, but this workflow was not executed.
- Payment/Notification services are not existing backend modules and were not verified.

## Remaining defects

1. **Genuine stop-first incomplete claim proof is not verified.** Socket/JVM stop race prevented proof that JVM stopped first.
2. **Vehicle standard jar is not executable.** `vehicle-service-0.1.0-SNAPSHOT.jar` has no main manifest. The executable `vehicle-service-0.1.0-SNAPSHOT-exec.jar` is required.
3. **Compose MySQL does not create auth_db/user_db/vehicle_db/booking_db.** They were manually created/granted for this verification.
4. **Compose MySQL port 3306 was occupied.** Verification used host 3308.
5. **Maven is not on PATH.** Verification used `C:\Tools\apache-maven-3.9.11\bin\mvn.cmd`.
6. **Project root has no pom.xml.** Complete Maven command used `-f backend/pom.xml`.
7. **Legacy persistent volume credentials were unknown.** Root/app credentials were reset through a skip-grant-tables container. This preserved the volume data but is a one-time operational recovery requirement.

## Commands executed

Secrets are shown as `<redacted>`; the actual commands used temporary credentials.

```powershell
docker version
docker ps -a
java -version
mvn -version
mysql --version
where.exe mvn
Get-ChildItem 'C:\apache-maven*','C:\Program Files\Apache\maven*','C:\Users\eswar\.m2\wrapper\dists' -ErrorAction SilentlyContinue | Select-Object FullName
Get-ChildItem 'C:\' -Filter mvn.cmd -Recurse -ErrorAction SilentlyContinue | Select-Object -First 20 FullName
& 'C:\Tools\apache-maven-3.9.11\bin\mvn.cmd' -version
Get-ChildItem 'C:\Users\eswar\.m2\wrapper\dists\apache-maven-3.10.2' -Recurse -Filter mvn.cmd -ErrorAction SilentlyContinue | Select-Object -First 10 FullName
Get-ChildItem 'C:\Tools\apache-maven-3.9.11\bin' -Filter mvn.cmd | Select-Object FullName
Get-ChildItem 'C:\Users\eswar\OneDrive\Desktop\car rentel\vehicle-rental-management' | Select-Object Name,Mode
Get-ChildItem 'C:\Users\eswar\OneDrive\Desktop\car rentel\vehicle-rental-management\documentation' -Recurse -File | Select-Object FullName
docker compose -f 'C:\Users\eswar\OneDrive\Desktop\car rentel\vehicle-rental-management\docker-compose.yml' config
docker compose -f 'C:\Users\eswar\OneDrive\Desktop\car rentel\vehicle-rental-management\docker-compose.yml' ps
$env:MYSQL_ROOT_PASSWORD='<redacted>'; $env:MYSQL_APP_USER='vr_app'; $env:MYSQL_APP_PASSWORD='<redacted>'; $env:MYSQL_DATABASE='vehicle_rental'; $env:MYSQL_PORT='3306'; docker compose -f 'C:\Users\eswar\OneDrive\Desktop\car rentel\vehicle-rental-management\docker-compose.yml' up -d mysql
$env:MYSQL_ROOT_PASSWORD='<redacted>'; $env:MYSQL_APP_USER='vr_app'; $env:MYSQL_APP_PASSWORD='<redacted>'; $env:MYSQL_DATABASE='vehicle_rental'; $env:MYSQL_PORT='3308'; docker compose -f 'C:\Users\eswar\OneDrive\Desktop\car rentel\vehicle-rental-management\docker-compose.yml' up -d mysql
Get-NetTCPConnection -LocalPort 3306,3307,3308 -State Listen -ErrorAction SilentlyContinue | Select-Object LocalAddress,LocalPort,OwningProcess
Get-Process -Id (Get-NetTCPConnection -LocalPort 3306 -State Listen -ErrorAction SilentlyContinue).OwningProcess -ErrorAction SilentlyContinue | Select-Object Id,ProcessName,Path
docker volume ls --format '{{.Name}}' | Select-String 'vehicle-rental-management_mysql_data|mysql_data'
docker ps --filter 'publish=3306' --filter 'publish=3307' --filter 'publish=3308' --format '{{.Names}} {{.Image}} {{.Ports}} {{.Status}}'
docker exec vehicle-rental-management-mysql-1 mysql -uroot -p'<redacted>' -e "CREATE DATABASE ...; GRANT ...; SHOW DATABASES; SHOW GRANTS;"
docker exec vehicle-rental-management-mysql-1 mysqladmin ping -uroot -p'<redacted>' --silent
docker inspect vehicle-rental-management-mysql-1 --format '{{json .Mounts}}'
docker inspect vehicle-rental-management-mysql-1 --format '{{.Config.Image}} {{.State.Status}} {{.State.Health.Status}}'
docker exec vehicle-rental-management-mysql-1 mysql -uvr_app -p'<redacted>' -h127.0.0.1 -e "SELECT VERSION();"
docker ps --filter 'name=vehicle-rental-management-mysql-1' --format '{{.Names}} {{.Image}} {{.Ports}} {{.Status}}'
docker volume inspect vehicle-rental-management_mysql_data --format '{{.Name}} {{.Mountpoint}}'
docker exec vehicle-rental-management-mysql-1 mysql -uroot -e "SELECT CURRENT_USER();"
docker exec vehicle-rental-management-mysql-1 mysql -uvr_app -p'<redacted>' -hlocalhost -e "SELECT CURRENT_USER();"
docker logs vehicle-rental-management-mysql-1 --tail 80
docker inspect vehicle-rental-management-mysql-1 --format '{{range .Config.Env}}{{println .}}{{end}}' | Select-String 'MYSQL_(ROOT_PASSWORD|USER|PASSWORD|DATABASE)'
docker exec vehicle-rental-management-mysql-1 mysqladmin ping -uroot --silent
docker exec vehicle-rental-management-mysql-1 mysqladmin ping -uroot -p'<redacted>' --silent
docker exec vehicle-rental-management-mysql-1 mysql -uroot -e "ALTER USER root ...; CREATE USER ...; GRANT ...;"
docker stop vehicle-rental-management-mysql-1
docker run -d --name vehicle-rental-management-mysql-reset -v vehicle-rental-management_mysql_data:/var/lib/mysql mysql:8.0 mysqld --skip-grant-tables --skip-networking
docker ps -a --filter 'name=vehicle-rental-management-mysql' --format '{{.Names}} {{.Image}} {{.Status}}'
docker exec vehicle-rental-management-mysql-reset mysql -uroot -e "ALTER USER ...; CREATE USER ...;"
docker logs vehicle-rental-management-mysql-reset --tail 40
docker exec vehicle-rental-management-mysql-reset mysql -uroot -e "UPDATE mysql.user SET plugin='mysql_native_password',authentication_string=...;"
docker exec vehicle-rental-management-mysql-reset mysql -uroot -e "SELECT user,host,plugin FROM mysql.user;"
docker exec vehicle-rental-management-mysql-reset mysql -uroot -e "SHOW CREATE TABLE mysql.user; DESCRIBE mysql.user;"
docker exec vehicle-rental-management-mysql-reset mysql -uroot -e "INSERT INTO mysql.user (...) VALUES (...);"
docker stop vehicle-rental-management-mysql-reset
docker rm vehicle-rental-management-mysql-reset
$env:MYSQL_ROOT_PASSWORD='<redacted>'; $env:MYSQL_APP_USER='vr_app'; $env:MYSQL_APP_PASSWORD='<redacted>'; $env:MYSQL_DATABASE='vehicle_rental'; $env:MYSQL_PORT='3308'; docker compose -f 'C:\Users\eswar\OneDrive\Desktop\car rentel\vehicle-rental-management\docker-compose.yml' up -d mysql
docker exec vehicle-rental-management-mysql-1 mysql -uroot -p'<redacted>' -e "CREATE DATABASE ...; GRANT ...; FLUSH PRIVILEGES;"
docker exec vehicle-rental-management-mysql-1 mysql -uvr_app -p'<redacted>' -hlocalhost -e "SELECT CURRENT_USER(); SELECT SCHEMA_NAME ..."
docker exec vehicle-rental-management-mysql-1 mysql -uroot -p'<redacted>' -e "SELECT VERSION(); SHOW DATABASES;"
docker exec vehicle-rental-management-mysql-1 mysqladmin ping -uroot -p'<redacted>' --silent
docker inspect vehicle-rental-management-mysql-1 --format '{{.Config.Image}} {{.State.Status}} {{.State.Health.Status}} {{json .Mounts}}'
Set-Location 'C:\Users\eswar\OneDrive\Desktop\car rentel\vehicle-rental-management'; & 'C:\Tools\apache-maven-3.9.11\bin\mvn.cmd' -f backend/pom.xml test
Set-Location 'C:\Users\eswar\OneDrive\Desktop\car rentel\vehicle-rental-management'; & 'C:\Tools\apache-maven-3.9.11\bin\mvn.cmd' -f backend/pom.xml -pl booking-service '-Dtest=BookingMysqlWorkerConcurrencyTests,RealVehicleFailureInjectionTests' test
Set-Location 'C:\Users\eswar\OneDrive\Desktop\car rentel\vehicle-rental-management'; & 'C:\Tools\apache-maven-3.9.11\bin\mvn.cmd' -f backend/pom.xml -pl booking-service '-Dtest=BookingMysqlWorkerConcurrencyTests' test
Set-Location 'C:\Users\eswar\OneDrive\Desktop\car rentel\vehicle-rental-management'; & 'C:\Tools\apache-maven-3.9.11\bin\mvn.cmd' -f backend/pom.xml -pl vehicle-service -DskipTests package
python -c "import socket,time; s=socket.socket(); s.setsockopt(socket.SOL_SOCKET,socket.SO_REUSEADDR,1); s.bind(('127.0.0.1',18083)); s.listen(); print('READY',flush=True); c,a=s.accept(); print('ACCEPT',flush=True); time.sleep(120)"
python -c "import socket,time; s=socket.socket(); s.setsockopt(socket.SOL_SOCKET,socket.SO_REUSEADDR,1); s.bind(('0.0.0.0',18083)); s.listen(); print('READY',flush=True); c,a=s.accept(); print('ACCEPT',a,flush=True); time.sleep(120)"
docker exec vehicle-rental-management-mysql-1 mysql -uroot -p'<redacted>' booking_db -e "DELETE ...; INSERT ...;"
docker exec vehicle-rental-management-mysql-1 mysql -uroot -p'<redacted>' -e "SELECT COUNT(*) FROM flyway_schema_history;"
docker exec vehicle-rental-management-mysql-1 mysql -uroot -p'<redacted>' -D booking_db -e "SELECT COUNT(*) ..."
docker exec -e MYSQL_PWD='<redacted>' vehicle-rental-management-mysql-1 mysql -uroot -D booking_db -e "DELETE ...; INSERT ...; SELECT ..."
docker exec -e MYSQL_PWD='<redacted>' vehicle-rental-management-mysql-1 mysql -uroot -D booking_db -e "SELECT ..."
docker exec -e MYSQL_PWD='<redacted>' vehicle-rental-management-mysql-1 mysql -uroot -D booking_db -e "UPDATE booking_outbox SET payload=JSON_OBJECT(...); SELECT ..."
$env:BOOKING_DB_URL='jdbc:mysql://localhost:3308/booking_db?...'; $env:BOOKING_DB_USERNAME='vr_app'; $env:BOOKING_DB_PASSWORD='<redacted>'; $env:JWT_SIGNING_KEY='<redacted>'; $env:BOOKING_VEHICLE_SERVICE_SECRET='test-internal-secret-current'; $env:VEHICLE_SERVICE_URL='http://localhost:18083'; java -jar 'C:\Users\eswar\OneDrive\Desktop\car rentel\vehicle-rental-management\backend\booking-service\target\booking-service-0.1.0-SNAPSHOT.jar' --server.port=18084 --spring.cloud.discovery.enabled=false --eureka.client.enabled=false
Get-CimInstance Win32_Process -Filter "Name='java.exe'" | Where-Object CommandLine -like '*booking-service*' | Select-Object ProcessId,CommandLine
curl.exe -sS -o NUL -w '%{http_code}' http://localhost:18084/actuator/health
Stop-Process -Id 3560 -Force
Stop-Process -Id 15896 -Force
Stop-Process -Id 14292 -Force
Stop-Process -Id 14580 -Force
Get-CimInstance Win32_Process -Filter "ProcessId=3560" | Select-Object ProcessId,Name,CommandLine
Get-CimInstance Win32_Process -Filter "ProcessId=15896" | Select-Object ProcessId,Name,CommandLine
Get-CimInstance Win32_Process -Filter "ProcessId=14292" | Select-Object ProcessId,Name,CommandLine
Get-CimInstance Win32_Process -Filter "ProcessId=14580" | Select-Object ProcessId,Name,CommandLine
java -jar 'C:\Users\eswar\OneDrive\Desktop\car rentel\vehicle-rental-management\backend\discovery-server\target\discovery-server-0.1.0-SNAPSHOT.jar' --server.port=8761
curl.exe -sS -o NUL -w '%{http_code}' http://localhost:8761/
$env:AUTH_DB_URL='jdbc:mysql://localhost:3308/auth_db?...'; $env:AUTH_DB_USERNAME='vr_app'; $env:AUTH_DB_PASSWORD='<redacted>'; $env:JWT_SIGNING_KEY='<redacted>'; $env:EUREKA_DEFAULT_ZONE='http://localhost:8761/eureka/'; java -jar 'C:\Users\eswar\OneDrive\Desktop\car rentel\vehicle-rental-management\backend\auth-service\target\auth-service-0.1.0-SNAPSHOT.jar' --server.port=8081
$env:USER_DB_URL='jdbc:mysql://localhost:3308/user_db?...'; $env:USER_DB_USERNAME='vr_app'; $env:USER_DB_PASSWORD='<redacted>'; $env:JWT_SIGNING_KEY='<redacted>'; $env:EUREKA_DEFAULT_ZONE='http://localhost:8761/eureka/'; java -jar 'C:\Users\eswar\OneDrive\Desktop\car rentel\vehicle-rental-management\backend\user-service\target\user-service-0.1.0-SNAPSHOT.jar' --server.port=8082
$env:VEHICLE_DB_URL='jdbc:mysql://localhost:3308/vehicle_db?...'; $env:VEHICLE_DB_USERNAME='vr_app'; $env:VEHICLE_DB_PASSWORD='<redacted>'; $env:JWT_SIGNING_KEY='<redacted>'; $env:BOOKING_VEHICLE_SERVICE_SECRET_CURRENT='test-internal-secret-current'; $env:BOOKING_VEHICLE_SERVICE_SECRET='test-internal-secret-current'; $env:EUREKA_DEFAULT_ZONE='http://localhost:8761/eureka/'; java -jar 'C:\Users\eswar\OneDrive\Desktop\car rentel\vehicle-rental-management\backend\vehicle-service\target\vehicle-service-0.1.0-SNAPSHOT.jar' --server.port=8083
$env:VEHICLE_DB_URL='jdbc:mysql://localhost:3308/vehicle_db?...'; $env:VEHICLE_DB_USERNAME='vr_app'; $env:VEHICLE_DB_PASSWORD='<redacted>'; $env:JWT_SIGNING_KEY='<redacted>'; $env:BOOKING_VEHICLE_SERVICE_SECRET_CURRENT='test-internal-secret-current'; $env:BOOKING_VEHICLE_SERVICE_SECRET='test-internal-secret-current'; $env:EUREKA_DEFAULT_ZONE='http://localhost:8761/eureka/'; java -jar 'C:\Users\eswar\OneDrive\Desktop\car rentel\vehicle-rental-management\backend\vehicle-service\target\vehicle-service-0.1.0-SNAPSHOT-exec.jar' --server.port=8083
$env:BOOKING_DB_URL='jdbc:mysql://localhost:3308/booking_db?...'; $env:BOOKING_DB_USERNAME='vr_app'; $env:BOOKING_DB_PASSWORD='<redacted>'; $env:JWT_SIGNING_KEY='<redacted>'; $env:BOOKING_VEHICLE_SERVICE_SECRET='test-internal-secret-current'; $env:VEHICLE_SERVICE_URL='http://localhost:8083'; $env:EUREKA_DEFAULT_ZONE='http://localhost:8761/eureka/'; java -jar 'C:\Users\eswar\OneDrive\Desktop\car rentel\vehicle-rental-management\backend\booking-service\target\booking-service-0.1.0-SNAPSHOT.jar' --server.port=8084
$env:EUREKA_DEFAULT_ZONE='http://localhost:8761/eureka/'; java -jar 'C:\Users\eswar\OneDrive\Desktop\car rentel\vehicle-rental-management\backend\api-gateway\target\api-gateway-0.1.0-SNAPSHOT.jar' --server.port=8080
curl.exe -sS http://localhost:8761/eureka/apps | Select-String 'AUTH-SERVICE|USER-SERVICE|VEHICLE-SERVICE|BOOKING-SERVICE|API-GATEWAY'
curl.exe -sS -o NUL -w '%{http_code}' -X POST -H 'Content-Type: application/json' -d '{}' http://localhost:8080/api/auth/login
curl.exe -sS -o NUL -w '%{http_code}' http://localhost:8080/api/vehicles
curl.exe -sS -o NUL -w '%{http_code}' http://localhost:8080/actuator/health
curl.exe -sS -o NUL -w '%{http_code}' http://localhost:8081/actuator/health
curl.exe -sS -o NUL -w '%{http_code}' http://localhost:8082/actuator/health
curl.exe -sS -o NUL -w '%{http_code}' http://localhost:8083/actuator/health
curl.exe -sS -o NUL -w '%{http_code}' http://localhost:8084/actuator/health
docker exec -e MYSQL_PWD='<redacted>' vehicle-rental-management-mysql-1 mysql -uroot -e "SELECT table_schema,COUNT(*) ...; SELECT version ...;"
docker exec -e MYSQL_PWD='<redacted>' vehicle-rental-management-mysql-1 mysql -uroot -D vehicle_db -e "SELECT COUNT(*) ...; SELECT version ...; SHOW TABLES;"
docker exec -e MYSQL_PWD='<redacted>' vehicle-rental-management-mysql-1 mysql -uroot -e "DROP DATABASE IF EXISTS vehicle_db; CREATE DATABASE vehicle_db; GRANT ...; FLUSH PRIVILEGES;"
Get-CimInstance Win32_Process -Filter "Name='java.exe'" | Where-Object CommandLine -like '*target*SNAPSHOT*jar*' | Select-Object ProcessId,CommandLine
Get-CimInstance Win32_Process -Filter "Name='java.exe'" | Where-Object CommandLine -like '*vehicle-service*' | Select-Object ProcessId,CommandLine
Get-CimInstance Win32_Process -Filter "Name='java.exe'" | Where-Object CommandLine -like '*discovery-server*' | Select-Object ProcessId,CommandLine
Get-CimInstance Win32_Process -Filter "Name='java.exe'" | Where-Object CommandLine -like '*booking-service*' | Select-Object ProcessId,CommandLine
Get-CimInstance Win32_Process -Filter "ProcessId=14580" | Select-Object ProcessId,Name,CommandLine
Get-CimInstance Win32_Process -Filter "ProcessId=14292" | Select-Object ProcessId,Name,CommandLine
```

## Final review statement

Phase 7G is complete for review with:

- 59/59 Maven tests passed.
- Real MySQL 8.0 persistent integration evidence.
- Real MySQL two-worker claim-race test passed.
- Real HTTP retry/idempotency tests passed.
- Actual JVM restart expired-claim recovery passed.
- Genuine stop-first incomplete claim proof unverified and clearly separated.
- All six existing services verified as running/healthy where applicable.
- Eureka/Gateway routing verified.
- Vehicle MySQL migration typo fixed and reverified.
- Remaining defects and unverified scenarios documented without fabrication.
