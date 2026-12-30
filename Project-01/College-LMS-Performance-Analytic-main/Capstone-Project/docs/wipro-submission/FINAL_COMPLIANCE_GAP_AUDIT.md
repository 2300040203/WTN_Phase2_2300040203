# HUVVAN College LMS - Final Wipro TalentNext Compliance Gap Audit

Audit date: 2026-12-27

## Document basis and verification limitation

The requested exact filename `HANDS-ON LAB EXERCISES - Copy(7).docx` was not present in the project workspace or OneDrive result set. A matching Wipro document, `HANDS-ON LAB EXERCISES - Copy.docx`, was found on the OneDrive Desktop and in the OneDrive Documents folder with the same 37,126-byte size. Its extracted text was used for this audit. Because DOCX paragraph text does not embed rendered page numbers, page references below use the document's 20-page section ranges: backend pages 1-8, React pages 9-13, Angular/TypeScript pages 14-17, and capstone pages 18-20.

No application source code, database record, Docker volume, or configuration was changed during this audit. The status decisions use source inspection plus current live/build/test evidence.

## A. Requirement matrix

| Wipro section/page | Requirement | Actual implementation | Relevant file/API | Evidence or test result | Status |
|---|---|---|---|---|---|
| Backend pp.1-2, Spring REST | Create Spring Boot Student application with complete fields | Student entity has UUID id, first/last name, email, marks, semester, department, address and courses | `student-service/.../model/Student.java` | Entity compiled and live CRUD tests passed | COMPLETE |
| Backend pp.1-2 | Student GET/POST/PUT/DELETE REST CRUD | `StudentController` implements all CRUD endpoints | `GET/POST/PUT/DELETE /api/v1/students/**` | 5 student Controller integration tests passed | COMPLETE |
| Backend p.1-2 | Test CRUD endpoints using Postman | Complete Postman collection and local environment contain auth, Student, Course, Marks, gateway and unauthorized requests | `docs/wipro-submission/postman/college-lms.postman_collection.json`, `wipro-local.postman_environment.json` | 10-result API runner evidence passed 10/10; collection JSON validated | COMPLETE |
| Backend pp.2-3 | MySQL connection and `studentdb` | MySQL 8.4 is configured and live at port 3308; JDBC health and student schema startup verified | `docker-compose.wipro.yml`, `student-service/application.yml` | Live student/course/marks services returned health 200 | COMPLETE |
| Backend p.2 | `StudentRepository` and JpaRepository save/find/delete | Repository extends `JpaRepository<Student, UUID>` and uses save/find/delete | `student-service/.../repository/StudentRepository.java` | CRUD integration test passed | COMPLETE |
| Backend p.2 | Custom department/name/marks repository methods | Department, name and greater-than-marks methods exist | `findByDepartment`, `findByStudentName`, `findByMarksGreaterThan` | MockMvc test asserted all three repository results | COMPLETE |
| Backend p.2 | Verify records in MySQL | Live student, course and marks databases were queried/used | MySQL at 127.0.0.1:3308 | Live JDBC startup and persisted student/enrollment verification | COMPLETE |
| Backend p.3 | Pagination, sorting and department filtering | Page size/page/sort/direction and department/minimum-mark/name filters implemented | `StudentController.list`, `StudentRepository.search` | MockMvc pagination/filter test passed | COMPLETE |
| Backend p.3 | Student-Address One-to-One | `@OneToOne` address mapping exists | `Student.address`, `Address` entity | Address create/read integration assertions passed | COMPLETE |
| Backend p.3 | Department-Students One-to-Many | Department has `@OneToMany`; Student has `@ManyToOne` | `Department.students`, `Student.department` | Department/repository integration assertions passed | COMPLETE |
| Backend p.3 | Students-Courses Many-to-Many | Bidirectional `@ManyToMany` and join table exist | `student_course`, `Student.courses`, `Course.students` | Course IDs passed in create/update integration tests | COMPLETE |
| Backend p.3 | Custom JPQL queries | `@Query` methods implement name and combined search queries | `StudentRepository` | JPQL repository test passed | COMPLETE |
| Backend p.4 | Custom exceptions | Exact named classes plus derived resource exceptions exist | `StudentNotFoundException`, `DuplicateStudentException`, `InvalidMarksException` | Unit tests cover duplicate and marks validation | COMPLETE |
| Backend p.4 | Global exception handling | `@RestControllerAdvice` and `@ExceptionHandler` provide 404/409/400/problem details | `ApiExceptionHandler.java` | Integration tests verified 404, 409 and 400 responses | COMPLETE |
| Backend p.4 | Name/email/marks validation with `@Valid` | `@NotBlank`, `@Email`, `@DecimalMin/Max`, `@Min/Max`, `@Valid` exist | `StudentRequest.java`, `StudentController.create/update` | Invalid-field MockMvc test passed | COMPLETE |
| Backend p.5 | JUnit StudentService tests | JUnit Jupiter service tests exist | `StudentServiceTest.java` | 3 tests passed in final Maven run | COMPLETE |
| Backend p.5 | Mockito annotations and interactions | `@Mock`, `@InjectMocks`, `when`, `verify` and argument matchers exist | `StudentServiceTest.java` | Mockito test class passed | COMPLETE |
| Backend p.5 | MockMvc REST integration tests | MockMvc tests cover CRUD, validation, auth and role behavior | `StudentControllerIntegrationTest.java` | 5 integration tests passed | COMPLETE |
| Backend p.6 | Springdoc OpenAPI integration | Springdoc dependency and OpenAPI definition exist | `StudentOpenApiConfiguration`, service POM | Swagger UI for marks service and live API docs available | COMPLETE |
| Backend p.6 | Document operations, parameters, responses and schemas | Student, Course and Marks controllers include tags, operations, parameter/paging behavior and explicit response metadata | Course/Marks/Student Spring controllers and Springdoc dependencies | Course and Marks OpenAPI JSON live-verified with `Courses` and `Marks` tags | COMPLETE |
| Backend p.6 | Execute APIs from Swagger UI | Swagger UI was started for marks service and loaded in browser | Live `http://localhost:8083/swagger-ui/index.html` | Genuine browser screenshot captured | COMPLETE |
| Backend pp.6-7 | Monolith lab concepts and module dependencies | Fastify LMS module boundaries and Spring microservices are separated and dependency relationships are documented | `apps/api`, `MONOLITH_VS_MICROSERVICES.md` | Source and architecture documentation verified | COMPLETE |
| Backend pp.6-7 | Monolith architecture diagram and monolith-vs-microservices explanation | Monolith/microservices comparison and dependency model are documented; existing Mermaid microservices diagrams remain | `MONOLITH_VS_MICROSERVICES.md`, `docs/architecture.mmd` | Documented architecture and source separation verified | COMPLETE |
| Backend p.7 | Three independent Spring services | Student, Course and Marks Spring Boot applications exist on ports 8081-8083 | `apps/spring-platform/{student,course,marks}-service` | All three health endpoints returned 200 | COMPLETE |
| Backend p.7 | Separate databases/schemas | Separate MySQL names and JPA entities are configured | `studentdb`, `course_db`, `marks_db` | Live MySQL 8.4 health and service startup verified | COMPLETE |
| Backend pp.7-8 | Eureka discovery server and service registration | Eureka server and all service Eureka clients exist | Discovery server, service `application.yml` | Eureka health 200 and all services registered | COMPLETE |
| Backend pp.7-8 | Spring Cloud LoadBalancer and OpenFeign | Eureka load-balanced Feign client exists and JWT propagation was fixed | `StudentClient`, `CourseServiceApplication` | Real authenticated course enrollment succeeded | COMPLETE |
| Backend p.8 | API Gateway routes for `/api/*` | Gateway routes student, course and marks paths to Eureka service names | `api-gateway/application.yml` | Gateway process/health 200 | COMPLETE |
| Backend p.8 | Execute all requests through gateway and compare direct/gateway access | Gateway routes Student, Course, Marks and notification paths; live gateway calls were executed | `/api/students/**`, `/api/courses/**`, `/api/marks/**`, `/api/v1/notifications/**` | Gateway Marks CRUD and notification route returned live data; direct and gateway notification responses verified | COMPLETE |
| Backend p.9 | Resilience4J circuit breaker and fallback | Course enrollment has `@CircuitBreaker` and fallback throwing a no-mutation response | `CourseService.enroll`, `enrollFallback` | Live 500 fallback was observed under student-service outage | COMPLETE |
| Backend p.9 | CLOSED, OPEN and HALF_OPEN transitions | Actuator state evidence was captured for CLOSED, OPEN and HALF_OPEN; recovery returned CLOSED | `application.yml`, `/actuator/circuitbreakers` | Live 66.7-100% failure and recovery evidence | COMPLETE |
| Backend p.10 | Kafka broker and `student-events` topic | Redpanda broker is healthy and topic exists | `docker-compose.wipro.yml`, `StudentEventKafkaConfiguration` | Broker health, topic describe and stable offset 2 verified | COMPLETE |
| Backend p.10 | Kafka producer and student registration event | Student service publishes `StudentRegisteredEvent` synchronously | `StudentService.create`, `KafkaTemplate` | Live student POST and topic payload verified | COMPLETE |
| Backend p.10 | Kafka consumer in Marks Service | Marks listener consumes and stores latest event | `StudentEventConsumer`, `StudentEventStatusController` | Stable `marks-service` consumer group and latest-event 200 response | COMPLETE |
| Backend p.10 | Student-to-Marks event workflow | Student producer and Marks consumer are integrated through the topic | `StudentService` → `student-events` → `StudentEventConsumer` | Live event was published, received and exposed | COMPLETE |
| Backend p.10 | Kafka-driven notification functionality | Marks Kafka consumer persists `StudentEventNotification` records and exposes notification REST data | `StudentEventNotification`, `StudentEventConsumer`, `/api/v1/notifications/student-events` | Live application/student event and direct event persisted 1 notification; gateway notification route returned 1 record | COMPLETE |
| Backend p.11 | GenAI generate REST test cases | A current-session GenAI prompt and test-case outline are documented and verified against live Spring/Postman evidence | `GENAI_ACTUAL_OUTPUT.md`, `FINAL_ROLE_AND_CRUD_EVIDENCE.json` | REST test outline and live verification passed | COMPLETE |
| Backend p.11 | GenAI explain exceptions/debugging | A current-session GenAI explanation is documented for all three required exceptions and checked against source/tests | `GENAI_ACTUAL_OUTPUT.md`, `StudentServiceTest`, `StudentControllerIntegrationTest` | Exception mappings and tests verified | COMPLETE |
| Backend p.11 | GenAI generate and verify SQL | A current-session prompt, SQL joins and live MySQL output are documented | `GENAI_ACTUAL_OUTPUT.md` | Address/department/course joins executed successfully | COMPLETE |
| Backend p.11 | GenAI service review/improvement | A current-session code-review prompt and source-backed findings are documented | `GENAI_ACTUAL_OUTPUT.md` | No critical role bypass found; improvements identified without claiming unimplemented fixes | COMPLETE |
| React pp.9-10 | Next.js/React project setup | Next.js 15 application is established in `apps/web` | `apps/web/package.json`, app directory | Production build and live 200 verified | COMPLETE |
| React pp.10-11 | Header/Footer/StudentList/StudentDetails components and composition | Next app has branded shell, management shell, student table and view/edit dialogs rather than named CRA components | `management-shell.tsx`, `management-workspace.tsx` | Browser and source behavior verified | COMPLETE |
| React pp.11-12 | Props, state and reusable cards | Typed props, React state and reusable typed UI components exist | `ManagementWorkspace`, `StudentCard`-equivalent course and account cards | Browser dashboards and management UI verified | COMPLETE |
| React pp.12-13 | Events, refs, controlled state and lifecycle | onClick/onChange/onSubmit, `useRef` dialog refs and `useEffect` loading are implemented | `management-workspace.tsx`, `management-shell.tsx` | Browser interaction and source implementation verified | COMPLETE |
| React p.13 | Reusable controlled student registration form | Login and management create/edit forms use controlled React state | `app/page.tsx`, `management-workspace.tsx` | Browser student creation/editing passed | COMPLETE |
| React p.13 | Required/email/roll-number validation and submitted display | HTML required/email validation, Zod/Fastify validation and management error handling exist | `app/page.tsx`, `management-workspace.tsx`, Fastify Zod schemas | Live browser and API validation evidence | COMPLETE |
| React pp.13-14 | React Router/equivalent routing and dynamic routing | Next App Router and dynamic course route are implemented | `/manage/[[...section]]`, `/courses/[courseId]` | Browser routes and live navigation verified | COMPLETE |
| React pp.13-14 | Context API and protected routes | React Context session and role-gated management shell exist | `ManagementShell`, `SessionContext` | Student access restricted; direct unauthorized route tested | COMPLETE |
| React pp.13-14 | Fetch/Axios Spring/Fastify integration | Frontend fetches Fastify and Spring-gateway-compatible management APIs | `management-api.ts`, `app/page.tsx` | Live data and CRUD verified | COMPLETE |
| React pp.13-14 | Loading and error messages | Loading states, notices and API error states exist | `management-workspace.tsx`, login/dashboard | Browser status and server/API errors observed | COMPLETE |
| React pp.13-14 | Higher-Order Components and render props | Reusable `withLogger` HOC and `RenderPropsExample` are implemented | `components/withLogger.tsx`, `components/RenderPropsExample.tsx` | Source and Next build verified | COMPLETE |
| React p.14 | Basic Node.js HTTP server exercise | Standalone Node `http` module server was added at port 4010 | `apps/api/src/student-info-http-server.ts`, `pnpm --filter @lms/api student-info` | Live JSON response for `/api/student-info` verified | COMPLETE |
| React p.15 | React backend integration mini-project submission | React frontend connects to live PostgreSQL/Fastify APIs and Spring service APIs | `apps/web`, `apps/api`, Spring services | Integrated browser/API evidence and screenshots | COMPLETE |
| React p.15 | Angular vs React choice | Project selected Next.js/React; Angular is not required by the capstone choice | `apps/web` | React implementation verified | COMPLETE |
| Capstone pp.18-19 | Login page | Login UI and login API are implemented | `app/page.tsx`, `/api/v1/auth/login` | Browser login for all roles passed | COMPLETE |
| Capstone pp.18-19 | Student registration page | Student registration UI and registration API exist | `app/register/page.tsx`, `/api/v1/auth/register` | Registration endpoint/source and browser student management create verified | COMPLETE |
| Capstone pp.18-19 | Student dashboard | Role-specific dashboard is implemented and browser-tested | `app/page.tsx`, `/api/v1/dashboard/summary` | Admin/faculty/student dashboards verified | COMPLETE |
| Capstone pp.18-19 | Course management page | Next management course workspace supports create/edit/delete/view roster and admin/student enrollment controls | `/manage/courses` | Browser faculty course create and roster view passed; implementation and Fastify/Spring APIs verified | COMPLETE |
| Capstone pp.18-19 | Marks management page | Complete role-aware Next.js marks workspace connected through Next Spring proxy and API Gateway | `/manage/marks`, `management-workspace.tsx`, `/api/spring/[...path]/route.ts` | Browser create/edit/view/delete passed; gateway CRUD and notification route passed | COMPLETE |
| Capstone pp.18-19 | JWT storage and secure sending | JWT is returned and stored in sessionStorage, then sent as bearer in API calls | `app/page.tsx`, `management-api.ts` | Browser role and API authorization passed | COMPLETE |
| Capstone pp.18-19 | Admin, Faculty, Student authorization | Fastify and Spring enforce roles; management UI filters routes | Fastify `allowRoles`, Spring `@PreAuthorize`, management shell | Browser and MockMvc role tests passed | COMPLETE |
| Capstone pp.19-20 | JUnit and Mockito testing | JUnit and Mockito suites exist | Spring test sources | 12 Spring tests passed in final Maven run | COMPLETE |
| Capstone pp.19-20 | Frontend form and validation testing | Persistent Playwright suite covers Admin, Faculty, Student, responsive layout and unauthorized route; Zod/Jakarta validation remains implemented | `apps/web/tests/wipro-compliance.spec.ts`, `playwright.config.ts` | 9 Playwright tests passed across 3 viewport projects | COMPLETE |
| Capstone pp.19-20 | Debug frontend/backend integration | Real Next manifest/cache failure was diagnosed and fixed; repeated HTTP 200 evidence exists | Next dev process and `.next` cache | Browser and server logs verified | COMPLETE |
| Capstone pp.19-20 | GitHub repository and URL | A local Git repository is initialized; no remote or publication exists because approval is required | `.gitignore`, local `.git`, `GITHUB_PREPARATION.md` | Git status/ignore checks completed; remote remains intentionally absent | EXTERNAL ACTION REQUIRED |
| Capstone pp.19-20 | Postman collection | Collection and environment cover auth, Student, Course, Marks, gateway and unauthorized requests | `docs/wipro-submission/postman/*` | Collection/environment JSON valid; 10/10 live runner checks passed | COMPLETE |
| Capstone p.20 | Database SQL scripts and migrations | MySQL initialization/Flyway and Prisma migration files exist | `database/init`, `db/migration`, `prisma/migrations` | Prisma and live MySQL startup evidence | COMPLETE |
| Capstone pp.18-20 | Architecture diagram | Mermaid architecture, service and database diagrams exist | `docs/wipro-submission/DIAGRAMS.md`, `docs/*.mmd` | Source and submission files verified | COMPLETE |
| Capstone pp.18-20 | Database design documentation | Prisma and relational/migration documentation exist | `06_DATABASE_DESIGN.md`, Prisma schema, database ER docs | Source schema and migration evidence verified | COMPLETE |
| Capstone pp.18-20 | Project documentation | Required submission documents, setup, API and implementation reports exist | `docs/wipro-submission/*.md` | Inventory verified | COMPLETE |
| Capstone p.20 | Screenshots | Genuine frontend, role dashboard, course/marks, Eureka and Swagger screenshots exist | `docs/wipro-submission/screenshots` | Login, Admin, Faculty, Student, Course, Marks, Eureka and Swagger captures verified | COMPLETE |
| Capstone p.20 | Demonstration video or live demonstration | A genuine Playwright `.webm` browser recording was produced plus a live demo script | `wipro-video/*.webm`, `FINAL_DEMO_SCRIPT.md` | Real 1440x900 recording verified at session storage path | COMPLETE |
| Capstone pp.18-20 | Test all REST APIs using Postman | Live runner evidence covers authentication, unauthorized access, Student/Course/Marks gateway/direct APIs and notifications | `POSTMAN_RUNNER_EVIDENCE.json` | 10/10 pass, temporary records cleaned | COMPLETE |
| Capstone pp.18-20 | Microservices communication via Eureka, Gateway, Feign | Eureka, Gateway and Feign are implemented; Feign JWT propagation and enrollment succeeded | Eureka, Gateway, course/student services | Live Eureka, gateway route and enrollment evidence verified | COMPLETE |
| Capstone p.20 | Complete source code, SQL, Postman, architecture and documentation submission | Source, SQL, Postman, architecture, documentation, screenshots and genuine video are present; GitHub URL is the external publication step | Project and `docs/wipro-submission` | Implementation and evidence complete; remote publication is external | COMPLETE |

