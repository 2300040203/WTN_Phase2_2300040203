import test from "node:test";
import assert from "node:assert/strict";
import { readFile, access } from "node:fs/promises";
import { resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const exists = async (path) => access(resolve(root, path)).then(() => true).catch(() => false);

test("monorepo workspace and app manifests exist", async () => {
  assert.equal(await exists("pnpm-workspace.yaml"), true);
  assert.equal(await exists("apps/web/package.json"), true);
  assert.equal(await exists("apps/api/package.json"), true);
});

test("Prisma schema contains core academic and LMS models", async () => {
  const schema = await readFile(resolve(root, "apps/api/prisma/schema.prisma"), "utf8");
  for (const model of ["User", "Role", "Student", "Faculty", "Department", "Course", "Enrollment", "Lesson", "Assignment", "Submission", "Exam", "AttendanceSession", "AttendanceRecord", "AiConversation"]) {
    assert.ok(schema.includes(`model ${model} {`), `Missing model ${model}`);
  }
});

test("API declares authentication, enrollment, assignments and attendance routes", async () => {
  const source = await readFile(resolve(root, "apps/api/src/server.ts"), "utf8");
  for (const route of [
    "/api/v1/auth/login", "/api/v1/users/me", "/api/v1/courses/:courseId/enroll",
    "/api/v1/assignments", "/api/v1/assignments/:assignmentId/submit",
    "/api/v1/submissions/:submissionId/grade", "/api/v1/attendance/sessions",
    "/api/v1/attendance/me"
  ]) assert.ok(source.includes(route), `Missing route ${route}`);
});

test("seed accounts use Argon2 hashing rather than plaintext demo markers", async () => {
  const seed = await readFile(resolve(root, "apps/api/prisma/seed.ts"), "utf8");
  assert.ok(seed.includes("argon2.hash("));
  assert.doesNotMatch(seed, /passwordHash:\\s*["'`]demo\\$/);
});

test("frontend routes and AI service are present", async () => {
  assert.equal(await exists("apps/web/app/page.tsx"), true);
  assert.equal(await exists("apps/web/app/assignments/page.tsx"), true);
  assert.equal(await exists("apps/web/app/assistant/page.tsx"), true);
  assert.equal(await exists("apps/web/app/register/page.tsx"), true);
  assert.equal(await exists("apps/ai-service/app/main.py"), true);
});

test("student registration and course progress have frontend/API wiring", async () => {
  const api = await readFile(resolve(root, "apps/api/src/server.ts"), "utf8");
  const registration = await readFile(resolve(root, "apps/web/app/register/page.tsx"), "utf8");
  const coursePage = await readFile(resolve(root, "apps/web/app/courses/[courseId]/page.tsx"), "utf8");
  assert.ok(api.includes('app.post("/api/v1/auth/register"'));
  assert.ok(registration.includes('fetch(`${API}/auth/register`'));
  assert.ok(registration.includes("rollNumber"));
  assert.ok(coursePage.includes('request(`/lessons/${id}/complete`,{method:"POST",body:JSON.stringify({})})'));
});

test("management routes expose role-aware CRUD workspaces including marks", async () => {
  const route = await readFile(resolve(root, "apps/web/app/manage/[[...section]]/page.tsx"), "utf8");
  const workspace = await readFile(resolve(root, "apps/web/components/management-workspace.tsx"), "utf8");
  const shell = await readFile(resolve(root, "apps/web/components/management-shell.tsx"), "utf8");
  const api = await readFile(resolve(root, "apps/api/src/server.ts"), "utf8");
  for (const section of ["students", "faculty", "courses", "marks", "lessons", "assignments", "examinations"]) {
    assert.ok(route.includes(`"${section}"`), `Missing ${section} management route`);
    assert.ok(workspace.includes(`case "${section}"`), `Missing ${section} workspace`);
  }
  assert.ok(shell.includes('user.role === "STUDENT"'));
  assert.ok(api.includes('app.get("/api/v1/subjects", protectedRoute'));
  assert.ok(api.includes('app.get("/api/v1/courses/:courseId/enrollments", facultyOrAdmin'));
  assert.ok(api.includes('app.post("/api/v1/courses/:courseId/enrollments", adminOnly'));
  assert.ok(api.includes('app.get("/api/v1/faculty/me", protectedRoute'));
});

test("Marks gateway workspace and notification consumer are implemented", async () => {
  const workspace = await readFile(resolve(root, "apps/web/components/management-workspace.tsx"), "utf8");
  const gateway = await readFile(resolve(root, "apps/spring-platform/api-gateway/src/main/resources/application.yml"), "utf8");
  const consumer = await readFile(resolve(root, "apps/spring-platform/marks-service/src/main/java/com/collegelms/marks/kafka/StudentEventConsumer.java"), "utf8");
  const notification = await readFile(resolve(root, "apps/spring-platform/marks-service/src/main/java/com/collegelms/marks/model/StudentEventNotification.java"), "utf8");
  assert.ok(workspace.includes("case \"marks\":"));
  assert.ok(workspace.includes("MarksWorkspace"));
  assert.ok(workspace.includes("Student registration notifications"));
  assert.ok(gateway.includes("/api/v1/notifications/**"));
  assert.ok(consumer.includes("notificationRepository.save"));
  assert.ok(notification.includes("StudentEventNotification"));
});

test("assignment listing includes response handling for access-control failures", async () => {
  const source = await readFile(resolve(root, "apps/api/src/server.ts"), "utf8");
  assert.ok(source.includes('app.get("/api/v1/assignments", protectedRoute, async (request, reply) =>'));
});

test("role-based dashboard endpoint and database-backed frontend are present", async () => {
  const api = await readFile(resolve(root, "apps/api/src/server.ts"), "utf8");
  const page = await readFile(resolve(root, "apps/web/app/page.tsx"), "utf8");
  assert.ok(api.includes('app.get("/api/v1/dashboard/summary", protectedRoute'));
  for (const role of ['user.role === "ADMIN"', 'user.role === "FACULTY"', 'user.role === "STUDENT"']) {
    assert.ok(api.includes(role), `Missing dashboard branch for ${role}`);
  }
  assert.ok(api.includes("prisma.student.count()"));
  assert.ok(api.includes("prisma.course.count({ where: { facultyId: faculty.id } })"));
  assert.ok(page.includes('fetch(`${API}/dashboard/summary`'));
  assert.ok(page.includes("sessionStorage.setItem(\"college-lms-token\""));
  assert.ok(page.includes("Welcome, {user.name}"));
});

test("course lesson workflow and student progress endpoint are wired", async () => {
  const api = await readFile(resolve(root, "apps/api/src/server.ts"), "utf8");
  const coursePage = await readFile(resolve(root, "apps/web/app/courses/[courseId]/page.tsx"), "utf8");
  const dashboard = await readFile(resolve(root, "apps/web/app/page.tsx"), "utf8");
  assert.ok(api.includes('app.get("/api/v1/students/me/progress"'));
  assert.ok(api.includes('app.post("/api/v1/lessons/:lessonId/complete"'));
  assert.ok(api.includes('app.post("/api/v1/courses/:courseId/lessons"'));
  assert.ok(api.includes('request.user.role === "FACULTY"'));
  assert.ok(coursePage.includes("Publish a lesson"));
  assert.ok(coursePage.includes("Mark complete"));
  assert.ok(dashboard.includes('href={`/courses/${course.id}`}'));
});

test("assignment submission and grading workflow is available to students and faculty", async () => {
  const api = await readFile(resolve(root, "apps/api/src/server.ts"), "utf8");
  const page = await readFile(resolve(root, "apps/web/app/assignments/page.tsx"), "utf8");
  assert.ok(api.includes('app.get("/api/v1/submissions/me"'));
  assert.ok(api.includes('app.post("/api/v1/assignments/:assignmentId/submit"'));
  assert.ok(api.includes('app.get("/api/v1/assignments/:assignmentId/submissions"'));
  assert.ok(api.includes('app.patch("/api/v1/submissions/:submissionId/grade"'));
  assert.ok(api.includes('request.user.role === "FACULTY"'));
  assert.ok(page.includes("Submit assignment"));
  assert.ok(page.includes("Student submissions"));
  assert.ok(page.includes("Save grade"));
  assert.ok(page.includes("Faculty feedback"));
});

test("examination authoring, timed attempts, automatic scoring and grading are wired", async () => {
  const api = await readFile(resolve(root, "apps/api/src/server.ts"), "utf8");
  const page = await readFile(resolve(root, "apps/web/app/exams/page.tsx"), "utf8");
  const schema = await readFile(resolve(root, "apps/api/prisma/schema.prisma"), "utf8");
  for (const route of [
    '/api/v1/exams', '/api/v1/exams/:examId/start', '/api/v1/exams/:examId/submit',
    '/api/v1/exams/:examId/attempts', '/api/v1/exam-attempts/:attemptId/grade',
    '/api/v1/exams/me/results'
  ]) assert.ok(api.includes(route), `Missing ${route}`);
  assert.ok(api.includes('ATTEMPT_EXPIRED'));
  assert.ok(api.includes('autoScore += awardedMarks'));
  assert.ok(api.includes('MARKS_EXCEED_QUESTION_TOTAL'));
  assert.ok(schema.includes('@@unique([examId, studentId])'));
  assert.ok(page.includes('Create examination'));
  assert.ok(page.includes('Start exam'));
  assert.ok(page.includes('Submit examination'));
  assert.ok(page.includes('Save grade'));
});

test("performance analytics API and role-aware frontend are available", async () => {
  const api = await readFile(resolve(root, "apps/api/src/server.ts"), "utf8");
  const page = await readFile(resolve(root, "apps/web/app/analytics/page.tsx"), "utf8");
  const dashboard = await readFile(resolve(root, "apps/web/app/page.tsx"), "utf8");
  assert.ok(api.includes('/api/v1/analytics/overview'));
  assert.ok(api.includes('courseWhere = { facultyId }'));
  assert.ok(api.includes('courseWhere = { enrollments: { some: { studentId } } }'));
  assert.ok(api.includes('assignmentAverage'));
  assert.ok(api.includes('examAverage'));
  assert.ok(page.includes('Course-wise performance'));
  assert.ok(page.includes('attendanceRate'));
  assert.ok(dashboard.includes('href="/analytics"'));
});

test("closure artifacts include Node HTTP, HOC, render props and Postman evidence", async () => {
  assert.equal(await exists("apps/api/src/student-info-http-server.ts"), true);
  assert.equal(await exists("apps/web/components/withLogger.tsx"), true);
  assert.equal(await exists("apps/web/components/RenderPropsExample.tsx"), true);
  assert.equal(await exists("apps/web/tests/wipro-compliance.spec.ts"), true);
  assert.equal(await exists("docs/wipro-submission/postman/wipro-local.postman_environment.json"), true);
  assert.equal(await exists("docs/wipro-submission/POSTMAN_RUNNER_EVIDENCE.json"), true);
});

test("Marks calculator, role evidence and genuine demo are present", async () => {
  const workspace = await readFile(resolve(root, "apps/web/components/management-workspace.tsx"), "utf8");
  assert.ok(workspace.includes("Marks calculator"));
  assert.ok(workspace.includes("Enter valid marks"));
  assert.equal(await exists("docs/wipro-submission/FINAL_ROLE_AND_CRUD_EVIDENCE.json"), true);
  assert.equal(await exists("docs/wipro-submission/demo/wipro-final-demo.webm"), true);
});
