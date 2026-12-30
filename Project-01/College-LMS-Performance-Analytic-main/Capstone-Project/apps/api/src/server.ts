import "dotenv/config";
import Fastify, { FastifyReply, FastifyRequest } from "fastify";
import cors from "@fastify/cors";
import helmet from "@fastify/helmet";
import jwt from "@fastify/jwt";
import { Prisma, PrismaClient } from "@prisma/client";
import argon2 from "argon2";
import { z } from "zod";

const app = Fastify({ logger: true });
const prisma = new PrismaClient();
const port = Number(process.env.API_PORT || 4000);
const accessSecret = process.env.JWT_ACCESS_SECRET;
if (!accessSecret || accessSecret.length < 32) {
  throw new Error("JWT_ACCESS_SECRET must be set and contain at least 32 characters.");
}

type SessionUser = { id: string; email: string; role: string; name: string; studentId?: string };
declare module "@fastify/jwt" {
  interface FastifyJWT {
    user: SessionUser;
    payload: SessionUser;
  }
}
declare module "fastify" {
  interface FastifyInstance {
    authenticate: (request: FastifyRequest, reply: FastifyReply) => Promise<void>;
  }
}

await app.register(helmet);
await app.register(cors, { origin: process.env.WEB_ORIGIN || "http://localhost:3000" });
await app.register(jwt, { secret: accessSecret });

app.decorate("authenticate", async (request: FastifyRequest, reply: FastifyReply) => {
  try { await request.jwtVerify(); }
  catch { return reply.code(401).send({ error: "UNAUTHORIZED", message: "Please sign in." }); }
});

function allowRoles(...roles: string[]) {
  return async (request: FastifyRequest, reply: FastifyReply) => {
    if (!roles.includes(request.user.role)) {
      return reply.code(403).send({ error: "FORBIDDEN", message: "You do not have permission to perform this action." });
    }
  };
}
function isUniqueConstraintError(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";
}
function isForeignKeyConstraintError(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2003";
}
const protectedRoute = { preHandler: [app.authenticate] };
const facultyOrAdmin = { preHandler: [app.authenticate, allowRoles("ADMIN", "FACULTY")] };
const adminOnly = { preHandler: [app.authenticate, allowRoles("ADMIN")] };

app.get("/api/v1/health", async () => ({
  status: "ok", service: "college-lms-api", timestamp: new Date().toISOString()
}));

const loginSchema = z.object({
  email: z.string().email().max(254),
  password: z.string().min(8).max(128)
});
app.post("/api/v1/auth/login", async (request, reply) => {
  const parsed = loginSchema.safeParse(request.body);
  if (!parsed.success) return reply.code(400).send({ error: "VALIDATION_ERROR", details: parsed.error.flatten() });
  const user = await prisma.user.findUnique({
    where: { email: parsed.data.email.toLowerCase() },
    include: { roles: { include: { role: true } }, student: { select: { id: true } } }
  });
  if (!user || !user.isActive) return reply.code(401).send({ error: "INVALID_CREDENTIALS" });
  let valid = false;
  try { valid = await argon2.verify(user.passwordHash, parsed.data.password); } catch { valid = false; }
  if (!valid) return reply.code(401).send({ error: "INVALID_CREDENTIALS" });
  const role = user.roles[0]?.role.name || "STUDENT";
  const sessionUser: SessionUser = {
    id: user.id,
    email: user.email,
    role,
    name: user.name,
    ...(role === "STUDENT" && user.student ? { studentId: user.student.id } : {})
  };
  const accessToken = app.jwt.sign(sessionUser, { expiresIn: "20m" });
  return { accessToken, tokenType: "Bearer", expiresIn: 1200, user: sessionUser };
});

const registrationSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(254),
  password: z.string().min(8).max(128),
  rollNumber: z.string().trim().min(2).max(32).regex(/^[A-Za-z0-9_-]+$/),
  departmentId: z.string().uuid(),
  semester: z.number().int().min(1).max(12),
  admissionYear: z.number().int().min(1900).max(new Date().getFullYear() + 1).optional()
});
app.post("/api/v1/auth/register", async (request, reply) => {
  const parsed = registrationSchema.safeParse(request.body);
  if (!parsed.success) return reply.code(400).send({ error: "VALIDATION_ERROR", details: parsed.error.flatten() });
  const email = parsed.data.email.toLowerCase();
  const rollNumber = parsed.data.rollNumber.toUpperCase();
  const department = await prisma.department.findUnique({ where: { id: parsed.data.departmentId }, select: { id: true } });
  if (!department) return reply.code(400).send({ error: "INVALID_DEPARTMENT" });
  const studentRole = await prisma.role.upsert({ where: { name: "STUDENT" }, update: {}, create: { name: "STUDENT" } });
  try {
    const passwordHash = await argon2.hash(parsed.data.password, { type: argon2.argon2id });
    const user = await prisma.user.create({
      data: {
        name: parsed.data.name,
        email,
        passwordHash,
        roles: { create: { roleId: studentRole.id } },
        student: {
          create: {
            rollNumber,
            departmentId: department.id,
            semester: parsed.data.semester,
            admissionYear: parsed.data.admissionYear
          }
        }
      },
      include: { student: { select: { id: true } } }
    });
    const sessionUser: SessionUser = {
      id: user.id,
      email: user.email,
      role: "STUDENT",
      name: user.name,
      studentId: user.student?.id
    };
    return reply.code(201).send({
      accessToken: app.jwt.sign(sessionUser, { expiresIn: "20m" }),
      tokenType: "Bearer",
      expiresIn: 1200,
      user: sessionUser
    });
  } catch (error) {
    if (isUniqueConstraintError(error)) return reply.code(409).send({ error: "EMAIL_OR_ROLL_NUMBER_EXISTS" });
    throw error;
  }
});


app.get("/api/v1/dashboard/summary", protectedRoute, async (request, reply) => {
  const user = request.user;
  if (user.role === "ADMIN") {
    const [students, faculty, courses, assignments, departments, submissions] = await Promise.all([
      prisma.student.count(),
      prisma.faculty.count(),
      prisma.course.count(),
      prisma.assignment.count(),
      prisma.department.count(),
      prisma.submission.count({ where: { marks: null } })
    ]);
    const recentCourses = await prisma.course.findMany({
      take: 5, orderBy: { createdAt: "desc" },
      include: { subject: { select: { code: true, name: true } }, faculty: { include: { user: { select: { name: true } } } }, _count: { select: { enrollments: true } } }
    });
    return { role: user.role, metrics: { students, faculty, courses, assignments, departments, pendingReviews: submissions }, recentCourses };
  }

  if (user.role === "FACULTY") {
    const faculty = await prisma.faculty.findUnique({ where: { userId: user.id } });
    if (!faculty) return reply.code(403).send({ error: "FACULTY_PROFILE_REQUIRED" });
    const [courses, assignments, students, pendingReviews] = await Promise.all([
      prisma.course.count({ where: { facultyId: faculty.id } }),
      prisma.assignment.count({ where: { course: { facultyId: faculty.id } } }),
      prisma.enrollment.count({ where: { course: { facultyId: faculty.id } } }),
      prisma.submission.count({ where: { marks: null, assignment: { course: { facultyId: faculty.id } } } })
    ]);
    const courseList = await prisma.course.findMany({
      where: { facultyId: faculty.id }, take: 6, orderBy: { createdAt: "desc" },
      include: { subject: { select: { code: true, name: true } }, _count: { select: { enrollments: true, assignments: true, lessons: true } } }
    });
    return { role: user.role, metrics: { courses, assignments, students, pendingReviews }, courses: courseList };
  }

  const student = await prisma.student.findUnique({ where: { userId: user.id } });
  if (!student) return reply.code(403).send({ error: "STUDENT_PROFILE_REQUIRED" });
  const [enrollments, assignments, completedLessons, totalLessons, attendance, upcoming] = await Promise.all([
    prisma.enrollment.findMany({ where: { studentId: student.id }, include: { course: { include: { subject: { select: { code: true, name: true } }, faculty: { include: { user: { select: { name: true } } } }, lessons: { where: { isPublished: true }, select: { id: true, progress: { where: { studentId: student.id, completedAt: { not: null } }, select: { id: true } } } } } } }, orderBy: { enrolledAt: "desc" } }),
    prisma.assignment.count({ where: { course: { enrollments: { some: { studentId: student.id } } } } }),
    prisma.learningProgress.count({ where: { studentId: student.id, completedAt: { not: null } } }),
    prisma.lesson.count({ where: { isPublished: true, course: { enrollments: { some: { studentId: student.id } } } } }),
    prisma.attendanceRecord.findMany({ where: { studentId: student.id }, select: { status: true } }),
    prisma.assignment.findMany({ where: { dueDate: { gte: new Date() }, course: { enrollments: { some: { studentId: student.id } } } }, take: 5, orderBy: { dueDate: "asc" }, include: { course: { select: { title: true } } } })
  ]);
  const present = attendance.filter(a => a.status === "PRESENT" || a.status === "LATE").length;
  const attendanceRate = attendance.length ? Math.round((present / attendance.length) * 100) : 0;
  const progress = totalLessons ? Math.round((completedLessons / totalLessons) * 100) : 0;
  return {
    role: user.role,
    profile: { name: user.name, rollNumber: student.rollNumber, semester: student.semester, department: student.departmentId },
    metrics: { courses: enrollments.length, assignments, completedLessons, totalLessons, progress, attendanceRate },
    courses: enrollments.map(({ course }) => ({ id: course.id, title: course.title, code: course.subject.code, subject: course.subject.name, faculty: course.faculty.user.name, completed: course.lessons.filter(lesson => lesson.progress.length > 0).length, totalLessons: course.lessons.length })),
    upcomingAssignments: upcoming
  };
});


