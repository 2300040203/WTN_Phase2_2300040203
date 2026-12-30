import test from "node:test";
import assert from "node:assert/strict";

const api = process.env.API_BASE_URL || "http://localhost:4000/api/v1";
const suffix = Date.now().toString(36).toUpperCase();

async function request(path, { token, method = "GET", body } = {}) {
  const response = await fetch(`${api}${path}`, {
    method,
    headers: {
      ...(body === undefined ? {} : { "Content-Type": "application/json" }),
      ...(token ? { Authorization: `Bearer ${token}` } : {})
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) })
  });
  return { status: response.status, data: response.status === 204 ? null : await response.json() };
}

async function login(email, password) {
  const result = await request("/auth/login", { method: "POST", body: { email, password } });
  assert.equal(result.status, 200);
  return result.data.accessToken;
}

test("management APIs provide role-scoped course roster operations and full lesson plans", async () => {
  const adminToken = await login("admin@college.test", "Admin@12345");
  const facultyToken = await login("faculty@college.test", "Faculty@12345");
  const studentToken = await login("student@college.test", "Student@12345");
  const testStudentEmail = `roster-${suffix.toLowerCase()}@example.test`;
  const departments = await request("/departments");
  const subjects = await request("/subjects", { token: adminToken });
  const facultyProfile = await request("/faculty/me", { token: facultyToken });
  assert.equal(subjects.status, 200);
  assert.ok(subjects.data.length);
  assert.equal(facultyProfile.status, 200);

  let studentId;
  let testStudentToken;
  let courseId;
  let lessonId;
  try {
    const student = await request("/students", {
      token: adminToken, method: "POST",
      body: {
        name: "QA Roster Student", email: testStudentEmail,
        password: "QaPassword123", rollNumber: `ROSTER_${suffix}`,
        departmentId: departments.data[0].id, semester: 2
      }
    });
    assert.equal(student.status, 201);
    studentId = student.data.student.id;
    testStudentToken = await login(testStudentEmail, "QaPassword123");

    const course = await request("/courses", {
      token: adminToken, method: "POST",
      body: {
        title: `QA Roster Course ${suffix}`, description: "Enrollment management integration fixture",
        subjectId: subjects.data[0].id, facultyId: facultyProfile.data.id
      }
    });
    assert.equal(course.status, 201);
    courseId = course.data.id;

    const createdLesson = await request(`/courses/${courseId}/lessons`, {
      token: facultyToken, method: "POST",
      body: { title: "QA unpublished lesson", content: "Draft course content", sequence: 1, isPublished: false }
    });
    assert.equal(createdLesson.status, 201);
    lessonId = createdLesson.data.id;
    const facultyLessons = await request(`/courses/${courseId}/lessons`, { token: facultyToken });
    assert.equal(facultyLessons.status, 200);
    assert.ok(facultyLessons.data.some(lesson => lesson.id === lessonId && !lesson.isPublished));
    const studentLessonsBeforeEnrollment = await request(`/courses/${courseId}/lessons`, { token: testStudentToken });
    assert.equal(studentLessonsBeforeEnrollment.status, 403);

    const initialRoster = await request(`/courses/${courseId}/enrollments`, { token: adminToken });
    assert.equal(initialRoster.status, 200);
    assert.equal(initialRoster.data.length, 0);
    assert.equal((await request(`/courses/${courseId}/enrollments`, { token: studentToken })).status, 403);
    assert.equal((await request(`/courses/${courseId}/enrollments`, { token: facultyToken })).status, 200);
    assert.equal((await request(`/courses/${courseId}/enrollments`, { token: facultyToken, method: "POST", body: { studentId } })).status, 403);

    const enrolled = await request(`/courses/${courseId}/enrollments`, { token: adminToken, method: "POST", body: { studentId } });
    assert.equal(enrolled.status, 201);
    assert.equal((await request(`/courses/${courseId}/enrollments`, { token: adminToken, method: "POST", body: { studentId } })).status, 409);
    const roster = await request(`/courses/${courseId}/enrollments`, { token: adminToken });
    assert.equal(roster.data.length, 1);
    assert.equal(roster.data[0].student.id, studentId);
    assert.deepEqual((await request(`/courses/${courseId}/lessons`, { token: testStudentToken })).data, []);

    assert.equal((await request(`/lessons/${lessonId}`, { token: facultyToken, method: "PATCH", body: { isPublished: true } })).status, 200);
    const publishedLessons = await request(`/courses/${courseId}/lessons`, { token: testStudentToken });
    assert.equal(publishedLessons.data.length, 1);
    assert.equal(publishedLessons.data[0].id, lessonId);

    assert.equal((await request(`/courses/${courseId}/enrollments/${studentId}`, { token: adminToken, method: "DELETE" })).status, 204);
    assert.equal((await request(`/courses/${courseId}/enrollments`, { token: adminToken })).data.length, 0);
    assert.equal((await request(`/lessons/${lessonId}`, { token: facultyToken, method: "DELETE" })).status, 204);
    lessonId = undefined;
    assert.equal((await request(`/courses/${courseId}`, { token: adminToken, method: "DELETE" })).status, 204);
    courseId = undefined;
    assert.equal((await request(`/students/${studentId}`, { token: adminToken, method: "DELETE" })).status, 204);
    studentId = undefined;
  } finally {
    if (courseId && studentId) await request(`/courses/${courseId}/enrollments/${studentId}`, { token: adminToken, method: "DELETE" });
    if (lessonId) await request(`/lessons/${lessonId}`, { token: facultyToken, method: "DELETE" });
    if (courseId) await request(`/courses/${courseId}`, { token: adminToken, method: "DELETE" });
    if (studentId) await request(`/students/${studentId}`, { token: adminToken, method: "DELETE" });
  }
});
