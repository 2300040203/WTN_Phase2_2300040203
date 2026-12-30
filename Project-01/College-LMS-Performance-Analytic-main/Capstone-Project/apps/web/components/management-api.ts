const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api/v1";

export async function managementRequest<T>(
  token: string,
  path: string,
  init: RequestInit = {}
): Promise<T> {
  const response = await fetch(`${API}${path}`, {
    ...init,
    headers: {
      ...(init.body === undefined ? {} : { "Content-Type": "application/json" }),
      Authorization: `Bearer ${token}`,
      ...init.headers
    },
    cache: "no-store"
  });
  const text = response.status === 204 ? "" : await response.text();
  let data: unknown;
  if (text) {
    try {
      data = JSON.parse(text) as unknown;
    } catch {
      data = { message: text };
    }
  }
  if (!response.ok) {
    const errorData = data && typeof data === "object" ? data as {
      error?: string;
      message?: string;
      details?: { formErrors?: unknown; fieldErrors?: Record<string, unknown> };
    } : undefined;
    const messages: Record<string, string> = {
      COURSE_HAS_ACADEMIC_RECORDS: "This course has lessons, assignments, exams or enrollments. Remove those records before deleting the course.",
      STUDENT_HAS_RELATED_RECORDS: "This student has academic records and cannot be deleted.",
      FACULTY_HAS_RELATED_RECORDS: "This faculty member owns courses or other records and cannot be deleted.",
      LESSON_HAS_ACADEMIC_RECORDS: "This lesson has learning progress or materials and cannot be deleted.",
      ASSIGNMENT_HAS_SUBMISSIONS: "This assignment has submissions and cannot be deleted.",
      EXAM_HAS_ATTEMPTS: "This examination has student attempts and cannot be deleted.",
      EXAM_HAS_ATTEMPTS_QUESTIONS_LOCKED: "Question content is locked after a student has started the examination.",
      EMAIL_OR_ROLL_NUMBER_EXISTS: "That email or roll number is already in use.",
      EMAIL_OR_EMPLOYEE_ID_EXISTS: "That email or employee ID is already in use.",
      LESSON_SEQUENCE_EXISTS: "That lesson position is already used in this course.",
      ALREADY_ENROLLED: "This student is already enrolled in the course."
    };
    const message = messages[errorData?.error ?? ""] ?? errorData?.message ?? errorData?.error ?? `Request failed (${response.status})`;
    const fieldMessages = Object.values(errorData?.details?.fieldErrors ?? {}).flatMap(value => Array.isArray(value) ? value.filter((entry): entry is string => typeof entry === "string") : []);
    const formMessages = Array.isArray(errorData?.details?.formErrors) ? errorData.details.formErrors.filter((entry): entry is string => typeof entry === "string") : [];
    const details = [...fieldMessages, ...formMessages];
    throw new Error(details.length ? `${message}: ${details.join("; ")}` : message);
  }
  return (data ?? undefined) as T;
}

export type ManagementUser = {
  id: string;
  name: string;
  email: string;
  role: "ADMIN" | "FACULTY" | "STUDENT";
};

export type Department = { id: string; name: string; code: string };
export type Subject = { id: string; name: string; code: string; departmentId: string };
export type Course = {
  id: string;
  title: string;
  description?: string | null;
  subjectId: string;
  facultyId: string;
  isPublished: boolean;
  subject: { id: string; name: string; code: string };
  faculty: { id: string; user: { name: string } };
  _count?: { enrollments: number; lessons: number; assignments: number };
};
export type Student = {
  id: string;
  rollNumber: string;
  semester: number;
  admissionYear?: number | null;
  user: { id: string; name: string; email: string; isActive?: boolean };
  department: Department;
};
export type Faculty = {
  id: string;
  employeeId: string;
  user: { id: string; name: string; email: string; isActive?: boolean };
  department: Department;
};
export type Lesson = {
  id: string;
  courseId: string;
  title: string;
  content?: string | null;
  sequence: number;
  isPublished: boolean;
};
export type Assignment = {
  id: string;
  courseId: string;
  title: string;
  description?: string | null;
  dueDate: string;
  totalMarks: number;
  course?: { id: string; title: string };
};
export type ExamQuestion = {
  id?: string;
  questionText: string;
  questionType: "MCQ" | "DESCRIPTIVE";
  options?: string[] | null;
  correctAnswer?: string | null;
  marks: number;
};
export type Exam = {
  id: string;
  title: string;
  courseId: string;
  durationMin: number;
  totalMarks: number;
  isPublished: boolean;
  course: { id: string; title: string };
  questions?: ExamQuestion[];
  _count?: { questions: number; attempts: number };
};
export type Submission = {
  id: string;
  assignmentId: string;
  textAnswer?: string | null;
  submittedAt: string;
  marks?: number | null;
  feedback?: string | null;
  student: { rollNumber: string; user: { name: string; email: string } };
};
export type Enrollment = {
  id: string;
  enrolledAt: string;
  student: Student;
};
export type ExamAttempt = {
  id: string;
  score?: number | null;
  submittedAt?: string | null;
  student: { id: string; rollNumber: string; user: { name: string; email: string } };
  answers?: Record<string, { answer: string; awardedMarks: number | null; feedback?: string }>;
  exam?: { questions: Array<{ id: string; questionText: string; questionType: string; marks: number }> };
};