// Role-aware academic performance analytics. All datasets are scoped to the signed-in user's access.
app.get("/api/v1/analytics/overview", protectedRoute, async (request, reply) => {
  let studentId: string | undefined;
  let facultyId: string | undefined;
  let courseWhere: any = {};
  if (request.user.role === "STUDENT") {
    const student = await prisma.student.findUnique({ where: { userId: request.user.id } });
    if (!student) return reply.code(403).send({ error: "STUDENT_PROFILE_REQUIRED" });
    studentId = student.id;
    courseWhere = { enrollments: { some: { studentId } } };
  } else if (request.user.role === "FACULTY") {
    const faculty = await prisma.faculty.findUnique({ where: { userId: request.user.id } });
    if (!faculty) return reply.code(403).send({ error: "FACULTY_PROFILE_REQUIRED" });
    facultyId = faculty.id;
    courseWhere = { facultyId };
  } else if (request.user.role !== "ADMIN") {
    return reply.code(403).send({ error: "FORBIDDEN" });
  }

  const courses = await prisma.course.findMany({
    where: courseWhere,
    include: {
      subject: { select: { code: true, name: true, credits: true } },
      enrollments: { select: { studentId: true } },
      lessons: { where: { isPublished: true }, select: { id: true, progress: { where: { completedAt: { not: null }, ...(studentId ? { studentId } : {}) }, select: { studentId: true } } } },
      assignments: { include: { submissions: { where: { marks: { not: null }, ...(studentId ? { studentId } : {}) }, select: { studentId: true, marks: true, assignment: { select: { totalMarks: true } } } } } },
      exams: { include: { attempts: { where: { submittedAt: { not: null }, ...(studentId ? { studentId } : {}) }, select: { studentId: true, score: true } } } },
      sessions: { include: { records: { where: studentId ? { studentId } : {}, select: { studentId: true, status: true } } } }
    },
    orderBy: { title: "asc" }
  });

  const coursePerformance = courses.map(course => {
    const lessonProgress = course.lessons.flatMap(lesson => lesson.progress);
    const gradedAssignments = course.assignments.flatMap(assignment => assignment.submissions.map(sub => ({
      studentId: sub.studentId, percent: assignment.totalMarks > 0 ? (Number(sub.marks) / assignment.totalMarks) * 100 : 0
    })));
    const examScores = course.exams.flatMap(exam => exam.attempts.filter(attempt => attempt.score !== null).map(attempt => ({
      studentId: attempt.studentId, percent: exam.totalMarks > 0 ? (Number(attempt.score) / exam.totalMarks) * 100 : 0
    })));
    const attendanceRecords = course.sessions.flatMap(session => session.records);
    const presentCount = attendanceRecords.filter(record => ["PRESENT", "LATE"].includes(record.status)).length;
    const assessmentValues = [...gradedAssignments, ...examScores].map(item => item.percent);
    const byStudent = studentId ? {
      assignmentAverage: gradedAssignments.length ? Math.round(gradedAssignments.reduce((s, x) => s + x.percent, 0) / gradedAssignments.length) : null,
      examAverage: examScores.length ? Math.round(examScores.reduce((s, x) => s + x.percent, 0) / examScores.length) : null
    } : undefined;
    return {
      courseId: course.id, courseTitle: course.title, subjectCode: course.subject.code, subjectName: course.subject.name,
      credits: course.subject.credits, students: course.enrollments.length,
      lessonCompletionRate: course.lessons.length ? Math.round((lessonProgress.length / (course.lessons.length * (studentId ? 1 : Math.max(course.enrollments.length, 1)))) * 100) : 0,
      attendanceRate: attendanceRecords.length ? Math.round((presentCount / attendanceRecords.length) * 100) : 0,
      assignmentAverage: gradedAssignments.length ? Math.round(gradedAssignments.reduce((s, x) => s + x.percent, 0) / gradedAssignments.length) : null,
      examAverage: examScores.length ? Math.round(examScores.reduce((s, x) => s + x.percent, 0) / examScores.length) : null,
      assessmentAverage: assessmentValues.length ? Math.round(assessmentValues.reduce((s, x) => s + x, 0) / assessmentValues.length) : null,
      ...(byStudent || {})
    };
  });

  const allAssessment = coursePerformance.flatMap(course => [course.assignmentAverage, course.examAverage].filter((v): v is number => v !== null));
  const allAttendance = courses.flatMap(course => course.sessions.flatMap(session => session.records));
  const totalStudents = studentId ? 1 : courses.reduce((sum, course) => sum + course.enrollments.length, 0);
  const totalLessons = courses.reduce((sum, course) => sum + course.lessons.length, 0);
  const completedLessons = courses.reduce((sum, course) => sum + course.lessons.reduce((n, lesson) => n + lesson.progress.length, 0), 0);
  return {
    role: request.user.role,
    metrics: {
      courses: courses.length, students: request.user.role === "STUDENT" ? 1 : totalStudents,
      attendanceRate: allAttendance.length ? Math.round((allAttendance.filter(record => ["PRESENT", "LATE"].includes(record.status)).length / allAttendance.length) * 100) : 0,
      assessmentAverage: allAssessment.length ? Math.round(allAssessment.reduce((sum, value) => sum + value, 0) / allAssessment.length) : null,
      lessonCompletionRate: totalLessons ? Math.round((completedLessons / (totalLessons * (studentId ? 1 : Math.max(totalStudents, 1)))) * 100) : 0
    },
    coursePerformance
  };
});

app.get("/api/v1/users/me", protectedRoute, async (request) => {
  const user = request.user;
  return { id: user.id, name: user.name, email: user.email, role: user.role };
});

app.get("/api/v1/departments", async () =>
  prisma.department.findMany({ orderBy: { name: "asc" } })
);

app.get("/api/v1/subjects", protectedRoute, async () =>
  prisma.subject.findMany({
    include: { department: true },
    orderBy: { code: "asc" }
  })
);

app.post("/api/v1/departments", adminOnly, async (request, reply) => {
  const schema = z.object({ name: z.string().min(2).max(100), code: z.string().min(2).max(12).regex(/^[A-Za-z0-9_-]+$/) });
  const parsed = schema.safeParse(request.body);
  if (!parsed.success) return reply.code(400).send({ error: "VALIDATION_ERROR", details: parsed.error.flatten() });
  try { return reply.code(201).send(await prisma.department.create({ data: { ...parsed.data, code: parsed.data.code.toUpperCase() } })); }
  catch { return reply.code(409).send({ error: "DEPARTMENT_EXISTS" }); }
});

app.get("/api/v1/students", adminOnly, async (request) => {
  const query = z.object({ departmentId: z.string().uuid().optional(), semester: z.coerce.number().int().min(1).max(12).optional() }).parse(request.query);
  return prisma.student.findMany({
    where: { departmentId: query.departmentId, semester: query.semester },
    include: { user: { select: { id: true, name: true, email: true, isActive: true } }, department: true },
    orderBy: { rollNumber: "asc" }
  });
});

app.get("/api/v1/students/:studentId", adminOnly, async (request, reply) => {
  const params = z.object({ studentId: z.string().uuid() }).safeParse(request.params);
  if (!params.success) return reply.code(400).send({ error: "INVALID_STUDENT_ID" });
  const student = await prisma.student.findUnique({
    where: { id: params.data.studentId },
    include: { user: { select: { id: true, name: true, email: true, isActive: true } }, department: true }
  });
  if (!student) return reply.code(404).send({ error: "STUDENT_NOT_FOUND" });
  return student;
});

app.post("/api/v1/students", adminOnly, async (request, reply) => {
  const body = registrationSchema.safeParse(request.body);
  if (!body.success) return reply.code(400).send({ error: "VALIDATION_ERROR", details: body.error.flatten() });
  const department = await prisma.department.findUnique({ where: { id: body.data.departmentId }, select: { id: true } });
  if (!department) return reply.code(400).send({ error: "INVALID_DEPARTMENT" });
  const role = await prisma.role.upsert({ where: { name: "STUDENT" }, update: {}, create: { name: "STUDENT" } });
  try {
    return reply.code(201).send(await prisma.user.create({
      data: {
        name: body.data.name,
        email: body.data.email.toLowerCase(),
        passwordHash: await argon2.hash(body.data.password, { type: argon2.argon2id }),
        roles: { create: { roleId: role.id } },
        student: { create: {
          rollNumber: body.data.rollNumber.toUpperCase(),
          departmentId: department.id,
          semester: body.data.semester,
          admissionYear: body.data.admissionYear
        } }
      },
      select: { id: true, name: true, email: true, student: true }
    }));
  } catch (error) {
    if (isUniqueConstraintError(error)) return reply.code(409).send({ error: "EMAIL_OR_ROLL_NUMBER_EXISTS" });
    throw error;
  }
});

