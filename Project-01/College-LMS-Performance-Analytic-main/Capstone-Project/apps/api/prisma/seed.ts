import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import argon2 from "argon2";
const prisma = new PrismaClient();

async function main() {
  const adminRole = await prisma.role.upsert({ where: { name: "ADMIN" }, update: {}, create: { name: "ADMIN" } });
  const facultyRole = await prisma.role.upsert({ where: { name: "FACULTY" }, update: {}, create: { name: "FACULTY" } });
  const studentRole = await prisma.role.upsert({ where: { name: "STUDENT" }, update: {}, create: { name: "STUDENT" } });
  const cse = await prisma.department.upsert({ where: { code: "CSE" }, update: {}, create: { name: "Computer Science and Engineering", code: "CSE" } });
  const ece = await prisma.department.upsert({ where: { code: "ECE" }, update: {}, create: { name: "Electronics and Communication Engineering", code: "ECE" } });

  const createOrUpdateUser = async (name: string, email: string, password: string, roleId: string) => {
    const passwordHash = await argon2.hash(password);
    return prisma.user.upsert({
      where: { email },
      update: { name, passwordHash, isActive: true },
      create: { name, email, passwordHash, roles: { create: { roleId } } }
    });
  };
  await createOrUpdateUser("College Administrator", "admin@college.test", "Admin@12345", adminRole.id);
  const facultyUser = await createOrUpdateUser("Dr. Priya Sharma", "faculty@college.test", "Faculty@12345", facultyRole.id);
  const studentUser = await createOrUpdateUser("Ananya Student", "student@college.test", "Student@12345", studentRole.id);

  const faculty = await prisma.faculty.upsert({ where: { employeeId: "FAC001" }, update: {}, create: { employeeId: "FAC001", departmentId: cse.id, userId: facultyUser.id } });
  const student = await prisma.student.upsert({ where: { rollNumber: "22CS001" }, update: {}, create: { rollNumber: "22CS001", departmentId: cse.id, semester: 5, userId: studentUser.id } });
  const subject = await prisma.subject.upsert({ where: { code: "CS301" }, update: {}, create: { code: "CS301", name: "Database Management Systems", credits: 4, departmentId: cse.id } });
  await prisma.subject.upsert({ where: { code: "CS305" }, update: {}, create: { code: "CS305", name: "Artificial Intelligence", credits: 3, departmentId: cse.id } });
  await prisma.subject.upsert({ where: { code: "EC302" }, update: {}, create: { code: "EC302", name: "Digital Signal Processing", credits: 4, departmentId: ece.id } });
  const course = await prisma.course.upsert({
    where: { id: "11111111-1111-4111-8111-111111111111" }, update: {},
    create: { id: "11111111-1111-4111-8111-111111111111", title: "Database Management Systems", description: "Relational databases, SQL, normalization and transactions.", subjectId: subject.id, facultyId: faculty.id, isPublished: true }
  });
  await prisma.enrollment.upsert({
    where: { studentId_courseId: { studentId: student.id, courseId: course.id } },
    update: {}, create: { studentId: student.id, courseId: course.id }
  });
  await prisma.lesson.upsert({
    where: { courseId_sequence: { courseId: course.id, sequence: 1 } },
    update: {}, create: { courseId: course.id, title: "Introduction to DBMS", content: "Database concepts, DBMS architecture and database users.", sequence: 1, isPublished: true }
  });
  console.log("Seed completed. Demo accounts: admin@college.test / Admin@12345; faculty@college.test / Faculty@12345; student@college.test / Student@12345");
}
main().catch(e => { console.error(e); process.exit(1); }).finally(async () => prisma.$disconnect());
