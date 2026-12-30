"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { BookOpen, GraduationCap, ClipboardCheck, BrainCircuit, Users, CalendarDays, ArrowUpRight, LogOut, RefreshCw, ShieldCheck, UserRound, LibraryBig, BarChart3 } from "lucide-react";

const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api/v1";
type User = { id: string; name: string; email: string; role: "ADMIN" | "FACULTY" | "STUDENT" };
type CourseRow = { id: string; title: string; code?: string; subject?: string | { code: string; name: string }; faculty?: string | { user: { name: string } }; completed?: number; totalLessons?: number; _count?: { enrollments: number; assignments: number; lessons: number } };
type Summary = {
  role: string;
  metrics: Record<string, number>;
  courses?: CourseRow[];
  recentCourses?: Array<{ id: string; title: string; subject: { code: string; name: string }; faculty: { user: { name: string } }; _count: { enrollments: number } }>;
  upcomingAssignments?: Array<{ id: string; title: string; dueDate: string; course: { title: string } }>;
};
const metricMeta = [
  { key: "students", label: "Students", icon: Users },
  { key: "faculty", label: "Faculty", icon: GraduationCap },
  { key: "courses", label: "Courses", icon: BookOpen },
  { key: "pendingReviews", label: "Pending reviews", icon: ClipboardCheck },
  { key: "assignments", label: "Assignments", icon: ClipboardCheck },
  { key: "progress", label: "Learning progress", suffix: "%", icon: BrainCircuit },
  { key: "attendanceRate", label: "Attendance rate", suffix: "%", icon: CalendarDays },
  { key: "completedLessons", label: "Lessons completed", icon: BookOpen }
];

