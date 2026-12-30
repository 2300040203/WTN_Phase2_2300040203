"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import {
  ArrowLeft, BookOpen, ClipboardList, FileQuestion, GraduationCap,
  LayoutDashboard, LogOut, Menu, Users, X
} from "lucide-react";
import { managementRequest, type ManagementUser } from "./management-api";

const sections = [
  { key: "students", label: "Students", href: "/manage/students", icon: Users, roles: ["ADMIN"] },
  { key: "faculty", label: "Faculty", href: "/manage/faculty", icon: GraduationCap, roles: ["ADMIN"] },
  { key: "courses", label: "Courses", href: "/manage/courses", icon: BookOpen, roles: ["ADMIN", "FACULTY"] },
  { key: "marks", label: "Marks", href: "/manage/marks", icon: ClipboardList, roles: ["ADMIN", "FACULTY"] },
  { key: "lessons", label: "Lessons", href: "/manage/lessons", icon: LayoutDashboard, roles: ["ADMIN", "FACULTY"] },
  { key: "assignments", label: "Assignments", href: "/manage/assignments", icon: ClipboardList, roles: ["ADMIN", "FACULTY"] },
  { key: "examinations", label: "Examinations", href: "/manage/examinations", icon: FileQuestion, roles: ["ADMIN", "FACULTY"] }
] as const;

type ManagementSection = typeof sections[number]["key"];
type Session = { token: string; user: ManagementUser };
const SessionContext = createContext<Session | null>(null);

export function useManagementSession() {
  const session = useContext(SessionContext);
  if (!session) throw new Error("Management pages must be rendered inside ManagementShell.");
  return session;
}