app.patch("/api/v1/students/:studentId", adminOnly, async (request, reply) => {
  const params = z.object({ studentId: z.string().uuid() }).safeParse(request.params);
  const body = z.object({
    name: z.string().trim().min(2).max(100).optional(),
    email: z.string().trim().email().max(254).optional(),
    isActive: z.boolean().optional(),
    rollNumber: z.string().trim().min(2).max(32).regex(/^[A-Za-z0-9_-]+$/).optional(),
    departmentId: z.string().uuid().optional(),
    semester: z.number().int().min(1).max(12).optional(),
    admissionYear: z.number().int().min(1900).max(new Date().getFullYear() + 1).nullable().optional()
  }).refine(value => Object.keys(value).length > 0).safeParse(request.body);
  if (!params.success || !body.success) return reply.code(400).send({ error: "VALIDATION_ERROR" });
  const student = await prisma.student.findUnique({ where: { id: params.data.studentId }, select: { id: true, userId: true } });
  if (!student) return reply.code(404).send({ error: "STUDENT_NOT_FOUND" });
  if (body.data.departmentId && !(await prisma.department.findUnique({ where: { id: body.data.departmentId }, select: { id: true } }))) {
    return reply.code(400).send({ error: "INVALID_DEPARTMENT" });
  }
  try {
    return await prisma.$transaction(async tx => {
      const { name, email, isActive, ...profile } = body.data;
      if (name !== undefined || email !== undefined || isActive !== undefined) {
        await tx.user.update({
          where: { id: student.userId },
          data: { name, email: email?.toLowerCase(), isActive }
        });
      }
      return tx.student.update({
        where: { id: student.id },
        data: { ...profile, rollNumber: profile.rollNumber?.toUpperCase() },
        include: { user: { select: { id: true, name: true, email: true, isActive: true } }, department: true }
      });
    });
  } catch (error) {
    if (isUniqueConstraintError(error)) return reply.code(409).send({ error: "EMAIL_OR_ROLL_NUMBER_EXISTS" });
    throw error;
  }
});

app.delete("/api/v1/students/:studentId", adminOnly, async (request, reply) => {
  const params = z.object({ studentId: z.string().uuid() }).safeParse(request.params);
  if (!params.success) return reply.code(400).send({ error: "INVALID_STUDENT_ID" });
  const student = await prisma.student.findUnique({
    where: { id: params.data.studentId },
    include: {
      _count: { select: { enrollments: true, submissions: true, attempts: true, attendance: true, progress: true } },
      user: { include: { _count: { select: { notifications: true, conversations: true } } } }
    }
  });
  if (!student) return reply.code(404).send({ error: "STUDENT_NOT_FOUND" });
  if (Object.values(student._count).some(count => count > 0) || Object.values(student.user._count).some(count => count > 0)) {
    return reply.code(409).send({ error: "STUDENT_HAS_RELATED_RECORDS" });
  }
  await prisma.user.delete({ where: { id: student.userId } });
  return reply.code(204).send();
});

app.get("/api/v1/faculty", adminOnly, async () =>
  prisma.faculty.findMany({ include: { user: { select: { name: true, email: true } }, department: true }, orderBy: { employeeId: "asc" } })
);

app.get("/api/v1/faculty/me", protectedRoute, async (request, reply) => {
  if (request.user.role !== "FACULTY") return reply.code(403).send({ error: "FACULTY_ONLY" });
  const faculty = await prisma.faculty.findUnique({
    where: { userId: request.user.id },
    include: { user: { select: { id: true, name: true, email: true, isActive: true } }, department: true }
  });
  if (!faculty) return reply.code(404).send({ error: "FACULTY_PROFILE_REQUIRED" });
  return faculty;
});

app.get("/api/v1/faculty/:facultyId", adminOnly, async (request, reply) => {
  const params = z.object({ facultyId: z.string().uuid() }).safeParse(request.params);
  if (!params.success) return reply.code(400).send({ error: "INVALID_FACULTY_ID" });
  const faculty = await prisma.faculty.findUnique({
    where: { id: params.data.facultyId },
    include: { user: { select: { id: true, name: true, email: true, isActive: true } }, department: true }
  });
  if (!faculty) return reply.code(404).send({ error: "FACULTY_NOT_FOUND" });
  return faculty;
});

app.post("/api/v1/faculty", adminOnly, async (request, reply) => {
  const body = z.object({
    name: z.string().trim().min(2).max(100), email: z.string().trim().email().max(254),
    password: z.string().min(8).max(128), employeeId: z.string().trim().min(2).max(32).regex(/^[A-Za-z0-9_-]+$/),
    departmentId: z.string().uuid()
  }).safeParse(request.body);
  if (!body.success) return reply.code(400).send({ error: "VALIDATION_ERROR", details: body.error.flatten() });
  if (!(await prisma.department.findUnique({ where: { id: body.data.departmentId }, select: { id: true } }))) {
    return reply.code(400).send({ error: "INVALID_DEPARTMENT" });
  }
  const role = await prisma.role.upsert({ where: { name: "FACULTY" }, update: {}, create: { name: "FACULTY" } });
  try {
    return reply.code(201).send(await prisma.user.create({
      data: {
        name: body.data.name,
        email: body.data.email.toLowerCase(),
        passwordHash: await argon2.hash(body.data.password, { type: argon2.argon2id }),
        roles: { create: { roleId: role.id } },
        faculty: { create: { employeeId: body.data.employeeId.toUpperCase(), departmentId: body.data.departmentId } }
      },
      select: { id: true, name: true, email: true, faculty: true }
    }));
  } catch (error) {
    if (isUniqueConstraintError(error)) return reply.code(409).send({ error: "EMAIL_OR_EMPLOYEE_ID_EXISTS" });
    throw error;
  }
});

app.patch("/api/v1/faculty/:facultyId", adminOnly, async (request, reply) => {
  const params = z.object({ facultyId: z.string().uuid() }).safeParse(request.params);
  const body = z.object({
    name: z.string().trim().min(2).max(100).optional(),
    email: z.string().trim().email().max(254).optional(),
    isActive: z.boolean().optional(),
    employeeId: z.string().trim().min(2).max(32).regex(/^[A-Za-z0-9_-]+$/).optional(),
    departmentId: z.string().uuid().optional()
  }).refine(value => Object.keys(value).length > 0).safeParse(request.body);
  if (!params.success || !body.success) return reply.code(400).send({ error: "VALIDATION_ERROR" });
  const faculty = await prisma.faculty.findUnique({ where: { id: params.data.facultyId }, select: { id: true, userId: true } });
  if (!faculty) return reply.code(404).send({ error: "FACULTY_NOT_FOUND" });
  if (body.data.departmentId && !(await prisma.department.findUnique({ where: { id: body.data.departmentId }, select: { id: true } }))) {
    return reply.code(400).send({ error: "INVALID_DEPARTMENT" });
  }
  try {
    return await prisma.$transaction(async tx => {
      const { name, email, isActive, ...profile } = body.data;
      if (name !== undefined || email !== undefined || isActive !== undefined) {
        await tx.user.update({ where: { id: faculty.userId }, data: { name, email: email?.toLowerCase(), isActive } });
      }
      return tx.faculty.update({
        where: { id: faculty.id },
        data: { ...profile, employeeId: profile.employeeId?.toUpperCase() },
        include: { user: { select: { id: true, name: true, email: true, isActive: true } }, department: true }
      });
    });
  } catch (error) {
    if (isUniqueConstraintError(error)) return reply.code(409).send({ error: "EMAIL_OR_EMPLOYEE_ID_EXISTS" });
    throw error;
  }
});

app.delete("/api/v1/faculty/:facultyId", adminOnly, async (request, reply) => {
  const params = z.object({ facultyId: z.string().uuid() }).safeParse(request.params);
  if (!params.success) return reply.code(400).send({ error: "INVALID_FACULTY_ID" });
  const faculty = await prisma.faculty.findUnique({
    where: { id: params.data.facultyId },
    include: {
      _count: { select: { courses: true } },
      user: { include: { _count: { select: { notifications: true, conversations: true } } } }
    }
  });
  if (!faculty) return reply.code(404).send({ error: "FACULTY_NOT_FOUND" });
  if (faculty._count.courses || Object.values(faculty.user._count).some(count => count > 0)) {
    return reply.code(409).send({ error: "FACULTY_HAS_RELATED_RECORDS" });
  }
  await prisma.user.delete({ where: { id: faculty.userId } });
  return reply.code(204).send();
});

app.get("/api/v1/courses", protectedRoute, async (request) => {
  const where = request.user.role === "ADMIN" ? {} : request.user.role === "FACULTY"
    ? { faculty: { userId: request.user.id } } : { isPublished: true };
  return prisma.course.findMany({
    where,
    include: {
      subject: true,
      faculty: { include: { user: { select: { name: true } } } },
      _count: { select: { enrollments: true, lessons: true, assignments: true } }
    },
    orderBy: { createdAt: "desc" }
  });
});