export default function Home() {
  const [email, setEmail] = useState("student@college.test");
  const [password, setPassword] = useState("Student@12345");
  const [token, setToken] = useState("");
  const [user, setUser] = useState<User | null>(null);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function loadDashboard(accessToken: string) {
    setLoading(true); setError("");
    try {
      const [meResponse, summaryResponse] = await Promise.all([
        fetch(`${API}/users/me`, { headers: { Authorization: `Bearer ${accessToken}` }, cache: "no-store" }),
        fetch(`${API}/dashboard/summary`, { headers: { Authorization: `Bearer ${accessToken}` }, cache: "no-store" })
      ]);
      const [me, data] = await Promise.all([meResponse.json(), summaryResponse.json()]);
      if (!meResponse.ok || !summaryResponse.ok) throw new Error(data.message || data.error || me.error || "Unable to load dashboard");
      setUser(me); setSummary(data); setToken(accessToken);
      sessionStorage.setItem("college-lms-token", accessToken);
    } catch (e) { setError(e instanceof Error ? e.message : "Request failed"); }
    finally { setLoading(false); }
  }

  async function login(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setLoading(true); setError("");
    try {
      const response = await fetch(`${API}/auth/login`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, password }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || data.error || "Login failed");
      await loadDashboard(data.accessToken);
    } catch (e) { setError(e instanceof Error ? e.message : "Login failed"); setLoading(false); }
  }

  useEffect(() => {
    const saved = sessionStorage.getItem("college-lms-token");
    if (saved) void loadDashboard(saved);
  }, []);

  function logout() {
    sessionStorage.removeItem("college-lms-token");
    setToken(""); setUser(null); setSummary(null); setError("");
  }

  if (!user || !summary) return <main className="grid min-h-screen place-items-center bg-slate-50 px-5 py-12">
    <section className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
      <div className="mb-7 flex items-center gap-3"><span className="rounded-xl bg-indigo-700 p-3 text-white"><GraduationCap size={25}/></span><div><p className="text-xl font-bold">Campus<span className="text-indigo-700">Learn</span></p><p className="text-xs tracking-wide text-slate-500">COLLEGE LEARNING MANAGEMENT SYSTEM</p></div></div>
      <h1 className="text-2xl font-bold text-slate-900">Sign in to your portal</h1>
      <p className="mt-2 text-sm text-slate-500">Use your college account to open the correct dashboard.</p>
      <form onSubmit={login} className="mt-6 space-y-4">
        <label className="block text-sm font-semibold">Email address<input type="email" required value={email} onChange={e=>setEmail(e.target.value)} className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3 font-normal outline-none focus:border-indigo-600" /></label>
        <label className="block text-sm font-semibold">Password<input type="password" required value={password} onChange={e=>setPassword(e.target.value)} className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3 font-normal outline-none focus:border-indigo-600" /></label>
        {error && <p role="alert" className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}
        <button disabled={loading} className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-700 px-4 py-3 font-semibold text-white hover:bg-indigo-800 disabled:opacity-60">{loading ? "Signing in..." : "Sign in"} <ArrowUpRight size={17}/></button>
      </form>
      <p className="mt-4 text-center text-sm text-slate-600">New student? <Link href="/register" className="font-semibold text-indigo-700 hover:underline">Create an account</Link></p>
      <div className="mt-6 rounded-xl bg-slate-50 p-4 text-xs leading-6 text-slate-600"><p className="mb-1 font-semibold text-slate-800">Local demo accounts</p>Admin: admin@college.test / Admin@12345<br/>Faculty: faculty@college.test / Faculty@12345<br/>Student: student@college.test / Student@12345</div>
    </section>
  </main>;

  const visibleMetrics = user.role === "ADMIN" ? metricMeta.filter(m => ["students","faculty","courses","assignments","pendingReviews"].includes(m.key))
    : user.role === "FACULTY" ? metricMeta.filter(m => ["courses","students","assignments","pendingReviews"].includes(m.key))
    : metricMeta.filter(m => ["courses","assignments","progress","attendanceRate","completedLessons"].includes(m.key));
  const courseRows: any[] = summary.recentCourses || summary.courses || [];

  return <main className="min-h-screen bg-slate-50">
    <header className="sticky top-0 z-10 border-b border-slate-200 bg-white/95 backdrop-blur"><div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4">
      <Link href="/" className="flex items-center gap-3 font-bold text-slate-900"><span className="rounded-xl bg-indigo-700 p-2 text-white"><GraduationCap size={22}/></span><span>Campus<span className="text-indigo-700">Learn</span><small className="block text-xs font-normal text-slate-500">COLLEGE LEARNING PORTAL</small></span></Link>
      <div className="flex items-center gap-3"><span className="hidden text-sm text-slate-600 sm:block">{user.email}</span><span className="rounded-lg bg-indigo-50 px-3 py-2 text-xs font-bold text-indigo-700">{user.role}</span><button onClick={logout} className="inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-semibold text-slate-600"><LogOut size={16}/> Sign out</button></div>
    </div></header>
    <div className="mx-auto max-w-7xl px-5 py-8">
      <section className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><p className="mb-2 text-sm font-semibold uppercase tracking-wider text-indigo-700">{user.role} workspace</p><h1 className="text-3xl font-bold tracking-tight text-slate-900">Welcome, {user.name}</h1><p className="mt-2 text-slate-500">Here is the latest information from your college LMS database.</p></div><button onClick={()=>loadDashboard(token)} disabled={loading} className="inline-flex items-center justify-center gap-2 rounded-xl border bg-white px-4 py-3 text-sm font-semibold text-slate-700"><RefreshCw size={16}/> Refresh data</button></section>
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{visibleMetrics.map(({key,label,icon:Icon,suffix})=><article key={key} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex items-center justify-between"><span className="text-sm text-slate-500">{label}</span><span className="rounded-xl bg-indigo-50 p-2 text-indigo-700"><Icon size={19}/></span></div><p className="mt-4 text-3xl font-bold tabular-nums">{summary.metrics[key] ?? 0}{suffix || ""}</p><p className="mt-1 text-xs text-slate-500">Live database value</p></article>)}</section>
      <section className="mt-8 grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"><div className="mb-5 flex items-center justify-between"><div><h2 className="text-lg font-bold">{user.role === "ADMIN" ? "Recently created courses" : "Your courses"}</h2><p className="text-sm text-slate-500">Course records retrieved from PostgreSQL</p></div><LibraryBig className="text-indigo-700"/></div>
          {courseRows.length ? <div className="space-y-3">{courseRows.map((course:any)=><Link href={`/courses/${course.id}`} key={course.id} className="block rounded-xl border border-slate-100 p-4 transition hover:border-indigo-300 hover:bg-indigo-50/30"><div className="flex flex-wrap items-start justify-between gap-2"><div><p className="text-xs font-semibold text-indigo-700">{course.code || course.subject?.code || "COURSE"} · {course.subject?.name || course.subject || ""}</p><h3 className="mt-1 font-semibold">{course.title}</h3><p className="mt-1 text-sm text-slate-500">{course.faculty?.user?.name || course.faculty || "Faculty not assigned"} </p></div><span className="rounded-lg bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">{course._count?.enrollments ?? course.totalLessons ?? 0} {user.role === "ADMIN" ? "enrolled" : "lessons"}</span></div>{user.role === "STUDENT" && <div className="mt-3"><div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-indigo-600" style={{width:`${course.totalLessons ? Math.round(((course.completed || 0)/course.totalLessons)*100) : 0}%`}}/></div><p className="mt-1 text-right text-xs text-slate-500">{course.completed || 0}/{course.totalLessons || 0} lessons completed</p></div>}</Link>)}</div> : <p className="rounded-xl border border-dashed p-8 text-center text-sm text-slate-500">No course records found for this account.</p>}
        </div>
        <aside className="space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"><div className="flex items-center gap-2"><ShieldCheck className="text-indigo-700"/><h2 className="font-bold">Account overview</h2></div><dl className="mt-4 space-y-3 text-sm"><div className="flex justify-between gap-3"><dt className="text-slate-500">Name</dt><dd className="font-medium">{user.name}</dd></div><div className="flex justify-between gap-3"><dt className="text-slate-500">Role</dt><dd className="font-medium">{user.role}</dd></div><div className="flex justify-between gap-3"><dt className="text-slate-500">Email</dt><dd className="max-w-[65%] truncate font-medium">{user.email}</dd></div></dl></div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex items-center gap-2"><ClipboardCheck className="text-indigo-700"/><h2 className="font-bold">Examinations</h2></div><p className="mt-2 text-sm text-slate-500">Create timed exams, take assessments and review results.</p><Link href="/exams" className="mt-4 inline-flex items-center gap-2 rounded-lg bg-indigo-700 px-4 py-2 text-sm font-semibold text-white">Open examinations <ArrowUpRight size={16}/></Link></div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex items-center gap-2"><BarChart3 className="text-indigo-700"/><h2 className="font-bold">Performance Analytics</h2></div><p className="mt-2 text-sm text-slate-500">Review attendance, learning progress and assessment performance.</p><Link href="/analytics" className="mt-4 inline-flex items-center gap-2 rounded-lg bg-indigo-700 px-4 py-2 text-sm font-semibold text-white">View analytics <ArrowUpRight size={16}/></Link></div>
          <div className="rounded-2xl bg-gradient-to-br from-indigo-800 to-blue-700 p-6 text-white shadow-sm"><div className="flex items-center gap-2"><BrainCircuit size={22}/><span className="font-semibold">AI Study Assistant</span></div><p className="mt-3 text-sm leading-6 text-indigo-100">Get explanations, examples and practice questions with the learning assistant.</p><Link href="/assistant" className="mt-5 inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2 text-sm font-semibold text-indigo-700">Open assistant <ArrowUpRight size={16}/></Link></div>
          {summary.upcomingAssignments && <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"><h2 className="font-bold">Upcoming deadlines</h2><div className="mt-4 space-y-4">{summary.upcomingAssignments.length ? summary.upcomingAssignments.map(a=><div key={a.id} className="flex gap-3 text-sm"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-amber-50 text-amber-700"><CalendarDays size={17}/></span><div><p className="font-semibold">{a.title}</p><p className="text-xs text-slate-500">{a.course.title} · {new Date(a.dueDate).toLocaleDateString()}</p></div></div>) : <p className="text-sm text-slate-500">No upcoming assignments.</p>}</div></div>}
        </aside>
      </section>
      <div className="mt-6 flex flex-wrap gap-3">{user.role !== "STUDENT" && <Link href={user.role === "ADMIN" ? "/manage/students" : "/manage/courses"} className="rounded-lg bg-indigo-700 px-4 py-2 text-sm font-semibold text-white">Management workspace</Link>}<Link href="/assignments" className="rounded-lg border bg-white px-4 py-2 text-sm font-semibold text-slate-700">Assignments</Link><Link href="/assistant" className="rounded-lg border bg-white px-4 py-2 text-sm font-semibold text-slate-700">AI assistant</Link></div>
      <footer className="mt-10 flex items-center justify-between border-t border-slate-200 py-6 text-xs text-slate-500"><span>© 2026 CampusLearn · Academic Learning Platform</span><span className="inline-flex items-center gap-1"><UserRound size={14}/> {user.role} workspace</span></footer>
    </div>
  </main>;
}