export function ManagementShell({ section, children }: { section: string; children: ReactNode }) {
  const pathname = usePathname();
  const [session, setSession] = useState<Session | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "signed-out" | "forbidden" | "error">("loading");
  const [error, setError] = useState("");
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const token = sessionStorage.getItem("college-lms-token");
    if (!token) {
      setStatus("signed-out");
      return;
    }
    void managementRequest<ManagementUser>(token, "/users/me")
      .then(user => {
        if (user.role === "STUDENT") {
          setStatus("forbidden");
          return;
        }
        setSession({ token, user });
        setStatus("ready");
      })
      .catch(e => {
        setError(e instanceof Error ? e.message : "Unable to verify your account.");
        setStatus("error");
      });
  }, []);

  useEffect(() => setMobileOpen(false), [pathname]);

  function signOut() {
    sessionStorage.removeItem("college-lms-token");
    window.location.assign("/");
  }

  if (status !== "ready" || !session) {
    const title = status === "loading" ? "Checking your access" :
      status === "signed-out" ? "Sign in required" :
      status === "forbidden" ? "Management access is restricted" :
      "Unable to open management";
    const description = status === "loading" ? "Verifying your account and role..." :
      status === "signed-out" ? "Sign in with an administrator or faculty account to continue." :
      status === "forbidden" ? "Student accounts cannot access management tools." :
      error || "Your session could not be verified. Please sign in again.";
    return <main className="grid min-h-screen place-items-center bg-slate-100 p-5">
      <section className="w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-8 shadow-sm" aria-live="polite">
        <GraduationCap className="mb-4 text-indigo-700" size={30}/>
        <h1 className="text-xl font-bold text-slate-900">{title}</h1>
        <p className="mt-2 text-sm leading-6 text-slate-600">{description}</p>
        <Link href="/" className="mt-6 inline-flex items-center gap-2 rounded-xl bg-indigo-700 px-4 py-3 text-sm font-semibold text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2">
          <ArrowLeft size={16}/> Return to sign in
        </Link>
      </section>
    </main>;
  }

  const active = sections.find(item => item.key === section);
  const allowedSections = sections.filter(item => item.roles.some(role => role === session.user.role));
  const ActiveIcon = active?.icon ?? LayoutDashboard;

  return <SessionContext.Provider value={session}>
    <div className="min-h-screen bg-slate-100 text-slate-900 md:flex">
      {mobileOpen && <button className="fixed inset-0 z-30 bg-slate-950/50 md:hidden" aria-label="Close navigation" onClick={() => setMobileOpen(false)}/>}
      <aside className={`fixed inset-y-0 left-0 z-40 flex w-72 flex-col border-r border-slate-200 bg-white transition-transform md:sticky md:top-0 md:h-screen md:translate-x-0 ${mobileOpen ? "translate-x-0" : "-translate-x-full"}`}>
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-5">
          <Link href="/" className="flex items-center gap-3 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-indigo-700 text-white"><GraduationCap size={22}/></span>
            <span className="font-bold tracking-tight">Campus<span className="text-indigo-700">Learn</span><small className="block text-[10px] font-semibold tracking-[.14em] text-slate-500">ACADEMIC OPERATIONS</small></span>
          </Link>
          <button className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 md:hidden" aria-label="Close navigation" onClick={() => setMobileOpen(false)}><X size={19}/></button>
        </div>
        <div className="px-5 pb-3 pt-5">
          <p className="text-[11px] font-bold uppercase tracking-[.16em] text-slate-400">Workspace</p>
          <p className="mt-1 text-xs text-slate-500">Manage college learning operations</p>
        </div>
        <nav aria-label="Management navigation" className="flex-1 space-y-1 px-3 py-2">
          {allowedSections.map(item => {
            const Icon = item.icon;
            const selected = item.key === section;
            return <Link key={item.key} href={item.href} aria-current={selected ? "page" : undefined}
              className={`flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold transition focus:outline-none focus:ring-2 focus:ring-indigo-500 ${selected ? "bg-indigo-50 text-indigo-800" : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"}`}>
              <Icon size={18} aria-hidden="true"/>{item.label}
              {selected && <span className="ml-auto h-2 w-2 rounded-full bg-indigo-600" aria-hidden="true"/>}
            </Link>;
          })}
        </nav>
        <div className="border-t border-slate-100 p-4">
          <div className="mb-3 flex items-center gap-3 rounded-xl bg-slate-50 p-3">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-indigo-100 text-sm font-bold text-indigo-800">{session.user.name.slice(0, 1).toUpperCase()}</span>
            <div className="min-w-0"><p className="truncate text-sm font-semibold">{session.user.name}</p><p className="text-xs font-medium text-slate-500">{session.user.role}</p></div>
          </div>
          <button onClick={signOut} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-slate-600 hover:bg-rose-50 hover:text-rose-700 focus:outline-none focus:ring-2 focus:ring-indigo-500">
            <LogOut size={17}/> Sign out
          </button>
        </div>
      </aside>

      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-20 flex items-center justify-between border-b border-slate-200 bg-white/95 px-4 py-3 backdrop-blur sm:px-7">
          <div className="flex min-w-0 items-center gap-3">
            <button className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-indigo-500 md:hidden" aria-label="Open navigation" aria-expanded={mobileOpen} onClick={() => setMobileOpen(true)}><Menu size={19}/></button>
            <div className="min-w-0"><p className="text-xs font-semibold text-slate-500">College LMS / Management</p><h1 className="truncate text-lg font-bold sm:text-xl">{active?.label ?? "Management"}</h1></div>
          </div>
          <div className="flex items-center gap-2">
            <span className="hidden rounded-lg bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-700 sm:inline">LIVE DATA</span>
            <Link href="/" className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-indigo-500">
              <ArrowLeft size={15}/><span className="hidden sm:inline">Dashboard</span>
            </Link>
          </div>
        </header>
        <main className="mx-auto w-full max-w-[1500px] p-4 sm:p-6 lg:p-8">
          {active && <ManagementWorkspacePlaceholder section={section} icon={ActiveIcon}/>}
          {active ? children : <section className="rounded-2xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-900">Choose a management section from the navigation.</section>}
        </main>
      </div>
    </div>
  </SessionContext.Provider>;
}

function ManagementWorkspacePlaceholder({ section, icon: Icon }: { section: string; icon: typeof LayoutDashboard }) {
  return <div className="mb-5 flex items-start gap-3">
    <span className="rounded-xl border border-indigo-100 bg-white p-3 text-indigo-700 shadow-sm"><Icon size={20}/></span>
    <div><p className="text-xs font-bold uppercase tracking-[.14em] text-indigo-700">Operations console</p><p className="mt-1 text-sm text-slate-500">Verified {section} records from the LMS database</p></div>
  </div>;
}

export type { ManagementSection };