app.post("/api/v1/courses", facultyOrAdmin, async (request, reply) => {
  const schema = z.object({
    title: z.string().min(3).max(160),
    description: z.string().max(2000).optional(),
    subjectId: z.string().uuid(),
    facultyId: z.string().uuid(),
    isPublished: z.boolean().optional()
  });
  const parsed = schema.safeParse(request.body);
  if (!parsed.success) return reply.code(400).send({ error: "VALIDATION_ERROR", details: parsed.error.flatten() });
  if (request.user.role === "FACULTY") {
    const faculty = await prisma.faculty.findUnique({ where: { userId: request.user.id } });
    if (!faculty || faculty.id !== parsed.data.facultyId) return reply.code(403).send({ error: "COURSE_OWNER_MISMATCH" });
  }
  try { return reply.code(201).send(await prisma.course.create({ data: parsed.data })); }
  catch (error) {
    if (isForeignKeyConstraintError(error)) return reply.code(400).send({ error: "INVALID_COURSE_REFERENCE" });
    throw error;
  }
});

app.get("/api/v1/courses/:courseId", protectedRoute, async (request, reply) => {
  const params = z.object({ courseId: z.string().uuid() }).safeParse(request.params);
  if (!params.success) return reply.code(400).send({ error: "INVALID_COURSE_ID" });
  const course = await prisma.course.findUnique({
    where: { id: params.data.courseId },
    include: { subject: true, faculty: { include: { user: { select: { name: true } } } } }
  });
  if (!course) return reply.code(404).send({ error: "COURSE_NOT_FOUND" });
  if (request.user.role === "STUDENT" && !course.isPublished) return reply.code(404).send({ error: "COURSE_NOT_FOUND" });
  if (request.user.role === "FACULTY" && course.faculty.userId !== request.user.id) return reply.code(403).send({ error: "FORBIDDEN" });
  return course;
});

app.patch("/api/v1/courses/:courseId", facultyOrAdmin, async (request, reply) => {
  const params = z.object({ courseId: z.string().uuid() }).safeParse(request.params);
  const body = z.object({
    title: z.string().trim().min(3).max(160).optional(),
    description: z.string().max(2000).nullable().optional(),
    subjectId: z.string().uuid().optional(),
    facultyId: z.string().uuid().optional(),
    isPublished: z.boolean().optional()
  }).refine(value => Object.keys(value).length > 0).safeParse(request.body);
  if (!params.success || !body.success) return reply.code(400).send({ error: "VALIDATION_ERROR" });
  const course = await prisma.course.findUnique({ where: { id: params.data.courseId }, include: { faculty: true } });
  if (!course) return reply.code(404).send({ error: "COURSE_NOT_FOUND" });
  if (request.user.role === "FACULTY" && course.faculty.userId !== request.user.id) return reply.code(403).send({ error: "FORBIDDEN" });
  if (request.user.role === "FACULTY" && body.data.facultyId && body.data.facultyId !== course.facultyId) {
    return reply.code(403).send({ error: "COURSE_OWNER_MISMATCH" });
  }
  try {
    return await prisma.course.update({
      where: { id: course.id },
      data: body.data,
      include: { subject: true, faculty: { include: { user: { select: { name: true } } } } }
    });
  } catch (error) {
    if (isForeignKeyConstraintError(error)) return reply.code(400).send({ error: "INVALID_COURSE_REFERENCE" });
    throw error;
  }
});

app.delete("/api/v1/courses/:courseId", facultyOrAdmin, async (request, reply) => {
  const params = z.object({ courseId: z.string().uuid() }).safeParse(request.params);
  if (!params.success) return reply.code(400).send({ error: "INVALID_COURSE_ID" });
  const course = await prisma.course.findUnique({
    where: { id: params.data.courseId },
    include: { faculty: true, _count: { select: { enrollments: true, lessons: true, assignments: true, exams: true, sessions: true } } }
  });
  if (!course) return reply.code(404).send({ error: "COURSE_NOT_FOUND" });
  if (request.user.role === "FACULTY" && course.faculty.userId !== request.user.id) return reply.code(403).send({ error: "FORBIDDEN" });
  if (Object.values(course._count).some(count => count > 0)) return reply.code(409).send({ error: "COURSE_HAS_ACADEMIC_RECORDS" });
  await prisma.course.delete({ where: { id: course.id } });
  return reply.code(204).send();
});

app.post("/api/v1/courses/:courseId/enroll", protectedRoute, async (request, reply) => {
  const params = z.object({ courseId: z.string().uuid() }).safeParse(request.params);
  if (!params.success) return reply.code(400).send({ error: "INVALID_COURSE_ID" });
  const student = await prisma.student.findUnique({ where: { userId: request.user.id } });
  if (!student) return reply.code(403).send({ error: "STUDENT_PROFILE_REQUIRED" });
  try {
    return reply.code(201).send(await prisma.enrollment.create({ data: { courseId: params.data.courseId, studentId: student.id } }));
  } catch { return reply.code(409).send({ error: "ALREADY_ENROLLED_OR_INVALID_COURSE" }); }
});

app.get("/api/v1/courses/:courseId/enrollments", facultyOrAdmin, async (request, reply) => {
  const params = z.object({ courseId: z.string().uuid() }).safeParse(request.params);
  if (!params.success) return reply.code(400).send({ error: "INVALID_COURSE_ID" });
  const course = await prisma.course.findUnique({ where: { id: params.data.courseId }, include: { faculty: true } });
  if (!course) return reply.code(404).send({ error: "COURSE_NOT_FOUND" });
  if (request.user.role === "FACULTY" && course.faculty.userId !== request.user.id) return reply.code(403).send({ error: "FORBIDDEN" });
  return prisma.enrollment.findMany({
    where: { courseId: course.id },
    include: { student: { include: { user: { select: { name: true, email: true, isActive: true } }, department: true } } },
    orderBy: { enrolledAt: "desc" }
  });
});

app.post("/api/v1/courses/:courseId/enrollments", adminOnly, async (request, reply) => {
  const params = z.object({ courseId: z.string().uuid() }).safeParse(request.params);
  const body = z.object({ studentId: z.string().uuid() }).safeParse(request.body);
  if (!params.success || !body.success) return reply.code(400).send({ error: "VALIDATION_ERROR" });
  const course = await prisma.course.findUnique({ where: { id: params.data.courseId }, include: { faculty: true } });
  if (!course) return reply.code(404).send({ error: "COURSE_NOT_FOUND" });
  if (request.user.role === "FACULTY" && course.faculty.userId !== request.user.id) return reply.code(403).send({ error: "FORBIDDEN" });
  if (!(await prisma.student.findUnique({ where: { id: body.data.studentId }, select: { id: true } }))) {
    return reply.code(404).send({ error: "STUDENT_NOT_FOUND" });
  }
  try {
    return reply.code(201).send(await prisma.enrollment.create({
      data: { courseId: course.id, studentId: body.data.studentId }
    }));
  } catch (error) {
    if (isUniqueConstraintError(error)) return reply.code(409).send({ error: "ALREADY_ENROLLED" });
    throw error;
  }
});

app.delete("/api/v1/courses/:courseId/enrollments/:studentId", adminOnly, async (request, reply) => {
  const params = z.object({ courseId: z.string().uuid(), studentId: z.string().uuid() }).safeParse(request.params);
  if (!params.success) return reply.code(400).send({ error: "VALIDATION_ERROR" });
  const course = await prisma.course.findUnique({ where: { id: params.data.courseId }, include: { faculty: true } });
  if (!course) return reply.code(404).send({ error: "COURSE_NOT_FOUND" });
  if (request.user.role === "FACULTY" && course.faculty.userId !== request.user.id) return reply.code(403).send({ error: "FORBIDDEN" });
  const enrollment = await prisma.enrollment.findUnique({
    where: { studentId_courseId: { studentId: params.data.studentId, courseId: course.id } }
  });
  if (!enrollment) return reply.code(404).send({ error: "ENROLLMENT_NOT_FOUND" });
  await prisma.enrollment.delete({ where: { id: enrollment.id } });
  return reply.code(204).send();
});

app.get("/api/v1/courses/mine", protectedRoute, async (request, reply) => {
  const student = await prisma.student.findUnique({ where: { userId: request.user.id } });
  if (!student) return reply.code(403).send({ error: "STUDENT_PROFILE_REQUIRED" });
  return prisma.enrollment.findMany({
    where: { studentId: student.id },
    include: { course: { include: { subject: true, faculty: { include: { user: { select: { name: true } } } } } } },
    orderBy: { enrolledAt: "desc" }
  });
});

app.get("/api/v1/courses/:courseId/lessons", protectedRoute, async (request, reply) => {
  const params = z.object({ courseId: z.string().uuid() }).safeParse(request.params);
  if (!params.success) return reply.code(400).send({ error: "INVALID_COURSE_ID" });
  const course = await prisma.course.findUnique({ where: { id: params.data.courseId }, include: { faculty: true } });
  if (!course) return reply.code(404).send({ error: "COURSE_NOT_FOUND" });
  if (request.user.role === "FACULTY" && course.faculty.userId !== request.user.id) return reply.code(403).send({ error: "FORBIDDEN" });
  if (request.user.role === "STUDENT") {
    const student = await prisma.student.findUnique({ where: { userId: request.user.id } });
    if (!student) return reply.code(403).send({ error: "STUDENT_PROFILE_REQUIRED" });
    const enrollment = await prisma.enrollment.findUnique({ where: { studentId_courseId: { studentId: student.id, courseId: course.id } } });
    if (!enrollment) return reply.code(403).send({ error: "ENROLLMENT_REQUIRED" });
  }
  return prisma.lesson.findMany({
    where: { courseId: course.id, ...(request.user.role === "STUDENT" ? { isPublished: true } : {}) },
    select: { id: true, title: true, content: true, sequence: true, materials: { select: { id: true, fileName: true, mimeType: true, sizeBytes: true } } },
    orderBy: { sequence: "asc" }
  });
});