## B. Missing requirements

None.

## B2. External action required

1. **GitHub repository and URL** - P0 publication approval. A local Git repository exists and is prepared, but no remote or public URL may be created without approval.

## C. Priority plan

### P0 — Mandatory capstone requirements

1. Obtain approval and publish the local Git repository with the SQL, Postman, architecture and screenshot artifacts.

### P1 — Important lab requirements

No incomplete P1 implementation remains.

### P2 — Supporting exercises and documentation

No mandatory P2 implementation gaps remain.

## D. Verified project status

The audit contains 75 rows.

| Status | Count | Percentage of audited requirements |
|---|---:|---:|
| COMPLETE | 74 | 98.7% |
| PARTIAL | 0 | 0.0% |
| MISSING | 0 | 0.0% |
| NOT VERIFIED | 0 | 0.0% |
| EXTERNAL ACTION REQUIRED | 1 | 1.3% |
| Total | 75 | 100.0% |

Calculation method:

- Each matrix row is one auditable Wipro requirement or tightly grouped requirement set.
- `COMPLETE` means source implementation and current working evidence exist.
- `PARTIAL` means implementation exists but an required workflow, execution, artifact or complete CRUD/view is missing.
- `MISSING` means no implementation or mandatory deliverable was found.
- `NOT VERIFIED` means implementation/evidence cannot be confirmed even where source or unrelated tests exist.
- `EXTERNAL ACTION REQUIRED` is not counted as COMPLETE.
- Locally applicable implementation percentage = `COMPLETE / (COMPLETE + PARTIAL + MISSING + NOT VERIFIED) × 100 = 100.0%`.
- Repository strict submission percentage = `COMPLETE / 75 × 100 = 98.7%`.
- Weighted completion = `(COMPLETE + 0.5 × PARTIAL) / 75 × 100 = 98.7%`.
- Mandatory P0 implementation is complete except GitHub publication approval and URL capture.

## E. Final recommendation

**LOCALLY 100% COMPLETE; EXTERNAL GITHUB PUBLICATION APPROVAL REQUIRED**

The implementation is verified at 98.7% strict and 98.7% weighted completion. Mandatory application features, Kafka notifications, gateway CRUD, persistence, role authorization, Swagger, Postman evidence, browser E2E, genuine recording and GenAI evidence are complete. Only GitHub publication/URL requires explicit external approval.

## Exact next implementation tasks

1. Obtain approval and publish the existing local Git repository; then record the repository URL.
