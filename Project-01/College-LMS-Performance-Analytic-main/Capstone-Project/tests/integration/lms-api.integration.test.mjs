import test from "node:test";
import assert from "node:assert/strict";

const api = process.env.API_BASE_URL || "http://localhost:4000/api/v1";
const unique = Date.now().toString(36).toUpperCase();

async function request(path, { token, method = "GET", body } = {}) {
  const response = await fetch(`${api}${path}`, {
    method,
    headers: {
      ...(body === undefined ? {} : { "Content-Type": "application/json" }),
      ...(token ? { Authorization: `Bearer ${token}` } : {})
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) })
  });
  const data = response.status === 204 ? null : await response.json();
  return { status: response.status, data };
}

async function login(email, password) {
  const result = await request("/auth/login", { method: "POST", body: { email, password } });
  assert.equal(result.status, 200, `Login failed for ${email}`);
  return result.data.accessToken;
}

test("registration, lesson progress persistence, and role-scoped CRUD workflows", async t => {
  const adminEmail = process.env.TEST_ADMIN_EMAIL || "admin@college.test";
  const adminPassword = process.env.TEST_ADMIN_PASSWORD || "Admin@12345";
  const facultyEmail = process.env.TEST_FACULTY_EMAIL || "faculty@college.test";
  const facultyPassword = process.env.TEST_FACULTY_PASSWORD || "Faculty@12345";
  const adminToken = await login(adminEmail, adminPassword);
  const facultyToken = await login(facultyEmail, facultyPassword);
  const departmentsResponse = await request("/departments");
  assert.equal(departmentsResponse.status, 200);
  assert.ok(departmentsResponse.data.length, "Seeded departments are required");
  const departmentId = departmentsResponse.data[0].id;

  const registeredEmail = `qa-${unique.toLowerCase()}@example.test`;
  const registeredRoll = `QA_${unique}`;
  let registeredStudentId;
  let createdStudentId;
  let createdFacultyId;
  let createdCourseId;
  let createdLessonId;
  let createdAssignmentId;
  let createdExamId;

  try {
    await t.test("delete refuses to remove seeded academic records with dependent data", async () => {
      const students = await request("/students?semester=5", { token: adminToken });
      const seededStudent = students.data.find(student => student.rollNumber === "22CS001");
      assert.ok(seededStudent, "The seeded student is required for preservation verification");
      assert.equal((await request(`/students/${seededStudent.id}`, { token: adminToken, method: "DELETE" })).status, 409);

      const courses = await request("/courses", { token: adminToken });
      const seededCourse = courses.data.find(course => course.id === "11111111-1111-4111-8111-111111111111");
      assert.ok(seededCourse, "The seeded course is required for preservation verification");
      assert.equal((await request(`/courses/${seededCourse.id}`, { token: adminToken, method: "DELETE" })).status, 409);
    });

    await t.test("registration validates inputs, creates student profile, and rejects duplicate email", async () => {
      const invalid = await request("/auth/register", {
        method: "POST",
        body: { name: "X", email: "not-an-email", password: "short" }
      });
      assert.equal(invalid.status, 400);

      const registration = await request("/auth/register", {
        method: "POST",
        body: {
          name: "QA Registered Student", email: registeredEmail, password: "QaPassword123",
          rollNumber: registeredRoll, departmentId, semester: 2
        }
      });
      assert.equal(registration.status, 201);
      assert.equal(registration.data.user.role, "STUDENT");
      assert.ok(registration.data.accessToken);
      const created = await request("/students?semester=2", { token: adminToken });
      const row = created.data.find(student => student.rollNumber === registeredRoll);
      assert.ok(row, "New registration must persist Student and User rows");
      registeredStudentId = row.id;

      const duplicate = await request("/auth/register", {
        method: "POST",
        body: {
          name: "Duplicate Student", email: registeredEmail, password: "QaPassword123",
          rollNumber: `DUP_${unique}`, departmentId, semester: 2
        }
      });
      assert.equal(duplicate.status, 409);
    });

    await t.test("student CRUD is admin-only and validates missing records", async () => {
      const created = await request("/students", {
        token: adminToken, method: "POST",
        body: {
          name: "QA Student CRUD", email: `student-crud-${unique}@example.test`,
          password: "QaPassword123", rollNumber: `STCRUD_${unique}`, departmentId, semester: 3
        }
      });
      assert.equal(created.status, 201);
      createdStudentId = created.data.student.id;
      const read = await request(`/students/${createdStudentId}`, { token: adminToken });
      assert.equal(read.status, 200);
      assert.equal(read.data.user.name, "QA Student CRUD");
      const updated = await request(`/students/${createdStudentId}`, {
        token: adminToken, method: "PATCH", body: { semester: 4, name: "QA Student Updated" }
      });
      assert.equal(updated.status, 200);
      assert.equal(updated.data.semester, 4);
      assert.equal(updated.data.user.name, "QA Student Updated");
      const forbidden = await request(`/students/${createdStudentId}`, { token: facultyToken });
      assert.equal(forbidden.status, 403);
      const deletedStudentId = createdStudentId;
      const deleted = await request(`/students/${deletedStudentId}`, { token: adminToken, method: "DELETE" });
      assert.equal(deleted.status, 204);
      createdStudentId = undefined;
      assert.equal((await request(`/students/${deletedStudentId}`, { token: adminToken })).status, 404);
    });

    await t.test("faculty CRUD is admin-only", async () => {
      const created = await request("/faculty", {
        token: adminToken, method: "POST",
        body: {
          name: "QA Faculty CRUD", email: `faculty-crud-${unique}@example.test`,
          password: "QaPassword123", employeeId: `FCRUD_${unique}`, departmentId
        }
      });
      assert.equal(created.status, 201);
      createdFacultyId = created.data.faculty.id;
      assert.equal((await request(`/faculty/${createdFacultyId}`, { token: adminToken })).status, 200);
      const updated = await request(`/faculty/${createdFacultyId}`, {
        token: adminToken, method: "PATCH", body: { name: "QA Faculty Updated" }
      });
      assert.equal(updated.status, 200);
      assert.equal(updated.data.user.name, "QA Faculty Updated");
      assert.equal((await request(`/faculty/${createdFacultyId}`, { token: adminToken, method: "DELETE" })).status, 204);
      createdFacultyId = undefined;
    });

    await t.test("course, lesson, assignment, and examination CRUD honors faculty ownership", async () => {
      const facultyCourses = await request("/courses", { token: facultyToken });
      assert.equal(facultyCourses.status, 200);
      assert.ok(facultyCourses.data.length, "A faculty-owned course is required to select a valid subject");
      const subjectId = facultyCourses.data[0].subjectId || facultyCourses.data[0].subject.id;

      const courseCreate = await request("/courses", {
        token: facultyToken, method: "POST",
        body: { title: `QA Course ${unique}`, description: "Integration test fixture", subjectId, facultyId: facultyCourses.data[0].facultyId }
      });
      assert.equal(courseCreate.status, 201);
      createdCourseId = courseCreate.data.id;
      assert.equal((await request(`/courses/${createdCourseId}`, { token: facultyToken })).status, 200);
      const courseUpdate = await request(`/courses/${createdCourseId}`, {
        token: facultyToken, method: "PATCH", body: { title: `QA Course Updated ${unique}` }
      });
      assert.equal(courseUpdate.status, 200);
      assert.equal(courseUpdate.data.title, `QA Course Updated ${unique}`);

      const lessonCreate = await request(`/courses/${createdCourseId}/lessons`, {
        token: facultyToken, method: "POST",
        body: { title: "QA lesson", content: "Lesson CRUD verification", sequence: 1, isPublished: true }
      });
      assert.equal(lessonCreate.status, 201);
      createdLessonId = lessonCreate.data.id;
      assert.equal((await request(`/lessons/${createdLessonId}`, { token: facultyToken })).status, 200);
      assert.equal((await request(`/lessons/${createdLessonId}`, {
        token: facultyToken, method: "PATCH", body: { title: "QA lesson updated" }
      })).status, 200);
      assert.equal((await request(`/lessons/${createdLessonId}`, { token: facultyToken, method: "DELETE" })).status, 204);
      createdLessonId = undefined;

      const assignmentCreate = await request("/assignments", {
        token: facultyToken, method: "POST",
        body: {
          courseId: createdCourseId, title: "QA assignment", description: "CRUD verification",
          dueDate: new Date(Date.now() + 7 * 86400000).toISOString(), totalMarks: 20
        }
      });
      assert.equal(assignmentCreate.status, 201);
      createdAssignmentId = assignmentCreate.data.id;
      assert.equal((await request(`/assignments/${createdAssignmentId}`, { token: facultyToken })).status, 200);
      assert.equal((await request(`/assignments/${createdAssignmentId}`, {
        token: facultyToken, method: "PATCH", body: { totalMarks: 25 }
      })).status, 200);
      assert.equal((await request(`/assignments/${createdAssignmentId}`, { token: facultyToken, method: "DELETE" })).status, 204);
      createdAssignmentId = undefined;

      const examCreate = await request("/exams", {
        token: facultyToken, method: "POST",
        body: {
          courseId: createdCourseId, title: "QA examination", durationMin: 20, isPublished: false,
          questions: [{
            questionText: "QA test question", questionType: "MCQ", options: ["A", "B"],
            correctAnswer: "A", marks: 2
          }]
        }
      });
      assert.equal(examCreate.status, 201);
      createdExamId = examCreate.data.id;
      assert.equal((await request(`/exams/${createdExamId}`, { token: facultyToken })).status, 200);
      const examUpdate = await request(`/exams/${createdExamId}`, {
        token: facultyToken, method: "PATCH", body: { title: "QA examination updated" }
      });
      assert.equal(examUpdate.status, 200);
      assert.equal(examUpdate.data.title, "QA examination updated");
      assert.equal((await request(`/exams/${createdExamId}`, { token: facultyToken, method: "DELETE" })).status, 204);
      createdExamId = undefined;

      assert.equal((await request(`/courses/${createdCourseId}`, { token: facultyToken, method: "DELETE" })).status, 204);
      createdCourseId = undefined;
    });

    await t.test("lesson completion persists and survives a fresh progress read", async () => {
      const studentToken = await login("student@college.test", "Student@12345");
      const enrollments = await request("/courses/mine", { token: studentToken });
      assert.equal(enrollments.status, 200);
      const course = enrollments.data[0]?.course;
      assert.ok(course, "Seeded student enrollment is required");
      const lessons = await request(`/courses/${course.id}/lessons`, { token: studentToken });
      assert.equal(lessons.status, 200);
      assert.ok(lessons.data.length);
      const lessonId = lessons.data[0].id;
      const completed = await request(`/lessons/${lessonId}/complete`, {
        token: studentToken, method: "POST", body: {}
      });
      assert.equal(completed.status, 200);
      assert.ok(completed.data.completedAt);
      const progressAfterRefresh = await request("/students/me/progress", { token: studentToken });
      assert.equal(progressAfterRefresh.status, 200);
      assert.ok(progressAfterRefresh.data.some(item => item.lessonId === lessonId && item.completedAt));
    });
  } finally {
    if (createdExamId) assert.equal((await request(`/exams/${createdExamId}`, { token: facultyToken, method: "DELETE" })).status, 204);
    if (createdAssignmentId) assert.equal((await request(`/assignments/${createdAssignmentId}`, { token: facultyToken, method: "DELETE" })).status, 204);
    if (createdLessonId) assert.equal((await request(`/lessons/${createdLessonId}`, { token: facultyToken, method: "DELETE" })).status, 204);
    if (createdCourseId) assert.equal((await request(`/courses/${createdCourseId}`, { token: facultyToken, method: "DELETE" })).status, 204);
    if (createdFacultyId) assert.equal((await request(`/faculty/${createdFacultyId}`, { token: adminToken, method: "DELETE" })).status, 204);
    if (createdStudentId) assert.equal((await request(`/students/${createdStudentId}`, { token: adminToken, method: "DELETE" })).status, 204);
    if (registeredStudentId) assert.equal((await request(`/students/${registeredStudentId}`, { token: adminToken, method: "DELETE" })).status, 204);
  }
});