app.post("/api/v1/courses/:courseId/lessons", facultyOrAdmin, async (request, reply) => {
  const params = z.object({ courseId: z.string().uuid() }).safeParse(request.params);
  const body = z.object({ title: z.string().min(3).max(160), content: z.string().max(10000).optional(), sequence: z.number().int().positive(), isPublished: z.boolean().optional() }).safeParse(request.body);
  if (!params.success || !body.success) return reply.code(400).send({ error: "VALIDATION_ERROR" });
  const course = await prisma.course.findUnique({ where: { id: params.data.courseId }, include: { faculty: true } });
  if (!course) return reply.code(404).send({ error: "COURSE_NOT_FOUND" });
  if (request.user.role === "FACULTY" && course.faculty.userId !== request.user.id) return reply.code(403).send({ error: "FORBIDDEN" });
  try { return reply.code(201).send(await prisma.lesson.create({ data: { ...body.data, courseId: course.id } })); }
  catch (error) {
    if (isUniqueConstraintError(error)) return reply.code(409).send({ error: "LESSON_SEQUENCE_EXISTS" });
    if (isForeignKeyConstraintError(error)) return reply.code(404).send({ error: "COURSE_NOT_FOUND" });
    throw error;
  }
});

app.get("/api/v1/lessons/:lessonId", protectedRoute, async (request, reply) => {
  const params = z.object({ lessonId: z.string().uuid() }).safeParse(request.params);
  if (!params.success) return reply.code(400).send({ error: "INVALID_LESSON_ID" });
  const lesson = await prisma.lesson.findUnique({ where: { id: params.data.lessonId }, include: { course: { include: { faculty: true, enrollments: true } } } });
  if (!lesson) return reply.code(404).send({ error: "LESSON_NOT_FOUND" });
  if (request.user.role === "FACULTY" && lesson.course.faculty.userId !== request.user.id) return reply.code(403).send({ error: "FORBIDDEN" });
  if (request.user.role === "STUDENT") {
    const student = await prisma.student.findUnique({ where: { userId: request.user.id }, select: { id: true } });
    if (!lesson.isPublished || !student || !lesson.course.enrollments.some(enrollment => enrollment.studentId === student.id)) {
      return reply.code(403).send({ error: "LESSON_NOT_AVAILABLE" });
    }
  }
  return lesson;
});

app.patch("/api/v1/lessons/:lessonId", facultyOrAdmin, async (request, reply) => {
  const params = z.object({ lessonId: z.string().uuid() }).safeParse(request.params);
  const body = z.object({
    title: z.string().trim().min(3).max(160).optional(),
    content: z.string().max(10000).nullable().optional(),
    sequence: z.number().int().positive().optional(),
    isPublished: z.boolean().optional()
  }).refine(value => Object.keys(value).length > 0).safeParse(request.body);
  if (!params.success || !body.success) return reply.code(400).send({ error: "VALIDATION_ERROR" });
  const lesson = await prisma.lesson.findUnique({ where: { id: params.data.lessonId }, include: { course: { include: { faculty: true } } } });
  if (!lesson) return reply.code(404).send({ error: "LESSON_NOT_FOUND" });
  if (request.user.role === "FACULTY" && lesson.course.faculty.userId !== request.user.id) return reply.code(403).send({ error: "FORBIDDEN" });
  try {
    return await prisma.lesson.update({ where: { id: lesson.id }, data: body.data });
  } catch (error) {
    if (isUniqueConstraintError(error)) return reply.code(409).send({ error: "LESSON_SEQUENCE_EXISTS" });
    throw error;
  }
});

app.delete("/api/v1/lessons/:lessonId", facultyOrAdmin, async (request, reply) => {
  const params = z.object({ lessonId: z.string().uuid() }).safeParse(request.params);
  if (!params.success) return reply.code(400).send({ error: "INVALID_LESSON_ID" });
  const lesson = await prisma.lesson.findUnique({ where: { id: params.data.lessonId }, include: { course: { include: { faculty: true } }, _count: { select: { materials: true, progress: true } } } });
  if (!lesson) return reply.code(404).send({ error: "LESSON_NOT_FOUND" });
  if (request.user.role === "FACULTY" && lesson.course.faculty.userId !== request.user.id) return reply.code(403).send({ error: "FORBIDDEN" });
  if (lesson._count.materials || lesson._count.progress) return reply.code(409).send({ error: "LESSON_HAS_ACADEMIC_RECORDS" });
  await prisma.lesson.delete({ where: { id: lesson.id } });
  return reply.code(204).send();
});

app.get("/api/v1/students/me/progress", protectedRoute, async (request, reply) => {
  const student = await prisma.student.findUnique({ where: { userId: request.user.id } });
  if (!student) return reply.code(403).send({ error: "STUDENT_PROFILE_REQUIRED" });
  return prisma.learningProgress.findMany({
    where: { studentId: student.id, completedAt: { not: null } },
    select: { lessonId: true, completedAt: true }
  });
});

app.post("/api/v1/lessons/:lessonId/complete", protectedRoute, async (request, reply) => {
  const params = z.object({ lessonId: z.string().uuid() }).safeParse(request.params);
  if (!params.success) return reply.code(400).send({ error: "INVALID_LESSON_ID" });
  const student = await prisma.student.findUnique({ where: { userId: request.user.id } });
  if (!student) return reply.code(403).send({ error: "STUDENT_PROFILE_REQUIRED" });
  const lesson = await prisma.lesson.findUnique({ where: { id: params.data.lessonId } });
  if (!lesson) return reply.code(404).send({ error: "LESSON_NOT_FOUND" });
  const enrolled = await prisma.enrollment.findUnique({ where: { studentId_courseId: { studentId: student.id, courseId: lesson.courseId } } });
  if (!enrolled) return reply.code(403).send({ error: "ENROLLMENT_REQUIRED" });
  return prisma.learningProgress.upsert({
    where: { studentId_lessonId: { studentId: student.id, lessonId: lesson.id } },
    create: { studentId: student.id, lessonId: lesson.id, completedAt: new Date() },
    update: { completedAt: new Date() }
  });
});

app.get("/api/v1/assignments", protectedRoute, async (request, reply) => {
  const query = z.object({ courseId: z.string().uuid().optional() }).parse(request.query);
  let courseFilter: any = query.courseId ? { courseId: query.courseId } : {};
  if (request.user.role === "STUDENT") {
    const student = await prisma.student.findUnique({ where: { userId: request.user.id } });
    if (!student) return reply.code(403).send({ error: "STUDENT_PROFILE_REQUIRED" });
    const enrollments = await prisma.enrollment.findMany({ where: { studentId: student.id }, select: { courseId: true } });
    const enrolledCourseIds = enrollments.map(item => item.courseId);
    if (query.courseId && !enrolledCourseIds.includes(query.courseId)) return reply.code(403).send({ error: "ENROLLMENT_REQUIRED" });
    courseFilter = { courseId: { in: query.courseId ? [query.courseId] : enrolledCourseIds } };
  } else if (request.user.role === "FACULTY") {
    const faculty = await prisma.faculty.findUnique({ where: { userId: request.user.id } });
    if (!faculty) return reply.code(403).send({ error: "FACULTY_PROFILE_REQUIRED" });
    const courses = await prisma.course.findMany({ where: { facultyId: faculty.id }, select: { id: true } });
    const ownedCourseIds = courses.map(course => course.id);
    if (query.courseId && !ownedCourseIds.includes(query.courseId)) return reply.code(403).send({ error: "FORBIDDEN" });
    courseFilter = { courseId: { in: query.courseId ? [query.courseId] : ownedCourseIds } };
  }
  return prisma.assignment.findMany({
    where: courseFilter,
    include: { course: { select: { id: true, title: true } } },
    orderBy: { dueDate: "asc" }
  });
});

app.post("/api/v1/assignments", facultyOrAdmin, async (request, reply) => {
  const schema = z.object({
    courseId: z.string().uuid(), title: z.string().min(3).max(160),
    description: z.string().max(5000).optional(),
    dueDate: z.string().datetime(), totalMarks: z.number().int().positive().max(1000)
  });
  const parsed = schema.safeParse(request.body);
  if (!parsed.success) return reply.code(400).send({ error: "VALIDATION_ERROR", details: parsed.error.flatten() });
  const course = await prisma.course.findUnique({ where: { id: parsed.data.courseId }, include: { faculty: true } });
  if (!course) return reply.code(404).send({ error: "COURSE_NOT_FOUND" });
  if (request.user.role === "FACULTY" && course.faculty.userId !== request.user.id) return reply.code(403).send({ error: "FORBIDDEN" });
  if (new Date(parsed.data.dueDate) <= new Date()) return reply.code(400).send({ error: "DUE_DATE_MUST_BE_FUTURE" });
  return reply.code(201).send(await prisma.assignment.create({ data: { ...parsed.data, dueDate: new Date(parsed.data.dueDate) } }));
});

app.get("/api/v1/assignments/:assignmentId", protectedRoute, async (request, reply) => {
  const params = z.object({ assignmentId: z.string().uuid() }).safeParse(request.params);
  if (!params.success) return reply.code(400).send({ error: "INVALID_ASSIGNMENT_ID" });
  const assignment = await prisma.assignment.findUnique({
    where: { id: params.data.assignmentId },
    include: { course: { include: { faculty: true } } }
  });
  if (!assignment) return reply.code(404).send({ error: "ASSIGNMENT_NOT_FOUND" });
  if (request.user.role === "FACULTY" && assignment.course.faculty.userId !== request.user.id) return reply.code(403).send({ error: "FORBIDDEN" });
  if (request.user.role === "STUDENT") {
    const student = await prisma.student.findUnique({ where: { userId: request.user.id }, select: { id: true } });
    if (!student || !(await prisma.enrollment.findUnique({ where: { studentId_courseId: { studentId: student.id, courseId: assignment.courseId } } }))) {
      return reply.code(403).send({ error: "ENROLLMENT_REQUIRED" });
    }
  }
  return assignment;
});

app.patch("/api/v1/assignments/:assignmentId", facultyOrAdmin, async (request, reply) => {
  const params = z.object({ assignmentId: z.string().uuid() }).safeParse(request.params);
  const body = z.object({
    courseId: z.string().uuid().optional(),
    title: z.string().trim().min(3).max(160).optional(),
    description: z.string().max(5000).nullable().optional(),
    dueDate: z.string().datetime().optional(),
    totalMarks: z.number().int().positive().max(1000).optional()
  }).refine(value => Object.keys(value).length > 0).safeParse(request.body);
  if (!params.success || !body.success) return reply.code(400).send({ error: "VALIDATION_ERROR" });
  const assignment = await prisma.assignment.findUnique({ where: { id: params.data.assignmentId }, include: { course: { include: { faculty: true } } } });
  if (!assignment) return reply.code(404).send({ error: "ASSIGNMENT_NOT_FOUND" });
  if (request.user.role === "FACULTY" && assignment.course.faculty.userId !== request.user.id) return reply.code(403).send({ error: "FORBIDDEN" });
  if (body.data.courseId) {
    const found = await prisma.course.findUnique({ where: { id: body.data.courseId }, include: { faculty: true } });
    if (!found) return reply.code(404).send({ error: "COURSE_NOT_FOUND" });
    if (request.user.role === "FACULTY" && found.faculty.userId !== request.user.id) return reply.code(403).send({ error: "FORBIDDEN" });
  }
  if (body.data.dueDate && new Date(body.data.dueDate) <= new Date()) return reply.code(400).send({ error: "DUE_DATE_MUST_BE_FUTURE" });
  const { dueDate, ...fields } = body.data;
  return prisma.assignment.update({
    where: { id: assignment.id },
    data: { ...fields, ...(dueDate ? { dueDate: new Date(dueDate) } : {}) },
    include: { course: { select: { id: true, title: true } } }
  });
});

app.delete("/api/v1/assignments/:assignmentId", facultyOrAdmin, async (request, reply) => {
  const params = z.object({ assignmentId: z.string().uuid() }).safeParse(request.params);
  if (!params.success) return reply.code(400).send({ error: "INVALID_ASSIGNMENT_ID" });
  const assignment = await prisma.assignment.findUnique({
    where: { id: params.data.assignmentId },
    include: { course: { include: { faculty: true } }, _count: { select: { submissions: true } } }
  });
  if (!assignment) return reply.code(404).send({ error: "ASSIGNMENT_NOT_FOUND" });
  if (request.user.role === "FACULTY" && assignment.course.faculty.userId !== request.user.id) return reply.code(403).send({ error: "FORBIDDEN" });
  if (assignment._count.submissions) return reply.code(409).send({ error: "ASSIGNMENT_HAS_SUBMISSIONS" });
  await prisma.assignment.delete({ where: { id: assignment.id } });
  return reply.code(204).send();
});

app.get("/api/v1/submissions/me", protectedRoute, async (request, reply) => {
  if (request.user.role !== "STUDENT") return reply.code(403).send({ error: "STUDENT_ONLY" });
  const student = await prisma.student.findUnique({ where: { userId: request.user.id } });
  if (!student) return reply.code(403).send({ error: "STUDENT_PROFILE_REQUIRED" });
  return prisma.submission.findMany({
    where: { studentId: student.id },
    include: { assignment: { include: { course: { select: { id: true, title: true } } } } },
    orderBy: { submittedAt: "desc" }
  });
});

app.post("/api/v1/assignments/:assignmentId/submit", protectedRoute, async (request, reply) => {
  const params = z.object({ assignmentId: z.string().uuid() }).safeParse(request.params);
  const body = z.object({ textAnswer: z.string().max(20000).optional(), fileKey: z.string().max(500).optional() }).refine(v => !!v.textAnswer?.trim() || !!v.fileKey?.trim()).safeParse(request.body);
  if (!params.success || !body.success) return reply.code(400).send({ error: "VALIDATION_ERROR" });
  const student = await prisma.student.findUnique({ where: { userId: request.user.id } });
  if (!student) return reply.code(403).send({ error: "STUDENT_PROFILE_REQUIRED" });
  const assignment = await prisma.assignment.findUnique({ where: { id: params.data.assignmentId } });
  if (!assignment) return reply.code(404).send({ error: "ASSIGNMENT_NOT_FOUND" });
  if (assignment.dueDate < new Date()) return reply.code(400).send({ error: "SUBMISSION_CLOSED" });
  const enrollment = await prisma.enrollment.findUnique({ where: { studentId_courseId: { studentId: student.id, courseId: assignment.courseId } } });
  if (!enrollment) return reply.code(403).send({ error: "ENROLLMENT_REQUIRED" });
  return prisma.submission.upsert({
    where: { assignmentId_studentId: { assignmentId: assignment.id, studentId: student.id } },
    create: { assignmentId: assignment.id, studentId: student.id, ...body.data },
    update: { ...body.data, submittedAt: new Date(), marks: null, feedback: null }
  });
});

app.get("/api/v1/assignments/:assignmentId/submissions", facultyOrAdmin, async (request, reply) => {
  const params = z.object({ assignmentId: z.string().uuid() }).safeParse(request.params);
  if (!params.success) return reply.code(400).send({ error: "INVALID_ASSIGNMENT_ID" });
  const assignment = await prisma.assignment.findUnique({ where: { id: params.data.assignmentId }, include: { course: { include: { faculty: true } } } });
  if (!assignment) return reply.code(404).send({ error: "ASSIGNMENT_NOT_FOUND" });
  if (request.user.role === "FACULTY" && assignment.course.faculty.userId !== request.user.id) return reply.code(403).send({ error: "FORBIDDEN" });
  return prisma.submission.findMany({
    where: { assignmentId: assignment.id },
    include: { student: { include: { user: { select: { name: true, email: true } } } } },
    orderBy: { submittedAt: "desc" }
  });
});

app.patch("/api/v1/submissions/:submissionId/grade", facultyOrAdmin, async (request, reply) => {
  const params = z.object({ submissionId: z.string().uuid() }).safeParse(request.params);
  const body = z.object({ marks: z.number().finite().min(0), feedback: z.string().max(2000).optional() }).safeParse(request.body);
  if (!params.success || !body.success) return reply.code(400).send({ error: "VALIDATION_ERROR" });
  const submission = await prisma.submission.findUnique({ where: { id: params.data.submissionId }, include: { assignment: { include: { course: { include: { faculty: true } } } } } });
  if (!submission) return reply.code(404).send({ error: "SUBMISSION_NOT_FOUND" });
  if (body.data.marks > submission.assignment.totalMarks) return reply.code(400).send({ error: "MARKS_EXCEED_TOTAL" });
  if (request.user.role === "FACULTY" && submission.assignment.course.faculty.userId !== request.user.id) return reply.code(403).send({ error: "FORBIDDEN" });
  return prisma.submission.update({ where: { id: submission.id }, data: body.data });
});


// Examination management: faculty authoring, student attempts, automatic MCQ scoring and descriptive review.
app.get("/api/v1/exams", protectedRoute, async (request, reply) => {
  let where: any = {};
  if (request.user.role === "FACULTY") {
    const faculty = await prisma.faculty.findUnique({ where: { userId: request.user.id } });
    if (!faculty) return reply.code(403).send({ error: "FACULTY_PROFILE_REQUIRED" });
    where = { course: { facultyId: faculty.id } };
  } else if (request.user.role === "STUDENT") {
    const student = await prisma.student.findUnique({ where: { userId: request.user.id } });
    if (!student) return reply.code(403).send({ error: "STUDENT_PROFILE_REQUIRED" });
    where = { isPublished: true, course: { enrollments: { some: { studentId: student.id } } } };
  }
  return prisma.exam.findMany({
    where, include: { course: { select: { id: true, title: true } }, _count: { select: { questions: true, attempts: true } } },
    orderBy: { id: "desc" }
  });
});

app.post("/api/v1/exams", facultyOrAdmin, async (request, reply) => {
  const schema = z.object({
    courseId: z.string().uuid(), title: z.string().min(3).max(160),
    durationMin: z.number().int().min(1).max(360), isPublished: z.boolean().optional(),
    questions: z.array(z.object({
      questionText: z.string().min(3).max(3000),
      questionType: z.enum(["MCQ", "DESCRIPTIVE"]),
      options: z.array(z.string().min(1).max(500)).min(2).max(6).optional(),
      correctAnswer: z.string().max(500).optional(),
      marks: z.number().int().min(1).max(100).default(1)
    })).min(1).max(100)
  }).superRefine((value, ctx) => {
    value.questions.forEach((q, i) => {
      if (q.questionType === "MCQ" && (!q.options || q.options.length < 2 || !q.correctAnswer || !q.options.includes(q.correctAnswer))) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["questions", i], message: "MCQ requires options and a correct answer selected from those options." });
      }
      if (q.questionType === "DESCRIPTIVE" && q.options) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["questions", i, "options"], message: "Descriptive questions cannot have options." });
      }
    });
  });
  const parsed = schema.safeParse(request.body);
  if (!parsed.success) return reply.code(400).send({ error: "VALIDATION_ERROR", details: parsed.error.flatten() });
  const course = await prisma.course.findUnique({ where: { id: parsed.data.courseId }, include: { faculty: true } });
  if (!course) return reply.code(404).send({ error: "COURSE_NOT_FOUND" });
  if (request.user.role === "FACULTY" && course.faculty.userId !== request.user.id) return reply.code(403).send({ error: "FORBIDDEN" });
  const totalMarks = parsed.data.questions.reduce((sum, q) => sum + q.marks, 0);
  const exam = await prisma.exam.create({
    data: {
      courseId: course.id, title: parsed.data.title, durationMin: parsed.data.durationMin,
      totalMarks, isPublished: parsed.data.isPublished ?? false,
      questions: { create: parsed.data.questions.map(q => ({
        questionText: q.questionText, questionType: q.questionType, options: q.options,
        correctAnswer: q.correctAnswer, marks: q.marks
      })) }
    },
    include: { questions: true }
  });
  return reply.code(201).send(exam);
});

app.patch("/api/v1/exams/:examId", facultyOrAdmin, async (request, reply) => {
  const params = z.object({ examId: z.string().uuid() }).safeParse(request.params);
  const questionSchema = z.object({
    questionText: z.string().trim().min(3).max(3000),
    questionType: z.enum(["MCQ", "DESCRIPTIVE"]),
    options: z.array(z.string().min(1).max(500)).min(2).max(6).optional(),
    correctAnswer: z.string().max(500).optional(),
    marks: z.number().int().min(1).max(100)
  });
  const body = z.object({
    title: z.string().trim().min(3).max(160).optional(),
    durationMin: z.number().int().min(1).max(360).optional(),
    isPublished: z.boolean().optional(),
    questions: z.array(questionSchema).min(1).max(100).optional()
  }).refine(value => Object.keys(value).length > 0).superRefine((value, ctx) => {
    value.questions?.forEach((question, index) => {
      if (question.questionType === "MCQ" && (!question.options || !question.correctAnswer || !question.options.includes(question.correctAnswer))) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["questions", index], message: "MCQ requires options and a correct answer selected from those options." });
      }
      if (question.questionType === "DESCRIPTIVE" && question.options) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["questions", index, "options"], message: "Descriptive questions cannot have options." });
      }
    });
  }).safeParse(request.body);
  if (!params.success || !body.success) return reply.code(400).send({ error: "VALIDATION_ERROR", details: body.success ? undefined : body.error.flatten() });
  const exam = await prisma.exam.findUnique({
    where: { id: params.data.examId },
    include: { course: { include: { faculty: true } }, _count: { select: { attempts: true } } }
  });
  if (!exam) return reply.code(404).send({ error: "EXAM_NOT_FOUND" });
  if (request.user.role === "FACULTY" && exam.course.faculty.userId !== request.user.id) return reply.code(403).send({ error: "FORBIDDEN" });
  if (body.data.questions && exam._count.attempts) return reply.code(409).send({ error: "EXAM_HAS_ATTEMPTS_QUESTIONS_LOCKED" });
  const { questions, ...fields } = body.data;
  return prisma.$transaction(async tx => {
    if (questions) await tx.question.deleteMany({ where: { examId: exam.id } });
    return tx.exam.update({
      where: { id: exam.id },
      data: {
        ...fields,
        ...(questions ? {
          totalMarks: questions.reduce((sum, question) => sum + question.marks, 0),
          questions: { create: questions }
        } : {})
      },
      include: { questions: true }
    });
  });
});

app.delete("/api/v1/exams/:examId", facultyOrAdmin, async (request, reply) => {
  const params = z.object({ examId: z.string().uuid() }).safeParse(request.params);
  if (!params.success) return reply.code(400).send({ error: "INVALID_EXAM_ID" });
  const exam = await prisma.exam.findUnique({
    where: { id: params.data.examId },
    include: { course: { include: { faculty: true } }, _count: { select: { attempts: true } } }
  });
  if (!exam) return reply.code(404).send({ error: "EXAM_NOT_FOUND" });
  if (request.user.role === "FACULTY" && exam.course.faculty.userId !== request.user.id) return reply.code(403).send({ error: "FORBIDDEN" });
  if (exam._count.attempts) return reply.code(409).send({ error: "EXAM_HAS_ATTEMPTS" });
  await prisma.exam.delete({ where: { id: exam.id } });
  return reply.code(204).send();
});

app.get("/api/v1/exams/:examId", protectedRoute, async (request, reply) => {
  const params = z.object({ examId: z.string().uuid() }).safeParse(request.params);
  if (!params.success) return reply.code(400).send({ error: "INVALID_EXAM_ID" });
  const exam = await prisma.exam.findUnique({ where: { id: params.data.examId }, include: { course: { include: { faculty: true } }, questions: { orderBy: { id: "asc" } } } });
  if (!exam) return reply.code(404).send({ error: "EXAM_NOT_FOUND" });
  if (request.user.role === "FACULTY" && exam.course.faculty.userId !== request.user.id) return reply.code(403).send({ error: "FORBIDDEN" });
  if (request.user.role === "STUDENT") {
    const student = await prisma.student.findUnique({ where: { userId: request.user.id } });
    if (!student) return reply.code(403).send({ error: "STUDENT_PROFILE_REQUIRED" });
    const enrolled = await prisma.enrollment.findUnique({ where: { studentId_courseId: { studentId: student.id, courseId: exam.courseId } } });
    if (!exam.isPublished || !enrolled) return reply.code(403).send({ error: "EXAM_NOT_AVAILABLE" });
    return { id: exam.id, title: exam.title, durationMin: exam.durationMin, totalMarks: exam.totalMarks, course: { id: exam.course.id, title: exam.course.title }, questions: exam.questions.map(({ correctAnswer, ...q }) => q) };
  }
  return exam;
});

app.post("/api/v1/exams/:examId/start", protectedRoute, async (request, reply) => {
  if (request.user.role !== "STUDENT") return reply.code(403).send({ error: "STUDENT_ONLY" });
  const params = z.object({ examId: z.string().uuid() }).safeParse(request.params);
  if (!params.success) return reply.code(400).send({ error: "INVALID_EXAM_ID" });
  const student = await prisma.student.findUnique({ where: { userId: request.user.id } });
  if (!student) return reply.code(403).send({ error: "STUDENT_PROFILE_REQUIRED" });
  const exam = await prisma.exam.findUnique({ where: { id: params.data.examId } });
  if (!exam || !exam.isPublished) return reply.code(404).send({ error: "EXAM_NOT_AVAILABLE" });
  const enrollment = await prisma.enrollment.findUnique({ where: { studentId_courseId: { studentId: student.id, courseId: exam.courseId } } });
  if (!enrollment) return reply.code(403).send({ error: "ENROLLMENT_REQUIRED" });
  const existing = await prisma.examAttempt.findFirst({ where: { examId: exam.id, studentId: student.id } });
  if (existing) {
    if (existing.submittedAt) return reply.code(409).send({ error: "ATTEMPT_ALREADY_SUBMITTED", attemptId: existing.id });
    return { ...existing, deadlineAt: new Date(existing.startedAt.getTime() + exam.durationMin * 60000) };
  }
  const attempt = await prisma.examAttempt.create({ data: { examId: exam.id, studentId: student.id } });
  return reply.code(201).send({ ...attempt, deadlineAt: new Date(attempt.startedAt.getTime() + exam.durationMin * 60000) });
});

app.post("/api/v1/exams/:examId/submit", protectedRoute, async (request, reply) => {
  if (request.user.role !== "STUDENT") return reply.code(403).send({ error: "STUDENT_ONLY" });
  const params = z.object({ examId: z.string().uuid() }).safeParse(request.params);
  const body = z.object({ answers: z.record(z.string(), z.string().max(10000)) }).safeParse(request.body);
  if (!params.success || !body.success) return reply.code(400).send({ error: "VALIDATION_ERROR" });
  const student = await prisma.student.findUnique({ where: { userId: request.user.id } });
  if (!student) return reply.code(403).send({ error: "STUDENT_PROFILE_REQUIRED" });
  const attempt = await prisma.examAttempt.findFirst({ where: { examId: params.data.examId, studentId: student.id } });
  if (!attempt) return reply.code(409).send({ error: "START_EXAM_FIRST" });
  if (attempt.submittedAt) return reply.code(409).send({ error: "ATTEMPT_ALREADY_SUBMITTED" });
  const exam = await prisma.exam.findUnique({ where: { id: params.data.examId }, include: { questions: true } });
  if (!exam) return reply.code(404).send({ error: "EXAM_NOT_FOUND" });
  const deadline = new Date(attempt.startedAt.getTime() + exam.durationMin * 60000);
  if (new Date() > new Date(deadline.getTime() + 15000)) return reply.code(400).send({ error: "ATTEMPT_EXPIRED" });
  const validIds = new Set(exam.questions.map(q => q.id));
  if (Object.keys(body.data.answers).some(id => !validIds.has(id))) return reply.code(400).send({ error: "INVALID_QUESTION_ID" });
  let autoScore = 0;
  let descriptivePending = false;
  const evaluated: Record<string, { answer: string; awardedMarks: number | null }> = {};
  for (const q of exam.questions) {
    const answer = body.data.answers[q.id] ?? "";
    if (q.questionType === "MCQ") {
      const correct = (answer.trim().toLowerCase() === (q.correctAnswer || "").trim().toLowerCase());
      const awardedMarks = correct ? q.marks : 0;
      autoScore += awardedMarks;
      evaluated[q.id] = { answer, awardedMarks };
    } else {
      descriptivePending = true;
      evaluated[q.id] = { answer, awardedMarks: null };
    }
  }
  const updated = await prisma.examAttempt.update({
    where: { id: attempt.id },
    data: { answers: evaluated, score: autoScore, submittedAt: new Date() }
  });
  return { id: updated.id, submittedAt: updated.submittedAt, score: autoScore, totalMarks: exam.totalMarks, descriptivePending };
});

app.get("/api/v1/exams/:examId/attempts", facultyOrAdmin, async (request, reply) => {
  const params = z.object({ examId: z.string().uuid() }).safeParse(request.params);
  if (!params.success) return reply.code(400).send({ error: "INVALID_EXAM_ID" });
  const exam = await prisma.exam.findUnique({ where: { id: params.data.examId }, include: { course: { include: { faculty: true } }, questions: true } });
  if (!exam) return reply.code(404).send({ error: "EXAM_NOT_FOUND" });
  if (request.user.role === "FACULTY" && exam.course.faculty.userId !== request.user.id) return reply.code(403).send({ error: "FORBIDDEN" });
  return prisma.examAttempt.findMany({
    where: { examId: exam.id }, include: {
      student: { include: { user: { select: { name: true, email: true } } } },
      exam: { select: { questions: { select: { id: true, questionText: true, questionType: true, marks: true } } } }
    },
    orderBy: { startedAt: "desc" }
  });
});

app.patch("/api/v1/exam-attempts/:attemptId/grade", facultyOrAdmin, async (request, reply) => {
  const params = z.object({ attemptId: z.string().uuid() }).safeParse(request.params);
  const body = z.object({ questionId: z.string().uuid(), marks: z.number().finite().min(0), feedback: z.string().max(2000).optional() }).safeParse(request.body);
  if (!params.success || !body.success) return reply.code(400).send({ error: "VALIDATION_ERROR" });
  const attempt = await prisma.examAttempt.findUnique({ where: { id: params.data.attemptId }, include: { exam: { include: { course: { include: { faculty: true } }, questions: true } } } });
  if (!attempt) return reply.code(404).send({ error: "ATTEMPT_NOT_FOUND" });
  if (request.user.role === "FACULTY" && attempt.exam.course.faculty.userId !== request.user.id) return reply.code(403).send({ error: "FORBIDDEN" });
  const question = attempt.exam.questions.find(q => q.id === body.data.questionId && q.questionType === "DESCRIPTIVE");
  if (!question) return reply.code(404).send({ error: "DESCRIPTIVE_QUESTION_NOT_FOUND" });
  if (body.data.marks > question.marks) return reply.code(400).send({ error: "MARKS_EXCEED_QUESTION_TOTAL" });
  const answers = (attempt.answers && typeof attempt.answers === "object" ? attempt.answers : {}) as Record<string, any>;
  if (!answers[question.id]) return reply.code(400).send({ error: "ANSWER_NOT_FOUND" });
  answers[question.id] = { ...answers[question.id], awardedMarks: body.data.marks, feedback: body.data.feedback || "" };
  const mcqAndOtherScores = Object.values(answers).reduce((sum: number, item: any) => sum + (typeof item.awardedMarks === "number" ? item.awardedMarks : 0), 0);
  const allDescriptiveGraded = attempt.exam.questions.filter(q => q.questionType === "DESCRIPTIVE").every(q => typeof answers[q.id]?.awardedMarks === "number");
  const updated = await prisma.examAttempt.update({ where: { id: attempt.id }, data: { answers, score: mcqAndOtherScores } });
  return { id: updated.id, score: updated.score, totalMarks: attempt.exam.totalMarks, resultFinal: allDescriptiveGraded };
});

app.get("/api/v1/exams/me/results", protectedRoute, async (request, reply) => {
  if (request.user.role !== "STUDENT") return reply.code(403).send({ error: "STUDENT_ONLY" });
  const student = await prisma.student.findUnique({ where: { userId: request.user.id } });
  if (!student) return reply.code(403).send({ error: "STUDENT_PROFILE_REQUIRED" });
  return prisma.examAttempt.findMany({
    where: { studentId: student.id, submittedAt: { not: null } },
    include: { exam: { include: { course: { select: { title: true } }, questions: { select: { id: true, questionText: true, questionType: true, marks: true } } } } },
    orderBy: { submittedAt: "desc" }
  });
});

app.post("/api/v1/attendance/sessions", facultyOrAdmin, async (request, reply) => {
  const body = z.object({ courseId: z.string().uuid(), sessionDate: z.string().datetime(), topic: z.string().max(200).optional() }).safeParse(request.body);
  if (!body.success) return reply.code(400).send({ error: "VALIDATION_ERROR", details: body.error.flatten() });
  const course = await prisma.course.findUnique({ where: { id: body.data.courseId }, include: { faculty: true } });
  if (!course) return reply.code(404).send({ error: "COURSE_NOT_FOUND" });
  if (request.user.role === "FACULTY" && course.faculty.userId !== request.user.id) return reply.code(403).send({ error: "FORBIDDEN" });
  return reply.code(201).send(await prisma.attendanceSession.create({ data: { ...body.data, sessionDate: new Date(body.data.sessionDate) } }));
});

app.post("/api/v1/attendance/sessions/:sessionId/records", facultyOrAdmin, async (request, reply) => {
  const params = z.object({ sessionId: z.string().uuid() }).safeParse(request.params);
  const body = z.object({ records: z.array(z.object({ studentId: z.string().uuid(), status: z.enum(["PRESENT", "ABSENT", "LATE", "EXCUSED"]) })).min(1).max(500) }).safeParse(request.body);
  if (!params.success || !body.success) return reply.code(400).send({ error: "VALIDATION_ERROR" });
  const session = await prisma.attendanceSession.findUnique({ where: { id: params.data.sessionId }, include: { course: { include: { faculty: true, enrollments: true } } } });
  if (!session) return reply.code(404).send({ error: "SESSION_NOT_FOUND" });
  if (request.user.role === "FACULTY" && session.course.faculty.userId !== request.user.id) return reply.code(403).send({ error: "FORBIDDEN" });
  const enrolledIds = new Set(session.course.enrollments.map(e => e.studentId));
  if (body.data.records.some(r => !enrolledIds.has(r.studentId))) return reply.code(400).send({ error: "STUDENT_NOT_ENROLLED_IN_COURSE" });
  const result = await prisma.$transaction(body.data.records.map(record =>
    prisma.attendanceRecord.upsert({
      where: { sessionId_studentId: { sessionId: session.id, studentId: record.studentId } },
      create: { sessionId: session.id, ...record },
      update: { status: record.status, markedAt: new Date() }
    })
  ));
  return { count: result.length, records: result };
});

app.get("/api/v1/attendance/me", protectedRoute, async (request, reply) => {
  const student = await prisma.student.findUnique({ where: { userId: request.user.id } });
  if (!student) return reply.code(403).send({ error: "STUDENT_PROFILE_REQUIRED" });
  return prisma.attendanceRecord.findMany({
    where: { studentId: student.id },
    include: { session: { include: { course: { select: { title: true } } } } },
    orderBy: { markedAt: "desc" }
  });
});

app.addHook("onClose", async () => { await prisma.$disconnect(); });
app.setErrorHandler((error, _request, reply) => {
  app.log.error(error);
  const errorStatus = error instanceof Error && "statusCode" in error && typeof error.statusCode === "number"
    ? error.statusCode
    : 500;
  const status = errorStatus >= 400 ? errorStatus : 500;
  reply.code(status).send({ error: status === 500 ? "INTERNAL_SERVER_ERROR" : "REQUEST_ERROR", message: status === 500 ? "An unexpected server error occurred." : error instanceof Error ? error.message : "Request failed." });
});

try { await app.listen({ port, host: "0.0.0.0" }); }
catch (err) { app.log.error(err); await prisma.$disconnect(); process.exit(1); }
