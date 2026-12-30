"use client";

import { useEffect, useId, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import {
  Archive, BookOpen, Check, ClipboardList, Eye, FileQuestion, GraduationCap,
  LoaderCircle, Pencil, Plus, RefreshCw, Search, Trash2, Users, X
} from "lucide-react";
import { useManagementSession, type ManagementSection } from "./management-shell";
import { managementRequest, type Assignment, type Course, type Department, type Enrollment, type Exam, type ExamAttempt, type ExamQuestion, type Faculty, type Lesson, type Student, type Subject, type Submission } from "./management-api";
import { springGatewayRequest } from "../lib/spring-gateway";

const fieldClass = "mt-1 block w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-normal text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100";
const primaryButton = "inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-800 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50";
const secondaryButton = "inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-50";
const dangerButton = "inline-flex items-center justify-center gap-2 rounded-xl border border-rose-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-rose-700 transition hover:bg-rose-50 focus:outline-none focus:ring-2 focus:ring-rose-500 disabled:opacity-50";

type Props = { section: ManagementSection };
type PersonRow = {
  id: string;
  name: string;
  email: string;
  code: string;
  departmentId: string;
  departmentName: string;
  isActive: boolean;
  semester?: number;
  admissionYear?: number | null;
};
type PersonDraft = {
  name: string;
  email: string;
  password: string;
  code: string;
  departmentId: string;
  semester: string;
  admissionYear: string;
  isActive: boolean;
};
type ModalMode = "create" | "edit" | "view" | null;

export function ManagementWorkspace({ section }: Props) {
  switch (section) {
    case "students": return <PeopleWorkspace kind="students"/>;
    case "faculty": return <PeopleWorkspace kind="faculty"/>;
    case "courses": return <CoursesWorkspace/>;
    case "marks": return <MarksWorkspace/>;
    case "lessons": return <LessonsWorkspace/>;
    case "assignments": return <AssignmentsWorkspace/>;
    case "examinations": return <ExaminationsWorkspace/>;
  }
}

function Dialog({ open, title, onDismiss, children, size = "max-w-2xl" }: {
  open: boolean; title: string; onDismiss: () => void; children: ReactNode; size?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);
  return <dialog ref={ref} onCancel={event => { event.preventDefault(); onDismiss(); }}
    onClose={onDismiss}
    aria-labelledby={titleId}
    className={`m-auto max-h-[92vh] w-[calc(100%-1rem)] ${size} overflow-y-auto rounded-2xl border border-slate-200 bg-white p-0 text-slate-900 shadow-2xl backdrop:bg-slate-950/50`}>
    <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-5 py-4 sm:px-6">
      <div><h2 id={titleId} className="text-lg font-bold">{title}</h2><p className="mt-1 text-xs text-slate-500">Changes are saved to the LMS database.</p></div>
      <button type="button" onClick={onDismiss} aria-label="Close dialog" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"><X size={18}/></button>
    </div>
    <div className="p-5 sm:p-6">{children}</div>
  </dialog>;
}

function Notice({ error, notice, onDismiss }: { error: string; notice: string; onDismiss?: () => void }) {
  if (!error && !notice) return null;
  return <div className="space-y-3" aria-live="polite">
    {error && <div role="alert" className="flex items-start justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"><p>{error}</p>{onDismiss && <button type="button" aria-label="Dismiss error" onClick={onDismiss} className="shrink-0 rounded p-1 hover:bg-rose-100"><X size={15}/></button>}</div>}
    {notice && <div role="status" className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"><Check className="mt-0.5 shrink-0" size={16}/><p>{notice}</p></div>}
  </div>;
}

function PageHeading({ title, description, icon: Icon, action }: {
  title: string; description: string; icon: typeof Users; action: ReactNode;
}) {
  return <div className="mb-5 flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:p-6">
    <div className="flex items-center gap-3"><span className="rounded-xl bg-indigo-50 p-3 text-indigo-700"><Icon size={21}/></span><div><h2 className="text-xl font-bold tracking-tight">{title}</h2><p className="mt-1 text-sm text-slate-500">{description}</p></div></div>
    <div className="flex flex-wrap gap-2">{action}</div>
  </div>;
}

function SearchBox({ value, onChange, placeholder }: { value: string; onChange: (value: string) => void; placeholder: string }) {
  return <label className="relative block min-w-0 flex-1">
    <span className="sr-only">{placeholder}</span><Search size={17} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"/>
    <input value={value} onChange={event => onChange(event.target.value)} placeholder={placeholder} className={`${fieldClass} mt-0 pl-9`} type="search"/>
  </label>;
}

function LoadingState({ label = "Loading records from the LMS..." }: { label?: string }) {
  return <div role="status" className="flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white p-12 text-sm text-slate-500"><LoaderCircle className="animate-spin text-indigo-600" size={19}/>{label}</div>;
}

function EmptyState({ title, detail }: { title: string; detail: string }) {
  return <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center"><Archive className="mx-auto text-slate-400" size={26}/><h3 className="mt-3 font-semibold text-slate-800">{title}</h3><p className="mt-1 text-sm text-slate-500">{detail}</p></div>;
}

function StatusPill({ active, activeLabel = "Active", inactiveLabel = "Inactive" }: { active: boolean; activeLabel?: string; inactiveLabel?: string }) {
  return <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-bold ${active ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"}`}>{active ? activeLabel : inactiveLabel}</span>;
}

function ActionButton({ label, icon: Icon, onClick, tone = "default", disabled = false }: {
  label: string; icon: typeof Eye; onClick: () => void; tone?: "default" | "danger"; disabled?: boolean;
}) {
  return <button type="button" aria-label={label} title={label} disabled={disabled} onClick={onClick}
    className={`rounded-lg p-2 focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-40 ${tone === "danger" ? "text-rose-600 hover:bg-rose-50" : "text-slate-500 hover:bg-indigo-50 hover:text-indigo-700"}`}>
    <Icon size={16}/>
  </button>;
}

function ConfirmDelete({ label, open, busy, onDismiss, onConfirm }: {
  label: string; open: boolean; busy: boolean; onDismiss: () => void; onConfirm: () => void;
}) {
  return <Dialog open={open} title={`Delete ${label}?`} onDismiss={onDismiss} size="max-w-md">
    <p className="text-sm leading-6 text-slate-600">This action cannot be undone. If this record has dependent academic data, the server will preserve it and return a conflict instead.</p>
    <div className="mt-6 flex justify-end gap-2"><button className={secondaryButton} type="button" onClick={onDismiss}>Cancel</button><button className={dangerButton} type="button" disabled={busy} onClick={onConfirm}><Trash2 size={15}/>{busy ? "Deleting..." : "Delete record"}</button></div>
  </Dialog>;
}

function PeopleWorkspace({ kind }: { kind: "students" | "faculty" }) {
  const { token } = useManagementSession();
  const isStudent = kind === "students";
  const label = isStudent ? "Student" : "Faculty";
  const [rows, setRows] = useState<PersonRow[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [search, setSearch] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState("");
  const [semesterFilter, setSemesterFilter] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [mode, setMode] = useState<ModalMode>(null);
  const [selected, setSelected] = useState<PersonRow | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<PersonRow | null>(null);
  const [draft, setDraft] = useState<PersonDraft>({ name: "", email: "", password: "", code: "", departmentId: "", semester: "1", admissionYear: "", isActive: true });

  async function load() {
    setLoading(true); setError("");
    try {
      const [records, departmentRows] = await Promise.all([
        managementRequest<(Student | Faculty)[]>(token, `/${kind}`),
        managementRequest<Department[]>(token, "/departments")
      ]);
      setDepartments(departmentRows);
      setRows(records.map(record => {
        if (isStudent) {
          const row = record as Student;
          return { id: row.id, name: row.user.name, email: row.user.email, code: row.rollNumber, departmentId: row.department.id, departmentName: `${row.department.code} · ${row.department.name}`, isActive: row.user.isActive ?? true, semester: row.semester, admissionYear: row.admissionYear };
        }
        const row = record as Faculty;
        return { id: row.id, name: row.user.name, email: row.user.email, code: row.employeeId, departmentId: row.department.id, departmentName: `${row.department.code} · ${row.department.name}`, isActive: row.user.isActive ?? true };
      }));
    } catch (e) { setError(e instanceof Error ? e.message : `Unable to load ${kind}.`); }
    finally { setLoading(false); }
  }
  useEffect(() => { void load(); }, [token, kind]);

  const filtered = useMemo(() => rows.filter(row => {
    const term = search.trim().toLowerCase();
    const matchesSearch = !term || `${row.name} ${row.email} ${row.code} ${row.departmentName}`.toLowerCase().includes(term);
    return matchesSearch && (!departmentFilter || row.departmentId === departmentFilter) && (!isStudent || !semesterFilter || row.semester === Number(semesterFilter));
  }), [rows, search, departmentFilter, semesterFilter, isStudent]);

  function resetDraft() {
    setDraft({ name: "", email: "", password: "", code: "", departmentId: departments[0]?.id ?? "", semester: "1", admissionYear: "", isActive: true });
  }
  function openCreate() { setSelected(null); resetDraft(); setMode("create"); setError(""); }
  function openEdit(row: PersonRow) {
    setSelected(row);
    setDraft({ name: row.name, email: row.email, password: "", code: row.code, departmentId: row.departmentId, semester: String(row.semester ?? 1), admissionYear: row.admissionYear ? String(row.admissionYear) : "", isActive: row.isActive });
    setMode("edit"); setError("");
  }
  async function openView(row: PersonRow) {
    setSelected(row); setMode("view"); setError("");
    try {
      const record = await managementRequest<Student | Faculty>(token, `/${kind}/${row.id}`);
      if (isStudent) {
        const student = record as Student;
        setSelected({ id: student.id, name: student.user.name, email: student.user.email, code: student.rollNumber, departmentId: student.department.id, departmentName: `${student.department.code} · ${student.department.name}`, isActive: student.user.isActive ?? true, semester: student.semester, admissionYear: student.admissionYear });
      } else {
        const faculty = record as Faculty;
        setSelected({ id: faculty.id, name: faculty.user.name, email: faculty.user.email, code: faculty.employeeId, departmentId: faculty.department.id, departmentName: `${faculty.department.code} · ${faculty.department.name}`, isActive: faculty.user.isActive ?? true });
      }
    } catch (e) { setError(e instanceof Error ? e.message : `Unable to load ${label.toLowerCase()} details.`); }
  }
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError(""); setNotice("");
    const common = { name: draft.name.trim(), email: draft.email.trim(), departmentId: draft.departmentId };
    const payload = isStudent ? {
      ...common, rollNumber: draft.code.trim(), semester: Number(draft.semester),
      ...(mode === "create"
        ? { password: draft.password, ...(draft.admissionYear ? { admissionYear: Number(draft.admissionYear) } : {}) }
        : { isActive: draft.isActive, admissionYear: draft.admissionYear ? Number(draft.admissionYear) : null })
    } : {
      ...common, employeeId: draft.code.trim(),
      ...(mode === "create" ? { password: draft.password } : { isActive: draft.isActive })
    };
    try {
      if (mode === "edit" && selected) await managementRequest(token, `/${kind}/${selected.id}`, { method: "PATCH", body: JSON.stringify(payload) });
      else await managementRequest(token, `/${kind}`, { method: "POST", body: JSON.stringify(payload) });
      setMode(null); setNotice(`${label} ${mode === "edit" ? "updated" : "created"} successfully.`); await load();
    } catch (e) { setError(e instanceof Error ? e.message : `Unable to save ${label.toLowerCase()}.`); }
    finally { setBusy(false); }
  }
  async function remove() {
    if (!deleteTarget) return;
    setBusy(true); setError(""); setNotice("");
    try {
      await managementRequest<void>(token, `/${kind}/${deleteTarget.id}`, { method: "DELETE" });
      setDeleteTarget(null); setNotice(`${label} deleted successfully.`); await load();
    } catch (e) { setError(e instanceof Error ? e.message : `Unable to delete ${label.toLowerCase()}.`); }
    finally { setBusy(false); }
  }

  return <section>
    <PageHeading title={`${label} directory`} description={`Search, review and maintain live ${kind} profiles.`} icon={isStudent ? Users : GraduationCap}
      action={<><button type="button" onClick={() => void load()} disabled={loading} className={secondaryButton}><RefreshCw size={15} className={loading ? "animate-spin" : ""}/>Refresh</button><button type="button" onClick={openCreate} className={primaryButton}><Plus size={16}/>Add {label.toLowerCase()}</button></>}/>
    <Notice error={error} notice={notice} onDismiss={() => setError("")}/>
    <section className="mt-5 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5" aria-label={`${label} filters`}>
      <div className="flex flex-col gap-3 md:flex-row"><SearchBox value={search} onChange={setSearch} placeholder={`Search ${kind} by name, email or ${isStudent ? "roll number" : "employee ID"}`}/>
        <label className="min-w-48"><span className="sr-only">Filter by department</span><select value={departmentFilter} onChange={e => setDepartmentFilter(e.target.value)} className={`${fieldClass} mt-0`}><option value="">All departments</option>{departments.map(d=><option key={d.id} value={d.id}>{d.code} · {d.name}</option>)}</select></label>
        {isStudent && <label className="min-w-36"><span className="sr-only">Filter by semester</span><select value={semesterFilter} onChange={e => setSemesterFilter(e.target.value)} className={`${fieldClass} mt-0`}><option value="">All semesters</option>{Array.from({ length: 12 }, (_, i) => i + 1).map(n=><option key={n} value={n}>Semester {n}</option>)}</select></label>}
      </div>
      <p className="mt-3 text-xs text-slate-500" aria-live="polite">Showing {filtered.length} of {rows.length} records</p>
    </section>
    <div className="mt-4">
      {loading ? <LoadingState label={`Loading ${kind}...`}/> : !filtered.length ? <EmptyState title={rows.length ? "No matching records" : `No ${kind} found`} detail={rows.length ? "Adjust your search or filters." : `Add a ${label.toLowerCase()} to begin managing this directory.`}/> :
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="overflow-x-auto"><table className="w-full min-w-[760px] text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500"><tr><th className="px-5 py-3.5">Name / {isStudent ? "Roll number" : "Employee ID"}</th><th className="px-5 py-3.5">Email</th><th className="px-5 py-3.5">Department</th>{isStudent && <th className="px-5 py-3.5">Semester</th>}<th className="px-5 py-3.5">Status</th><th className="px-5 py-3.5 text-right">Actions</th></tr></thead>
            <tbody className="divide-y divide-slate-100">{filtered.map(row=><tr key={row.id} className="hover:bg-slate-50/70">
              <td className="px-5 py-4"><p className="font-semibold text-slate-900">{row.name}</p><p className="mt-0.5 text-xs text-slate-500">{row.code}</p></td><td className="px-5 py-4 text-slate-600">{row.email}</td><td className="px-5 py-4 text-slate-600">{row.departmentName}</td>{isStudent&&<td className="px-5 py-4 text-slate-600">{row.semester}</td>}<td className="px-5 py-4"><StatusPill active={row.isActive}/></td>
              <td className="px-5 py-4"><div className="flex justify-end gap-1"><ActionButton label={`View ${label.toLowerCase()} details`} icon={Eye} onClick={()=>void openView(row)}/><ActionButton label={`Edit ${label.toLowerCase()}`} icon={Pencil} onClick={()=>openEdit(row)}/><ActionButton label={`Delete ${label.toLowerCase()}`} icon={Trash2} tone="danger" onClick={()=>{setDeleteTarget(row);setError("");}}/></div></td>
            </tr>)}</tbody>
          </table></div>
        </div>}
    </div>

    <Dialog open={mode === "view"} title={`${label} details`} onDismiss={() => setMode(null)} size="max-w-xl">
      {selected && <dl className="grid gap-4 sm:grid-cols-2">{[
        ["Name", selected.name], ["Email", selected.email], [isStudent ? "Roll number" : "Employee ID", selected.code],
        ["Department", selected.departmentName], ...(isStudent ? [["Semester", String(selected.semester)], ["Admission year", selected.admissionYear ? String(selected.admissionYear) : "Not recorded"]] : []),
        ["Account status", selected.isActive ? "Active" : "Inactive"]
      ].map(([term, value])=><div key={term} className="rounded-xl bg-slate-50 p-4"><dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">{term}</dt><dd className="mt-1 break-words text-sm font-semibold text-slate-900">{value}</dd></div>)}</dl>}
      {error && <p role="alert" className="mt-4 text-sm text-rose-700">{error}</p>}
      <div className="mt-5 flex justify-end"><button type="button" onClick={() => setMode(null)} className={secondaryButton}>Close</button></div>
    </Dialog>

    <Dialog open={mode === "create" || mode === "edit"} title={`${mode === "edit" ? "Edit" : "Add"} ${label.toLowerCase()}`} onDismiss={() => setMode(null)}>
      <form onSubmit={save} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="text-sm font-semibold">Full name<input className={fieldClass} required minLength={2} maxLength={100} value={draft.name} onChange={e=>setDraft({...draft,name:e.target.value})}/></label>
          <label className="text-sm font-semibold">Email address<input type="email" className={fieldClass} required maxLength={254} value={draft.email} onChange={e=>setDraft({...draft,email:e.target.value})}/></label>
          <label className="text-sm font-semibold">{isStudent ? "Roll number" : "Employee ID"}<input className={fieldClass} required minLength={2} maxLength={32} value={draft.code} onChange={e=>setDraft({...draft,code:e.target.value})}/></label>
          <label className="text-sm font-semibold">Department<select className={fieldClass} required value={draft.departmentId} onChange={e=>setDraft({...draft,departmentId:e.target.value})}><option value="">Select department</option>{departments.map(d=><option key={d.id} value={d.id}>{d.code} · {d.name}</option>)}</select></label>
          {isStudent && <>
            <label className="text-sm font-semibold">Semester<select required className={fieldClass} value={draft.semester} onChange={e=>setDraft({...draft,semester:e.target.value})}>{Array.from({ length: 12 }, (_, i) => i + 1).map(n=><option key={n} value={n}>{n}</option>)}</select></label>
            <label className="text-sm font-semibold">Admission year (optional)<input type="number" min="1900" max={new Date().getFullYear()+1} className={fieldClass} value={draft.admissionYear} onChange={e=>setDraft({...draft,admissionYear:e.target.value})}/></label>
          </>}
          {mode === "create" && <label className="text-sm font-semibold sm:col-span-2">Temporary password<input type="password" className={fieldClass} required minLength={8} maxLength={128} autoComplete="new-password" value={draft.password} onChange={e=>setDraft({...draft,password:e.target.value})}/><span className="mt-1 block text-xs font-normal text-slate-500">At least 8 characters; stored securely by the API.</span></label>}
          {mode === "edit" && <label className="flex items-center gap-3 rounded-xl border border-slate-200 p-3 text-sm font-semibold sm:col-span-2"><input type="checkbox" checked={draft.isActive} onChange={e=>setDraft({...draft,isActive:e.target.checked})} className="h-4 w-4 accent-indigo-700"/>Account is active</label>}
        </div>
        <Notice error={error} notice="" onDismiss={() => setError("")}/>
        <div className="flex justify-end gap-2 border-t border-slate-100 pt-4"><button type="button" onClick={() => setMode(null)} className={secondaryButton}>Cancel</button><button disabled={busy || !departments.length} className={primaryButton}>{busy ? "Saving..." : mode === "edit" ? "Save changes" : `Create ${label.toLowerCase()}`}</button></div>
      </form>
    </Dialog>
    <ConfirmDelete label={label.toLowerCase()} open={!!deleteTarget} busy={busy} onDismiss={() => setDeleteTarget(null)} onConfirm={() => void remove()}/>
  </section>;
}

type MarkRecord = {
  id: string;
  studentId: string;
  courseId: string | null;
  assessment: string;
  score: number;
  maxScore: number;
  percentage: number;
  createdAt: string;
  updatedAt: string;
};
type MarkPage = { items: MarkRecord[]; totalElements: number; totalPages: number; page: number; size: number };
type MarkStudentOption = { id: string; studentName: string; email: string };
type MarkCourseOption = { id: string; code: string; name: string };
type StudentEventNotification = {
  id: string;
  studentId: string;
  studentName: string;
  email: string;
  department: string | null;
  occurredAt: string;
  createdAt: string;
};

function MarksWorkspace() {
  const { token, user } = useManagementSession();
  const isAdmin = user.role === "ADMIN";
  const [calculatorScore, setCalculatorScore] = useState("");
  const [calculatorMax, setCalculatorMax] = useState("100");
  const [marks, setMarks] = useState<MarkRecord[]>([]);
  const [notifications, setNotifications] = useState<StudentEventNotification[]>([]);
  const [students, setStudents] = useState<MarkStudentOption[]>([]);
  const [courses, setCourses] = useState<MarkCourseOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [mode, setMode] = useState<"create" | "edit" | "view" | null>(null);
  const [selected, setSelected] = useState<MarkRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<MarkRecord | null>(null);
  const [draft, setDraft] = useState({ studentId: "", courseId: "", assessment: "", score: "", maxScore: "100" });

  async function load() {
    setLoading(true); setError("");
    try {
      const [markPage, studentPage, coursePage] = await Promise.all([
        springGatewayRequest("/api/v1/marks?size=100&sortBy=createdAt&direction=desc", token) as Promise<MarkPage>,
        springGatewayRequest("/api/v1/students?size=100", token) as Promise<{ items: Array<{ id: string; studentName: string; email: string }> }>,
        springGatewayRequest("/api/v1/courses?size=100", token) as Promise<{ items: MarkCourseOption[] }>
      ]);
      let notificationRows: StudentEventNotification[] = [];
      try {
        notificationRows = await springGatewayRequest("/api/v1/notifications/student-events", token) as StudentEventNotification[];
      } catch {
        notificationRows = [];
      }
      setMarks(markPage.items);
      setNotifications(notificationRows);
      setStudents(studentPage.items);
      setCourses(coursePage.items);
      setDraft(old => ({
        ...old,
        studentId: old.studentId || studentPage.items[0]?.id || "",
        courseId: old.courseId || coursePage.items[0]?.id || ""
      }));
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to load marks."); }
    finally { setLoading(false); }
  }

  useEffect(() => { void load(); }, [token]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return marks.filter(mark =>
      !term ||
      mark.assessment.toLowerCase().includes(term) ||
      mark.studentId.toLowerCase().includes(term) ||
      (mark.courseId ?? "").toLowerCase().includes(term)
    );
  }, [marks, search]);

  function startCreate() {
    setSelected(null);
    setDraft({ studentId: students[0]?.id ?? "", courseId: courses[0]?.id ?? "", assessment: "", score: "", maxScore: "100" });
    setMode("create"); setError("");
  }

  function startEdit(mark: MarkRecord) {
    setSelected(mark);
    setDraft({
      studentId: mark.studentId,
      courseId: mark.courseId ?? "",
      assessment: mark.assessment,
      score: String(mark.score),
      maxScore: String(mark.maxScore)
    });
    setMode("edit"); setError("");
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError(""); setNotice("");
    const score = Number(draft.score);
    const maxScore = Number(draft.maxScore);
    if (!draft.assessment.trim() || !draft.studentId || !Number.isFinite(score) || !Number.isFinite(maxScore) || score < 0 || maxScore <= 0 || score > maxScore) {
      setError("Enter a valid assessment, student, score and maximum score.");
      setBusy(false);
      return;
    }
    const payload = {
      studentId: draft.studentId,
      courseId: draft.courseId || null,
      assessment: draft.assessment.trim(),
      score,
      maxScore
    };
    try {
      if (mode === "edit" && selected) {
        await springGatewayRequest(`/api/v1/marks/${selected.id}`, token, { method: "PUT", body: JSON.stringify(payload) });
        setNotice("Mark updated successfully.");
      } else {
        await springGatewayRequest("/api/v1/marks", token, { method: "POST", body: JSON.stringify(payload) });
        setNotice("Mark created successfully.");
      }
      setMode(null); await load();
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to save mark."); }
    finally { setBusy(false); }
  }

  async function removeMark() {
    if (!deleteTarget) return;
    setBusy(true); setError(""); setNotice("");
    try {
      await springGatewayRequest(`/api/v1/marks/${deleteTarget.id}`, token, { method: "DELETE" });
      setDeleteTarget(null); setNotice("Mark deleted successfully."); await load();
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to delete mark."); }
    finally { setBusy(false); }
  }

  function studentLabel(studentId: string) {
    const student = students.find(item => item.id === studentId);
    return student ? `${student.studentName} · ${student.email}` : studentId;
  }

  function courseLabel(courseId: string | null) {
    if (!courseId) return "No course";
    const course = courses.find(item => item.id === courseId);
    return course ? `${course.code} · ${course.name}` : courseId;
  }

  return <section>
    <PageHeading title="Marks management" description="Create, review and maintain student assessment marks." icon={ClipboardList}
      action={<><button type="button" onClick={() => void load()} disabled={loading} className={secondaryButton}><RefreshCw size={15} className={loading ? "animate-spin" : ""}/>Refresh</button><button type="button" onClick={startCreate} disabled={!students.length} className={primaryButton}><Plus size={16}/>Add mark</button></>}/>
    <Notice error={error} notice={notice} onDismiss={() => setError("")}/>
    <section className="mt-5 grid gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-[1fr_1fr_1fr]" aria-label="Marks calculator">
      <label className="text-sm font-semibold">Calculator score<input type="number" min="0" step="0.01" className={fieldClass} value={calculatorScore} onChange={e=>setCalculatorScore(e.target.value)}/></label>
      <label className="text-sm font-semibold">Calculator maximum<input type="number" min="0.01" step="0.01" className={fieldClass} value={calculatorMax} onChange={e=>setCalculatorMax(e.target.value)}/></label>
      <div className="flex items-end">
        {(() => {
          const score = Number(calculatorScore);
          const max = Number(calculatorMax);
          if (!Number.isFinite(score) || !Number.isFinite(max) || max <= 0 || score < 0 || score > max) {
            return <p className="w-full rounded-xl bg-slate-50 px-4 py-3 text-sm text-slate-500">Enter valid marks.</p>;
          }
          const percentage = Math.round((score / max) * 100);
          return <p className={`w-full rounded-xl px-4 py-3 text-sm font-bold ${percentage >= 40 ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"}`}>{percentage}% · {percentage >= 40 ? "Pass" : "Fail"}</p>;
        })()}
      </div>
    </section>
    {notifications.length > 0 && <section className="mt-5 rounded-2xl border border-indigo-100 bg-indigo-50/40 p-4 sm:p-5" aria-label="Student registration notifications">
      <h3 className="font-semibold text-indigo-950">Student registration notifications</h3>
      <div className="mt-3 grid gap-2 md:grid-cols-2">
        {notifications.slice(0, 4).map(notification =>
          <article key={notification.id} className="rounded-xl border border-indigo-100 bg-white p-3 text-sm">
            <p className="font-semibold text-slate-900">{notification.studentName}</p>
            <p className="mt-1 text-xs text-slate-500">{notification.email} · {notification.department || "No department"}</p>
          </article>
        )}
      </div>
    </section>}
    <div className="mt-5 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <SearchBox value={search} onChange={setSearch} placeholder="Search assessment or student"/>
      <p className="mt-3 text-xs text-slate-500">Showing {filtered.length} of {marks.length} marks</p>
    </div>
    <div className="mt-4">
      {loading ? <LoadingState label="Loading marks..."/> : !filtered.length ? <EmptyState title={marks.length ? "No matching marks" : "No marks found"} detail="Add a mark to begin managing student assessments."/> :
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"><div className="overflow-x-auto"><table className="w-full min-w-[820px] text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500"><tr><th className="px-5 py-3.5">Assessment</th><th className="px-5 py-3.5">Student</th><th className="px-5 py-3.5">Course</th><th className="px-5 py-3.5">Score</th><th className="px-5 py-3.5">Percentage</th><th className="px-5 py-3.5 text-right">Actions</th></tr></thead>
          <tbody className="divide-y divide-slate-100">{filtered.map(mark=><tr key={mark.id} className="hover:bg-slate-50/70">
            <td className="px-5 py-4 font-semibold">{mark.assessment}</td>
            <td className="px-5 py-4 text-slate-600">{studentLabel(mark.studentId)}</td>
            <td className="px-5 py-4 text-slate-600">{courseLabel(mark.courseId)}</td>
            <td className="px-5 py-4 tabular-nums">{mark.score}/{mark.maxScore}</td>
            <td className="px-5 py-4"><StatusPill active={mark.percentage >= 40} activeLabel={`${Math.round(mark.percentage)}% Pass`} inactiveLabel={`${Math.round(mark.percentage)}%`}/></td>
            <td className="px-5 py-4"><div className="flex justify-end gap-1"><ActionButton label="View mark details" icon={Eye} onClick={()=>{setSelected(mark);setMode("view");}}/><ActionButton label="Edit mark" icon={Pencil} onClick={()=>startEdit(mark)}/>{isAdmin && <ActionButton label="Delete mark" icon={Trash2} tone="danger" onClick={()=>setDeleteTarget(mark)}/>}</div></td>
          </tr>)}</tbody>
        </table></div></div>}
    </div>

    <Dialog open={mode === "view"} title="Mark details" onDismiss={()=>setMode(null)} size="max-w-xl">
      {selected && <dl className="grid gap-4 sm:grid-cols-2">
        {[["Assessment",selected.assessment],["Student",studentLabel(selected.studentId)],["Course",courseLabel(selected.courseId)],["Score",`${selected.score}/${selected.maxScore}`],["Percentage",`${selected.percentage}%`]].map(([term,value])=><div key={term} className="rounded-xl bg-slate-50 p-4"><dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">{term}</dt><dd className="mt-1 break-words text-sm font-semibold">{value}</dd></div>)}
      </dl>}
      <div className="mt-5 flex justify-end"><button type="button" onClick={()=>setMode(null)} className={secondaryButton}>Close</button></div>
    </Dialog>

    <Dialog open={mode === "create" || mode === "edit"} title={`${mode === "edit" ? "Edit" : "Add"} mark`} onDismiss={()=>setMode(null)}>
      <form onSubmit={save} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="text-sm font-semibold sm:col-span-2">Assessment<input required minLength={2} maxLength={200} className={fieldClass} value={draft.assessment} onChange={e=>setDraft({...draft,assessment:e.target.value})}/></label>
          <label className="text-sm font-semibold">Student<select required className={fieldClass} value={draft.studentId} onChange={e=>setDraft({...draft,studentId:e.target.value})}><option value="">Select student</option>{students.map(student=><option key={student.id} value={student.id}>{student.studentName} · {student.email}</option>)}</select></label>
          <label className="text-sm font-semibold">Course<select className={fieldClass} value={draft.courseId} onChange={e=>setDraft({...draft,courseId:e.target.value})}><option value="">No course</option>{courses.map(course=><option key={course.id} value={course.id}>{course.code} · {course.name}</option>)}</select></label>
          <label className="text-sm font-semibold">Score<input required type="number" min="0" step="0.01" className={fieldClass} value={draft.score} onChange={e=>setDraft({...draft,score:e.target.value})}/></label>
          <label className="text-sm font-semibold">Maximum score<input required type="number" min="0.01" step="0.01" className={fieldClass} value={draft.maxScore} onChange={e=>setDraft({...draft,maxScore:e.target.value})}/></label>
        </div>
        <Notice error={error} notice="" onDismiss={()=>setError("")}/>
        <div className="flex justify-end gap-2 border-t border-slate-100 pt-4"><button type="button" onClick={()=>setMode(null)} className={secondaryButton}>Cancel</button><button disabled={busy} className={primaryButton}>{busy ? "Saving..." : mode === "edit" ? "Save changes" : "Create mark"}</button></div>
      </form>
    </Dialog>
    <ConfirmDelete label="mark" open={!!deleteTarget} busy={busy} onDismiss={()=>setDeleteTarget(null)} onConfirm={()=>void removeMark()}/>
  </section>;
}

function CoursesWorkspace() {
  const { token, user } = useManagementSession();
  const isAdmin = user.role === "ADMIN";
  const [courses, setCourses] = useState<Course[]>([]);
  const [faculties, setFaculties] = useState<Faculty[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [mode, setMode] = useState<"create" | "edit" | null>(null);
  const [selected, setSelected] = useState<Course | null>(null);
  const [detail, setDetail] = useState<Course | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Course | null>(null);
  const [draft, setDraft] = useState({ title: "", description: "", subjectId: "", facultyId: "", isPublished: false });
  const [enrollmentCourse, setEnrollmentCourse] = useState<Course | null>(null);
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [studentId, setStudentId] = useState("");
  const [enrollmentBusy, setEnrollmentBusy] = useState(false);
  const [removeEnrollment, setRemoveEnrollment] = useState<Enrollment | null>(null);

  async function load() {
    setLoading(true); setError("");
    try {
      const facultyRequest = isAdmin
        ? managementRequest<Faculty[]>(token, "/faculty")
        : managementRequest<Faculty>(token, "/faculty/me").then(faculty => [faculty]);
      const [courseRows, subjectRows, facultyRows] = await Promise.all([
        managementRequest<Course[]>(token, "/courses"),
        managementRequest<Subject[]>(token, "/subjects"),
        facultyRequest
      ]);
      setCourses(courseRows); setSubjects(subjectRows); setFaculties(facultyRows);
      setDraft(old => ({ ...old, facultyId: old.facultyId || facultyRows[0]?.id || "", subjectId: old.subjectId || subjectRows[0]?.id || "" }));
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to load courses."); }
    finally { setLoading(false); }
  }
  useEffect(() => { void load(); }, [token, isAdmin]);

  const filtered = useMemo(() => courses.filter(course => {
    const term = search.trim().toLowerCase();
    const matchesTerm = !term || `${course.title} ${course.subject?.code} ${course.subject?.name} ${course.faculty?.user?.name}`.toLowerCase().includes(term);
    return matchesTerm && (!statusFilter || String(course.isPublished) === statusFilter);
  }), [courses, search, statusFilter]);

  function startCreate() {
    setSelected(null); setDraft({ title: "", description: "", subjectId: subjects[0]?.id ?? "", facultyId: faculties[0]?.id ?? "", isPublished: false });
    setMode("create"); setError("");
  }
  function startEdit(course: Course) {
    setSelected(course); setDraft({ title: course.title, description: course.description ?? "", subjectId: course.subjectId, facultyId: course.facultyId, isPublished: course.isPublished });
    setMode("edit"); setError("");
  }
  async function viewCourse(course: Course) {
    setError("");
    try { setDetail(await managementRequest<Course>(token, `/courses/${course.id}`)); }
    catch (e) { setError(e instanceof Error ? e.message : "Unable to load course details."); }
  }
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError(""); setNotice("");
    const payload = { title: draft.title.trim(), description: draft.description.trim() || undefined, subjectId: draft.subjectId, facultyId: draft.facultyId, isPublished: draft.isPublished };
    try {
      if (mode === "edit" && selected) await managementRequest(token, `/courses/${selected.id}`, { method: "PATCH", body: JSON.stringify(payload) });
      else await managementRequest(token, "/courses", { method: "POST", body: JSON.stringify(payload) });
      setMode(null); setNotice(`Course ${mode === "edit" ? "updated" : "created"} successfully.`); await load();
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to save course."); }
    finally { setBusy(false); }
  }
  async function removeCourse() {
    if (!deleteTarget) return;
    setBusy(true); setError(""); setNotice("");
    try {
      await managementRequest<void>(token, `/courses/${deleteTarget.id}`, { method: "DELETE" });
      setDeleteTarget(null); setNotice("Course deleted successfully."); await load();
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to delete course."); }
    finally { setBusy(false); }
  }
  async function openEnrollments(course: Course) {
    setEnrollmentCourse(course); setEnrollments([]); setStudents([]); setStudentId(""); setEnrollmentBusy(true); setError("");
    try {
      const rosterRequest = managementRequest<Enrollment[]>(token, `/courses/${course.id}/enrollments`);
      const [roster, studentRows] = await Promise.all([
        rosterRequest,
        isAdmin ? managementRequest<Student[]>(token, "/students") : Promise.resolve([])
      ]);
      setEnrollments(roster); setStudents(studentRows);
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to load course enrollment."); }
    finally { setEnrollmentBusy(false); }
  }
  async function enrollStudent(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!enrollmentCourse || !studentId) return;
    setEnrollmentBusy(true); setError(""); setNotice("");
    try {
      await managementRequest(token, `/courses/${enrollmentCourse.id}/enrollments`, { method: "POST", body: JSON.stringify({ studentId }) });
      setNotice("Student enrolled successfully.");
      const roster = await managementRequest<Enrollment[]>(token, `/courses/${enrollmentCourse.id}/enrollments`);
      setEnrollments(roster); setStudentId(""); await load();
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to enroll student."); }
    finally { setEnrollmentBusy(false); }
  }
  async function unenroll() {
    if (!enrollmentCourse || !removeEnrollment) return;
    setEnrollmentBusy(true); setError(""); setNotice("");
    try {
      await managementRequest<void>(token, `/courses/${enrollmentCourse.id}/enrollments/${removeEnrollment.student.id}`, { method: "DELETE" });
      setRemoveEnrollment(null); setNotice("Student removed from this course. Academic history was preserved.");
      setEnrollments(await managementRequest<Enrollment[]>(token, `/courses/${enrollmentCourse.id}/enrollments`)); await load();
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to update enrollment."); }
    finally { setEnrollmentBusy(false); }
  }
  const enrolledIds = new Set(enrollments.map(enrollment => enrollment.student.id));
  const availableStudents = students.filter(student => !enrolledIds.has(student.id));

  return <section>
    <PageHeading title="Course catalogue" description="Create courses, assign teaching staff and manage course rosters." icon={BookOpen}
      action={<><button type="button" onClick={() => void load()} disabled={loading} className={secondaryButton}><RefreshCw size={15} className={loading ? "animate-spin" : ""}/>Refresh</button><button type="button" onClick={startCreate} disabled={!subjects.length || !faculties.length} className={primaryButton}><Plus size={16}/>Create course</button></>}/>
    <Notice error={error} notice={notice} onDismiss={() => setError("")}/>
    <div className="mt-5 flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row">
      <SearchBox value={search} onChange={setSearch} placeholder="Search courses, subjects or faculty"/>
      <label className="min-w-40"><span className="sr-only">Filter by publication status</span><select value={statusFilter} onChange={e=>setStatusFilter(e.target.value)} className={`${fieldClass} mt-0`}><option value="">All course states</option><option value="true">Published</option><option value="false">Draft</option></select></label>
    </div>
    <div className="mt-4">
      {loading ? <LoadingState label="Loading course catalogue..."/> : !filtered.length ? <EmptyState title={courses.length ? "No matching courses" : "No courses found"} detail={courses.length ? "Adjust your search or status filter." : "Create a course using a live subject and faculty profile."}/> :
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"><div className="overflow-x-auto"><table className="w-full min-w-[820px] text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500"><tr><th className="px-5 py-3.5">Course</th><th className="px-5 py-3.5">Subject</th><th className="px-5 py-3.5">Faculty</th><th className="px-5 py-3.5">Enrolled</th><th className="px-5 py-3.5">Lessons</th><th className="px-5 py-3.5">Status</th><th className="px-5 py-3.5 text-right">Actions</th></tr></thead>
          <tbody className="divide-y divide-slate-100">{filtered.map(course=><tr key={course.id} className="hover:bg-slate-50/70">
            <td className="px-5 py-4"><p className="font-semibold">{course.title}</p><p className="mt-0.5 text-xs text-slate-500">{course.description || "No description"}</p></td>
            <td className="px-5 py-4"><p className="font-medium">{course.subject?.code}</p><p className="text-xs text-slate-500">{course.subject?.name}</p></td>
            <td className="px-5 py-4 text-slate-600">{course.faculty?.user?.name ?? "Unassigned"}</td>
            <td className="px-5 py-4 tabular-nums">{course._count?.enrollments ?? "—"}</td><td className="px-5 py-4 tabular-nums">{course._count?.lessons ?? "—"}</td>
            <td className="px-5 py-4"><StatusPill active={course.isPublished} activeLabel="Published" inactiveLabel="Draft"/></td>
            <td className="px-5 py-4"><div className="flex justify-end gap-1"><ActionButton label="View course details" icon={Eye} onClick={()=>void viewCourse(course)}/><ActionButton label="Manage enrolled students" icon={Users} onClick={()=>void openEnrollments(course)}/><ActionButton label="Edit course" icon={Pencil} onClick={()=>startEdit(course)}/><ActionButton label="Delete course" icon={Trash2} tone="danger" onClick={()=>setDeleteTarget(course)}/></div></td>
          </tr>)}</tbody>
        </table></div></div>}
    </div>

    <Dialog open={!!mode} title={`${mode === "edit" ? "Edit" : "Create"} course`} onDismiss={()=>setMode(null)}>
      <form onSubmit={save} className="space-y-4">
        <label className="block text-sm font-semibold">Course title<input required minLength={3} maxLength={160} className={fieldClass} value={draft.title} onChange={e=>setDraft({...draft,title:e.target.value})}/></label>
        <label className="block text-sm font-semibold">Description<textarea maxLength={2000} rows={4} className={fieldClass} value={draft.description} onChange={e=>setDraft({...draft,description:e.target.value})}/></label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="text-sm font-semibold">Subject<select required className={fieldClass} value={draft.subjectId} onChange={e=>setDraft({...draft,subjectId:e.target.value})}><option value="">Select subject</option>{subjects.map(subject=><option key={subject.id} value={subject.id}>{subject.code} · {subject.name}</option>)}</select></label>
          <label className="text-sm font-semibold">Faculty<select required disabled={!isAdmin} className={fieldClass} value={draft.facultyId} onChange={e=>setDraft({...draft,facultyId:e.target.value})}>{faculties.map(faculty=><option key={faculty.id} value={faculty.id}>{faculty.employeeId} · {faculty.user.name}</option>)}</select></label>
        </div>
        <label className="flex items-center gap-3 rounded-xl border border-slate-200 p-3 text-sm font-semibold"><input type="checkbox" checked={draft.isPublished} onChange={e=>setDraft({...draft,isPublished:e.target.checked})} className="h-4 w-4 accent-indigo-700"/>Publish course for enrolled students</label>
        <Notice error={error} notice=""/>
        <div className="flex justify-end gap-2 border-t border-slate-100 pt-4"><button type="button" onClick={()=>setMode(null)} className={secondaryButton}>Cancel</button><button disabled={busy||!subjects.length||!faculties.length} className={primaryButton}>{busy?"Saving...":mode==="edit"?"Save changes":"Create course"}</button></div>
      </form>
    </Dialog>

    <Dialog open={!!detail} title="Course details" onDismiss={()=>setDetail(null)} size="max-w-xl">
      {detail&&<div className="space-y-4"><div><p className="text-xs font-bold uppercase text-indigo-700">{detail.subject.code} · {detail.subject.name}</p><h3 className="mt-1 text-xl font-bold">{detail.title}</h3><p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-600">{detail.description||"No course description is recorded."}</p></div><div className="grid gap-3 sm:grid-cols-2"><div className="rounded-xl bg-slate-50 p-4"><p className="text-xs uppercase text-slate-500">Assigned faculty</p><p className="mt-1 font-semibold">{detail.faculty.user.name}</p></div><div className="rounded-xl bg-slate-50 p-4"><p className="text-xs uppercase text-slate-500">Course state</p><p className="mt-1"><StatusPill active={detail.isPublished} activeLabel="Published" inactiveLabel="Draft"/></p></div></div><div className="flex justify-end"><button type="button" className={secondaryButton} onClick={()=>{setDetail(null);void openEnrollments(detail);}}>Manage roster</button></div></div>}
    </Dialog>

    <Dialog open={!!enrollmentCourse} title={`Course roster${enrollmentCourse ? ` · ${enrollmentCourse.title}` : ""}`} onDismiss={()=>setEnrollmentCourse(null)} size="max-w-3xl">
      {error && <div className="mb-4"><Notice error={error} notice="" onDismiss={()=>setError("")}/></div>}
      {isAdmin&&<form onSubmit={enrollStudent} className="mb-5 flex flex-col gap-2 rounded-xl bg-indigo-50 p-3 sm:flex-row"><label className="min-w-0 flex-1 text-sm font-semibold">Add a student<select required className={fieldClass} value={studentId} onChange={e=>setStudentId(e.target.value)}><option value="">Select student</option>{availableStudents.map(student=><option key={student.id} value={student.id}>{student.rollNumber} · {student.user.name} ({student.department.code})</option>)}</select></label><button disabled={enrollmentBusy||!availableStudents.length} className={`${primaryButton} self-end`}>{enrollmentBusy?"Saving...":"Enroll student"}</button></form>}
      {!isAdmin&&<p className="mb-4 rounded-xl bg-slate-50 p-3 text-sm text-slate-600">Roster is read-only for faculty. Contact an administrator to change enrollment.</p>}
      {enrollmentBusy&&!enrollments.length?<LoadingState label="Loading enrolled students..."/>:!enrollments.length?<EmptyState title="No students enrolled" detail={isAdmin?"Use the form above to enroll an existing student.":"This course has no enrolled students."}/>:
        <div className="overflow-x-auto rounded-xl border border-slate-200"><table className="w-full min-w-[520px] text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="px-4 py-3">Student</th><th className="px-4 py-3">Department / semester</th><th className="px-4 py-3">Enrolled</th>{isAdmin&&<th className="px-4 py-3 text-right">Actions</th>}</tr></thead><tbody className="divide-y">{enrollments.map(enrollment=><tr key={enrollment.id}><td className="px-4 py-3"><p className="font-semibold">{enrollment.student.user.name}</p><p className="text-xs text-slate-500">{enrollment.student.rollNumber}</p></td><td className="px-4 py-3 text-slate-600">{enrollment.student.department.code} · Semester {enrollment.student.semester}</td><td className="px-4 py-3 text-slate-600">{new Date(enrollment.enrolledAt).toLocaleDateString()}</td>{isAdmin&&<td className="px-4 py-3 text-right"><ActionButton label={`Remove ${enrollment.student.user.name} from course`} icon={X} tone="danger" onClick={()=>setRemoveEnrollment(enrollment)}/></td>}</tr>)}</tbody></table></div>}
      {notice&&<p role="status" className="mt-3 text-sm text-emerald-700">{notice}</p>}
    </Dialog>
    <ConfirmDelete label="course" open={!!deleteTarget} busy={busy} onDismiss={()=>setDeleteTarget(null)} onConfirm={()=>void removeCourse()}/>
    <Dialog open={!!removeEnrollment} title="Remove student from course?" onDismiss={()=>setRemoveEnrollment(null)} size="max-w-md">
      <p className="text-sm leading-6 text-slate-600">Remove {removeEnrollment?.student.user.name} from this course? Existing submission and lesson history will be preserved.</p>
      <div className="mt-5 flex justify-end gap-2"><button type="button" className={secondaryButton} onClick={()=>setRemoveEnrollment(null)}>Cancel</button><button type="button" disabled={enrollmentBusy} className={dangerButton} onClick={()=>void unenroll()}>{enrollmentBusy?"Saving...":"Remove enrollment"}</button></div>
    </Dialog>
  </section>;
}

function LessonsWorkspace() {
  const { token, user } = useManagementSession();
  const [courses, setCourses] = useState<Course[]>([]);
  const [courseId, setCourseId] = useState("");
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [search, setSearch] = useState("");
  const [mode, setMode] = useState<"create" | "edit" | null>(null);
  const [selected, setSelected] = useState<Lesson | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Lesson | null>(null);
  const [draft, setDraft] = useState({ title: "", content: "", sequence: "1", isPublished: false });

  async function loadCourses() {
    setError("");
    try {
      const rows = await managementRequest<Course[]>(token, "/courses");
      setCourses(rows);
      setCourseId(current => current || rows[0]?.id || "");
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to load courses."); }
  }
  async function loadLessons(selectedCourse = courseId) {
    if (!selectedCourse) { setLessons([]); setLoading(false); return; }
    setLoading(true); setError("");
    try { setLessons(await managementRequest<Lesson[]>(token, `/courses/${selectedCourse}/lessons`)); }
    catch (e) { setError(e instanceof Error ? e.message : "Unable to load lessons."); }
    finally { setLoading(false); }
  }
  useEffect(() => { void loadCourses(); }, [token]);
  useEffect(() => { if (courseId) void loadLessons(courseId); else setLoading(false); }, [token, courseId]);
  const filtered = useMemo(() => lessons.filter(lesson => `${lesson.title} ${lesson.content ?? ""}`.toLowerCase().includes(search.trim().toLowerCase())), [lessons, search]);

  function create() { setSelected(null); setDraft({ title: "", content: "", sequence: String(lessons.length + 1), isPublished: false }); setMode("create"); setError(""); }
  function edit(lesson: Lesson) { setSelected(lesson); setDraft({ title: lesson.title, content: lesson.content ?? "", sequence: String(lesson.sequence), isPublished: lesson.isPublished }); setMode("edit"); setError(""); }
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!courseId) return;
    setBusy(true); setError(""); setNotice("");
    const payload = { title: draft.title.trim(), content: draft.content.trim() || undefined, sequence: Number(draft.sequence), isPublished: draft.isPublished };
    try {
      if (mode === "edit" && selected) await managementRequest(token, `/lessons/${selected.id}`, { method: "PATCH", body: JSON.stringify(payload) });
      else await managementRequest(token, `/courses/${courseId}/lessons`, { method: "POST", body: JSON.stringify(payload) });
      setMode(null); setNotice(`Lesson ${mode === "edit" ? "updated" : "created"} successfully.`); await loadLessons();
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to save lesson."); }
    finally { setBusy(false); }
  }
  async function remove() {
    if (!deleteTarget) return;
    setBusy(true); setError(""); setNotice("");
    try { await managementRequest<void>(token, `/lessons/${deleteTarget.id}`, { method: "DELETE" }); setDeleteTarget(null); setNotice("Lesson deleted successfully."); await loadLessons(); }
    catch (e) { setError(e instanceof Error ? e.message : "Unable to delete lesson."); }
    finally { setBusy(false); }
  }
  const selectedCourse = courses.find(course => course.id === courseId);

  return <section>
    <PageHeading title="Lesson planner" description="Order lesson content and publish it to enrolled students." icon={BookOpen}
      action={<><button type="button" onClick={()=>void loadLessons()} disabled={!courseId||loading} className={secondaryButton}><RefreshCw size={15} className={loading?"animate-spin":""}/>Refresh</button><button type="button" onClick={create} disabled={!courseId} className={primaryButton}><Plus size={16}/>Add lesson</button></>}/>
    <Notice error={error} notice={notice} onDismiss={()=>setError("")}/>
    <div className="mt-5 grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-[minmax(220px,1fr)_minmax(260px,2fr)]">
      <label className="text-sm font-semibold">Course<select className={fieldClass} value={courseId} onChange={e=>setCourseId(e.target.value)}><option value="">Select course</option>{courses.map(course=><option key={course.id} value={course.id}>{course.title}</option>)}</select></label>
      <div className="self-end"><SearchBox value={search} onChange={setSearch} placeholder="Search lesson title or content"/></div>
    </div>
    {selectedCourse && <p className="mt-3 text-xs text-slate-500">{user.role === "FACULTY" ? "Faculty-owned course" : "Administrator view"} · {selectedCourse.title} · {lessons.length} lessons</p>}
    <div className="mt-4 space-y-3">
      {loading ? <LoadingState label="Loading lesson plan..."/> : !courseId ? <EmptyState title="No courses available" detail="Create or assign a course before adding lessons."/> : !filtered.length ? <EmptyState title={lessons.length?"No matching lessons":"No lessons in this course"} detail={lessons.length?"Try another search.":"Add a lesson to start building the course content."}/> :
        filtered.map(lesson=><article key={lesson.id} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5"><div className="flex flex-wrap items-start justify-between gap-3"><div className="flex min-w-0 gap-3"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-indigo-50 text-sm font-bold text-indigo-700">{lesson.sequence.toString().padStart(2,"0")}</span><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><h3 className="font-bold">{lesson.title}</h3><StatusPill active={lesson.isPublished} activeLabel="Published" inactiveLabel="Draft"/></div><p className="mt-2 line-clamp-3 whitespace-pre-wrap text-sm leading-6 text-slate-600">{lesson.content||"No lesson content provided."}</p></div></div><div className="flex gap-1"><ActionButton label="Edit lesson" icon={Pencil} onClick={()=>edit(lesson)}/><ActionButton label="Delete lesson" icon={Trash2} tone="danger" onClick={()=>setDeleteTarget(lesson)}/></div></div></article>)}
    </div>
    <Dialog open={!!mode} title={`${mode==="edit"?"Edit":"Add"} lesson`} onDismiss={()=>setMode(null)}>
      <form onSubmit={save} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-[1fr_140px]"><label className="text-sm font-semibold">Lesson title<input required minLength={3} maxLength={160} className={fieldClass} value={draft.title} onChange={e=>setDraft({...draft,title:e.target.value})}/></label><label className="text-sm font-semibold">Sequence<input required type="number" min="1" step="1" className={fieldClass} value={draft.sequence} onChange={e=>setDraft({...draft,sequence:e.target.value})}/></label></div>
        <label className="block text-sm font-semibold">Lesson content<textarea maxLength={10000} rows={8} className={fieldClass} value={draft.content} onChange={e=>setDraft({...draft,content:e.target.value})} placeholder="Add the lesson notes and learning content."/></label>
        <label className="flex items-center gap-3 rounded-xl border border-slate-200 p-3 text-sm font-semibold"><input type="checkbox" checked={draft.isPublished} onChange={e=>setDraft({...draft,isPublished:e.target.checked})} className="h-4 w-4 accent-indigo-700"/>Publish lesson to enrolled students</label>
        <Notice error={error} notice=""/>
        <div className="flex justify-end gap-2 border-t border-slate-100 pt-4"><button type="button" onClick={()=>setMode(null)} className={secondaryButton}>Cancel</button><button disabled={busy} className={primaryButton}>{busy?"Saving...":mode==="edit"?"Save changes":"Add lesson"}</button></div>
      </form>
    </Dialog>
    <ConfirmDelete label={`lesson "${deleteTarget?.title ?? ""}"`} open={!!deleteTarget} busy={busy} onDismiss={()=>setDeleteTarget(null)} onConfirm={()=>void remove()}/>
  </section>;
}

function toLocalInput(iso: string) {
  const date = new Date(iso);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

function AssignmentsWorkspace() {
  const { token } = useManagementSession();
  const [courses, setCourses] = useState<Course[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState("");
  const [search, setSearch] = useState("");
  const [courseFilter, setCourseFilter] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [mode, setMode] = useState<"create" | "edit" | null>(null);
  const [selected, setSelected] = useState<Assignment | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Assignment | null>(null);
  const [draft, setDraft] = useState({ title: "", description: "", courseId: "", dueDate: "", totalMarks: "100" });
  const [submissionAssignment, setSubmissionAssignment] = useState<Assignment | null>(null);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [submissionsLoading, setSubmissionsLoading] = useState(false);
  const [gradeDraft, setGradeDraft] = useState<Record<string, { marks: string; feedback: string }>>({});

  async function load() {
    setLoading(true); setError("");
    try {
      const [courseRows, assignmentRows] = await Promise.all([
        managementRequest<Course[]>(token, "/courses"),
        managementRequest<Assignment[]>(token, "/assignments")
      ]);
      setCourses(courseRows); setAssignments(assignmentRows);
      setDraft(old => ({ ...old, courseId: old.courseId || courseRows[0]?.id || "" }));
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to load assignments."); }
    finally { setLoading(false); }
  }
  useEffect(() => { void load(); }, [token]);
  const filtered = useMemo(() => assignments.filter(item => {
    const term = search.trim().toLowerCase();
    return (!term || `${item.title} ${item.description ?? ""} ${item.course?.title ?? ""}`.toLowerCase().includes(term)) && (!courseFilter || item.courseId === courseFilter);
  }), [assignments, search, courseFilter]);

  function create() { setSelected(null); setDraft({ title: "", description: "", courseId: courses[0]?.id ?? "", dueDate: "", totalMarks: "100" }); setMode("create"); setError(""); }
  function edit(assignment: Assignment) {
    setSelected(assignment); setDraft({ title: assignment.title, description: assignment.description ?? "", courseId: assignment.courseId, dueDate: toLocalInput(assignment.dueDate), totalMarks: String(assignment.totalMarks) });
    setMode("edit"); setError("");
  }
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy("save"); setError(""); setNotice("");
    const dueDate = new Date(draft.dueDate);
    const dueDateChanged = mode === "create" || !selected || toLocalInput(selected.dueDate) !== draft.dueDate;
    if (dueDateChanged && (!Number.isFinite(dueDate.getTime()) || dueDate.getTime() <= Date.now())) {
      setError("Choose a due date and time in the future."); setBusy(""); return;
    }
    const payload: Record<string, unknown> = {
      title: draft.title.trim(), description: draft.description.trim() || undefined,
      courseId: draft.courseId, totalMarks: Number(draft.totalMarks)
    };
    if (dueDateChanged) payload.dueDate = dueDate.toISOString();
    try {
      if (mode === "edit" && selected) await managementRequest(token, `/assignments/${selected.id}`, { method: "PATCH", body: JSON.stringify(payload) });
      else await managementRequest(token, "/assignments", { method: "POST", body: JSON.stringify({ ...payload, dueDate: dueDate.toISOString() }) });
      setMode(null); setNotice(`Assignment ${mode === "edit" ? "updated" : "created"} successfully.`); await load();
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to save assignment."); }
    finally { setBusy(""); }
  }
  async function remove() {
    if (!deleteTarget) return;
    setBusy(deleteTarget.id); setError(""); setNotice("");
    try {
      await managementRequest<void>(token, `/assignments/${deleteTarget.id}`, { method: "DELETE" });
      setDeleteTarget(null); setNotice("Assignment deleted successfully."); await load();
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to delete assignment."); }
    finally { setBusy(""); }
  }
  async function viewSubmissions(assignment: Assignment) {
    setSubmissionAssignment(assignment); setSubmissions([]); setError(""); setNotice(""); setSubmissionsLoading(true);
    try { setSubmissions(await managementRequest<Submission[]>(token, `/assignments/${assignment.id}/submissions`)); }
    catch (e) { setError(e instanceof Error ? e.message : "Unable to load submissions."); }
    finally { setSubmissionsLoading(false); }
  }
  async function grade(event: FormEvent<HTMLFormElement>, submission: Submission) {
    event.preventDefault();
    const draftValue = gradeDraft[submission.id] ?? { marks: String(submission.marks ?? ""), feedback: submission.feedback ?? "" };
    setBusy(submission.id); setError(""); setNotice("");
    try {
      await managementRequest(token, `/submissions/${submission.id}/grade`, {
        method: "PATCH", body: JSON.stringify({ marks: Number(draftValue.marks), feedback: draftValue.feedback })
      });
      setNotice("Grade and feedback saved.");
      if (submissionAssignment) setSubmissions(await managementRequest<Submission[]>(token, `/assignments/${submissionAssignment.id}/submissions`));
      await load();
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to save the grade."); }
    finally { setBusy(""); }
  }

  return <section>
    <PageHeading title="Assignment centre" description="Manage coursework deadlines, review student submissions and record grades." icon={ClipboardList}
      action={<><button type="button" onClick={()=>void load()} disabled={loading} className={secondaryButton}><RefreshCw size={15} className={loading?"animate-spin":""}/>Refresh</button><button type="button" onClick={create} disabled={!courses.length} className={primaryButton}><Plus size={16}/>Create assignment</button></>}/>
    <Notice error={error} notice={notice} onDismiss={()=>setError("")}/>
    <div className="mt-5 flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row">
      <SearchBox value={search} onChange={setSearch} placeholder="Search assignments by title, course or description"/>
      <label className="min-w-52"><span className="sr-only">Filter by course</span><select value={courseFilter} onChange={e=>setCourseFilter(e.target.value)} className={`${fieldClass} mt-0`}><option value="">All courses</option>{courses.map(course=><option key={course.id} value={course.id}>{course.title}</option>)}</select></label>
    </div>
    <div className="mt-4">
      {loading?<LoadingState label="Loading assignments..."/>:!filtered.length?<EmptyState title={assignments.length?"No matching assignments":"No assignments created"} detail={assignments.length?"Adjust your search or course filter.":"Create a deadline-based assignment for one of your courses."}/>:
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"><div className="overflow-x-auto"><table className="w-full min-w-[820px] text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500"><tr><th className="px-5 py-3.5">Assignment</th><th className="px-5 py-3.5">Course</th><th className="px-5 py-3.5">Due date</th><th className="px-5 py-3.5">Marks</th><th className="px-5 py-3.5">Submissions</th><th className="px-5 py-3.5 text-right">Actions</th></tr></thead>
          <tbody className="divide-y divide-slate-100">{filtered.map(item=><tr key={item.id} className="hover:bg-slate-50/70"><td className="px-5 py-4"><p className="font-semibold">{item.title}</p><p className="mt-0.5 max-w-sm truncate text-xs text-slate-500">{item.description||"No instructions recorded"}</p></td><td className="px-5 py-4">{item.course?.title}</td><td className="px-5 py-4 text-slate-600">{new Date(item.dueDate).toLocaleString()}</td><td className="px-5 py-4 font-semibold">{item.totalMarks}</td><td className="px-5 py-4"><button type="button" onClick={()=>void viewSubmissions(item)} className="rounded-lg px-2 py-1 font-semibold text-indigo-700 hover:bg-indigo-50 focus:outline-none focus:ring-2 focus:ring-indigo-500">Review</button></td><td className="px-5 py-4"><div className="flex justify-end gap-1"><ActionButton label="Review assignment submissions" icon={Eye} onClick={()=>void viewSubmissions(item)}/><ActionButton label="Edit assignment" icon={Pencil} onClick={()=>edit(item)}/><ActionButton label="Delete assignment" icon={Trash2} tone="danger" onClick={()=>setDeleteTarget(item)}/></div></td></tr>)}</tbody>
        </table></div></div>}
    </div>

    <Dialog open={!!mode} title={`${mode==="edit"?"Edit":"Create"} assignment`} onDismiss={()=>setMode(null)}>
      <form onSubmit={save} className="space-y-4">
        <label className="block text-sm font-semibold">Title<input required minLength={3} maxLength={160} className={fieldClass} value={draft.title} onChange={e=>setDraft({...draft,title:e.target.value})}/></label>
        <label className="block text-sm font-semibold">Course<select required className={fieldClass} value={draft.courseId} onChange={e=>setDraft({...draft,courseId:e.target.value})}>{courses.map(course=><option key={course.id} value={course.id}>{course.title}</option>)}</select></label>
        <label className="block text-sm font-semibold">Instructions<textarea rows={5} maxLength={5000} className={fieldClass} value={draft.description} onChange={e=>setDraft({...draft,description:e.target.value})}/></label>
        <div className="grid gap-4 sm:grid-cols-2"><label className="text-sm font-semibold">Due date and time<input type="datetime-local" required min={toLocalInput(new Date().toISOString())} className={fieldClass} value={draft.dueDate} onChange={e=>setDraft({...draft,dueDate:e.target.value})}/></label><label className="text-sm font-semibold">Total marks<input type="number" min="1" max="1000" step="1" required className={fieldClass} value={draft.totalMarks} onChange={e=>setDraft({...draft,totalMarks:e.target.value})}/></label></div>
        <Notice error={error} notice=""/>
        <div className="flex justify-end gap-2 border-t border-slate-100 pt-4"><button type="button" onClick={()=>setMode(null)} className={secondaryButton}>Cancel</button><button disabled={busy==="save"||!courses.length} className={primaryButton}>{busy==="save"?"Saving...":mode==="edit"?"Save changes":"Create assignment"}</button></div>
      </form>
    </Dialog>

    <Dialog open={!!submissionAssignment} title={`Submissions${submissionAssignment?` · ${submissionAssignment.title}`:""}`} onDismiss={()=>setSubmissionAssignment(null)} size="max-w-4xl">
      {error&&<div className="mb-4"><Notice error={error} notice="" onDismiss={()=>setError("")}/></div>}
      {submissionsLoading?<LoadingState label="Loading student submissions..."/>:!submissions.length?<EmptyState title="No submissions yet" detail="Submissions from enrolled students will appear here."/>:
        <div className="space-y-4">{submissions.map(submission=>{
          const row=gradeDraft[submission.id]??{marks:submission.marks===null||submission.marks===undefined?"":String(submission.marks),feedback:submission.feedback??""};
          return <article key={submission.id} className="rounded-xl border border-slate-200 p-4"><div className="flex flex-wrap justify-between gap-2"><div><h3 className="font-semibold">{submission.student.user.name}</h3><p className="text-xs text-slate-500">{submission.student.rollNumber} · {submission.student.user.email} · Submitted {new Date(submission.submittedAt).toLocaleString()}</p></div><StatusPill active={submission.marks!==null&&submission.marks!==undefined} activeLabel="Graded" inactiveLabel="Awaiting grade"/></div>
            <p className="mt-3 whitespace-pre-wrap rounded-xl bg-slate-50 p-3 text-sm leading-6">{submission.textAnswer||"No text response supplied."}</p>
            <form onSubmit={event=>void grade(event,submission)} className="mt-4 grid gap-3 sm:grid-cols-[140px_1fr_auto] sm:items-end"><label className="text-xs font-semibold">Marks (max {submissionAssignment?.totalMarks ?? "—"})<input required type="number" min="0" max={submissionAssignment?.totalMarks ?? 1000} step="0.5" className={fieldClass} value={row.marks} onChange={e=>setGradeDraft(old=>({...old,[submission.id]:{...row,marks:e.target.value}}))}/></label><label className="text-xs font-semibold">Feedback<textarea rows={2} maxLength={2000} className={fieldClass} value={row.feedback} onChange={e=>setGradeDraft(old=>({...old,[submission.id]:{...row,feedback:e.target.value}}))}/></label><button disabled={busy===submission.id} className={primaryButton}>{busy===submission.id?"Saving...":"Save grade"}</button></form>
          </article>;
        })}</div>}
      {notice&&<p role="status" className="mt-4 text-sm text-emerald-700">{notice}</p>}
    </Dialog>
    <ConfirmDelete label={`assignment "${deleteTarget?.title??""}"`} open={!!deleteTarget} busy={busy===deleteTarget?.id} onDismiss={()=>setDeleteTarget(null)} onConfirm={()=>void remove()}/>
  </section>;
}

type QuestionDraft = {
  questionText: string;
  questionType: "MCQ" | "DESCRIPTIVE";
  options: string;
  correctAnswer: string;
  marks: string;
};
const emptyQuestion = (): QuestionDraft => ({
  questionText: "", questionType: "MCQ", options: "Option A\nOption B\nOption C\nOption D",
  correctAnswer: "Option A", marks: "1"
});
function questionToDraft(question: ExamQuestion): QuestionDraft {
  return {
    questionText: question.questionText,
    questionType: question.questionType,
    options: (question.options ?? []).join("\n"),
    correctAnswer: question.correctAnswer ?? "",
    marks: String(question.marks)
  };
}

function ExaminationsWorkspace() {
  const { token } = useManagementSession();
  const [courses, setCourses] = useState<Course[]>([]);
  const [exams, setExams] = useState<Exam[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState("");
  const [search, setSearch] = useState("");
  const [courseFilter, setCourseFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [mode, setMode] = useState<"create" | "edit" | null>(null);
  const [selected, setSelected] = useState<Exam | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Exam | null>(null);
  const [draft, setDraft] = useState({ title: "", courseId: "", durationMin: "30", isPublished: false });
  const [questions, setQuestions] = useState<QuestionDraft[]>([emptyQuestion()]);
  const [attemptsFor, setAttemptsFor] = useState<Exam | null>(null);
  const [attempts, setAttempts] = useState<ExamAttempt[]>([]);
  const [attemptsLoading, setAttemptsLoading] = useState(false);
  const [gradeDraft, setGradeDraft] = useState<Record<string, { marks: string; feedback: string }>>({});

  async function load() {
    setLoading(true); setError("");
    try {
      const [courseRows, examRows] = await Promise.all([
        managementRequest<Course[]>(token, "/courses"),
        managementRequest<Exam[]>(token, "/exams")
      ]);
      setCourses(courseRows); setExams(examRows);
      setDraft(old => ({ ...old, courseId: old.courseId || courseRows[0]?.id || "" }));
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to load examinations."); }
    finally { setLoading(false); }
  }
  useEffect(() => { void load(); }, [token]);
  const filtered = useMemo(() => exams.filter(exam => {
    const term = search.trim().toLowerCase();
    return (!term || `${exam.title} ${exam.course.title}`.toLowerCase().includes(term)) &&
      (!courseFilter || exam.courseId === courseFilter) &&
      (!statusFilter || String(exam.isPublished) === statusFilter);
  }), [exams, search, courseFilter, statusFilter]);

  function create() {
    setSelected(null); setDraft({ title: "", courseId: courses[0]?.id ?? "", durationMin: "30", isPublished: false });
    setQuestions([emptyQuestion()]); setError(""); setMode("create");
  }
  async function edit(exam: Exam) {
    setError(""); setSelected(exam); setMode("edit");
    setDraft({ title: exam.title, courseId: exam.courseId, durationMin: String(exam.durationMin), isPublished: exam.isPublished });
    try {
      const detail = await managementRequest<Exam>(token, `/exams/${exam.id}`);
      setQuestions((detail.questions ?? []).map(questionToDraft));
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to load examination questions."); }
  }
  function setQuestion(index: number, patch: Partial<QuestionDraft>) {
    setQuestions(old => old.map((question, row) => row === index ? { ...question, ...patch } : question));
  }
  function questionPayload() {
    return questions.map(question => {
      const options = question.options.split("\n").map(option => option.trim()).filter(Boolean);
      if (question.questionType === "MCQ" && (options.length < 2 || !options.includes(question.correctAnswer.trim()))) {
        throw new Error("Every multiple-choice question needs at least two options and a correct answer matching one option.");
      }
      return {
        questionText: question.questionText.trim(),
        questionType: question.questionType,
        marks: Number(question.marks),
        ...(question.questionType === "MCQ" ? { options, correctAnswer: question.correctAnswer.trim() } : {})
      };
    });
  }
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy("save"); setError(""); setNotice("");
    let questionRows: ReturnType<typeof questionPayload> | undefined;
    try {
      if (mode === "create" || !selected?._count?.attempts) questionRows = questionPayload();
      const payload = {
        title: draft.title.trim(),
        durationMin: Number(draft.durationMin),
        isPublished: draft.isPublished,
        ...(mode === "create" ? { courseId: draft.courseId, questions: questionRows } : {}),
        ...(mode === "edit" && questionRows ? { questions: questionRows } : {})
      };
      if (mode === "edit" && selected) await managementRequest(token, `/exams/${selected.id}`, { method: "PATCH", body: JSON.stringify(payload) });
      else await managementRequest(token, "/exams", { method: "POST", body: JSON.stringify(payload) });
      setMode(null); setNotice(`Examination ${mode === "edit" ? "updated" : "created"} successfully.`); await load();
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to save examination."); }
    finally { setBusy(""); }
  }
  async function togglePublish(exam: Exam) {
    setBusy(exam.id); setError(""); setNotice("");
    try {
      await managementRequest(token, `/exams/${exam.id}`, { method: "PATCH", body: JSON.stringify({ isPublished: !exam.isPublished }) });
      setNotice(`Examination ${exam.isPublished ? "unpublished" : "published"} successfully.`); await load();
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to change examination status."); }
    finally { setBusy(""); }
  }
  async function remove() {
    if (!deleteTarget) return;
    setBusy(deleteTarget.id); setError(""); setNotice("");
    try {
      await managementRequest<void>(token, `/exams/${deleteTarget.id}`, { method: "DELETE" });
      setDeleteTarget(null); setNotice("Examination deleted successfully."); await load();
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to delete examination."); }
    finally { setBusy(""); }
  }
  async function viewAttempts(exam: Exam) {
    setAttemptsFor(exam); setAttempts([]); setError(""); setNotice(""); setAttemptsLoading(true);
    try { setAttempts(await managementRequest<ExamAttempt[]>(token, `/exams/${exam.id}/attempts`)); }
    catch (e) { setError(e instanceof Error ? e.message : "Unable to load examination results."); }
    finally { setAttemptsLoading(false); }
  }
  async function gradeDescriptive(event: FormEvent<HTMLFormElement>, attempt: ExamAttempt, questionId: string, maxMarks: number) {
    event.preventDefault();
    const key = `${attempt.id}:${questionId}`;
    const value = gradeDraft[key] ?? { marks: "", feedback: "" };
    setBusy(key); setError(""); setNotice("");
    try {
      await managementRequest(token, `/exam-attempts/${attempt.id}/grade`, {
        method: "PATCH", body: JSON.stringify({ questionId, marks: Number(value.marks), feedback: value.feedback })
      });
      setNotice(`Result updated (maximum ${maxMarks} marks).`);
      if (attemptsFor) setAttempts(await managementRequest<ExamAttempt[]>(token, `/exams/${attemptsFor.id}/attempts`));
      await load();
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to grade the response."); }
    finally { setBusy(""); }
  }
  const selectedAttemptCount = selected?._count?.attempts ?? 0;
  const totalDraftMarks = questions.reduce((total, question) => total + (Number(question.marks) || 0), 0);

  return <section>
    <PageHeading title="Examination studio" description="Author question sets, control publication and review student results." icon={FileQuestion}
      action={<><button type="button" onClick={()=>void load()} disabled={loading} className={secondaryButton}><RefreshCw size={15} className={loading?"animate-spin":""}/>Refresh</button><button type="button" onClick={create} disabled={!courses.length} className={primaryButton}><Plus size={16}/>Create examination</button></>}/>
    <Notice error={error} notice={notice} onDismiss={()=>setError("")}/>
    <div className="mt-5 grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:grid-cols-[minmax(220px,1fr)_190px_180px]">
      <SearchBox value={search} onChange={setSearch} placeholder="Search examination title or course"/>
      <label><span className="sr-only">Filter by course</span><select value={courseFilter} onChange={e=>setCourseFilter(e.target.value)} className={`${fieldClass} mt-0`}><option value="">All courses</option>{courses.map(course=><option key={course.id} value={course.id}>{course.title}</option>)}</select></label>
      <label><span className="sr-only">Filter by publication status</span><select value={statusFilter} onChange={e=>setStatusFilter(e.target.value)} className={`${fieldClass} mt-0`}><option value="">All states</option><option value="true">Published</option><option value="false">Draft</option></select></label>
    </div>
    <div className="mt-4">
      {loading?<LoadingState label="Loading examinations..."/>:!filtered.length?<EmptyState title={exams.length?"No matching examinations":"No examinations created"} detail={exams.length?"Change the search or filter to find an examination.":"Create an examination and add its questions to begin."}/>:
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"><div className="overflow-x-auto"><table className="w-full min-w-[820px] text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500"><tr><th className="px-5 py-3.5">Examination</th><th className="px-5 py-3.5">Course</th><th className="px-5 py-3.5">Duration</th><th className="px-5 py-3.5">Question / marks</th><th className="px-5 py-3.5">State</th><th className="px-5 py-3.5 text-right">Actions</th></tr></thead>
          <tbody className="divide-y divide-slate-100">{filtered.map(exam=><tr key={exam.id} className="hover:bg-slate-50/70"><td className="px-5 py-4"><p className="font-semibold">{exam.title}</p><p className="text-xs text-slate-500">{exam._count?.attempts??0} student attempts</p></td><td className="px-5 py-4">{exam.course.title}</td><td className="px-5 py-4">{exam.durationMin} min</td><td className="px-5 py-4">{exam._count?.questions??0} / {exam.totalMarks}</td><td className="px-5 py-4"><StatusPill active={exam.isPublished} activeLabel="Published" inactiveLabel="Draft"/></td>
            <td className="px-5 py-4"><div className="flex justify-end gap-1"><ActionButton label="View student results" icon={Eye} onClick={()=>void viewAttempts(exam)}/><ActionButton label="Edit examination and questions" icon={Pencil} onClick={()=>void edit(exam)}/><ActionButton label={exam.isPublished?"Unpublish examination":"Publish examination"} icon={exam.isPublished?Archive:Check} onClick={()=>void togglePublish(exam)} disabled={busy===exam.id}/><ActionButton label="Delete examination" icon={Trash2} tone="danger" onClick={()=>setDeleteTarget(exam)}/></div></td>
          </tr>)}</tbody>
        </table></div></div>}
    </div>
    <p className="mt-3 text-xs leading-5 text-slate-500">Question edits are locked after the first student attempt to protect result integrity. Publication and title updates remain available.</p>

    <Dialog open={!!mode} title={`${mode==="edit"?"Edit":"Create"} examination`} onDismiss={()=>setMode(null)} size="max-w-4xl">
      <form onSubmit={save} className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-2"><label className="text-sm font-semibold">Examination title<input required minLength={3} maxLength={160} className={fieldClass} value={draft.title} onChange={e=>setDraft({...draft,title:e.target.value})}/></label><label className="text-sm font-semibold">Course<select disabled={mode==="edit"} required className={fieldClass} value={draft.courseId} onChange={e=>setDraft({...draft,courseId:e.target.value})}>{courses.map(course=><option key={course.id} value={course.id}>{course.title}</option>)}</select></label><label className="text-sm font-semibold">Duration (minutes)<input type="number" min="1" max="360" step="1" required className={fieldClass} value={draft.durationMin} onChange={e=>setDraft({...draft,durationMin:e.target.value})}/></label><label className="flex items-center gap-3 rounded-xl border border-slate-200 p-3 text-sm font-semibold"><input type="checkbox" checked={draft.isPublished} onChange={e=>setDraft({...draft,isPublished:e.target.checked})} className="h-4 w-4 accent-indigo-700"/>Published and available to enrolled students</label></div>
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4"><div><h3 className="font-bold">Question set <span className="ml-2 rounded-full bg-indigo-50 px-2.5 py-1 text-xs text-indigo-700">{questions.length} questions · {totalDraftMarks} marks</span></h3><p className="mt-1 text-xs text-slate-500">{selectedAttemptCount ? "Questions are locked because students have attempts." : "Define question text, type, options and marks."}</p></div>{!selectedAttemptCount&&<button type="button" onClick={()=>setQuestions(old=>[...old,emptyQuestion()])} className={secondaryButton}><Plus size={15}/>Add question</button>}</div>
        <div className="space-y-4">{questions.map((question,index)=><article key={index} className="rounded-xl border border-slate-200 p-4">
          <div className="mb-3 flex items-center justify-between"><h4 className="font-semibold">Question {index+1}</h4>{!selectedAttemptCount&&questions.length>1&&<button type="button" onClick={()=>setQuestions(old=>old.filter((_,i)=>i!==index))} aria-label={`Remove question ${index+1}`} className="rounded-lg p-2 text-rose-600 hover:bg-rose-50"><Trash2 size={16}/></button>}</div>
          <label className="block text-sm font-semibold">Question text<textarea required minLength={3} maxLength={3000} rows={2} disabled={!!selectedAttemptCount} className={fieldClass} value={question.questionText} onChange={e=>setQuestion(index,{questionText:e.target.value})}/></label>
          <div className="mt-3 grid gap-3 sm:grid-cols-3"><label className="text-sm font-semibold">Question type<select disabled={!!selectedAttemptCount} className={fieldClass} value={question.questionType} onChange={e=>setQuestion(index,{questionType:e.target.value as QuestionDraft["questionType"]})}><option value="MCQ">Multiple choice</option><option value="DESCRIPTIVE">Descriptive response</option></select></label><label className="text-sm font-semibold">Marks<input type="number" required min="1" max="100" step="1" disabled={!!selectedAttemptCount} className={fieldClass} value={question.marks} onChange={e=>setQuestion(index,{marks:e.target.value})}/></label>{question.questionType==="MCQ"&&<label className="text-sm font-semibold">Correct answer<input required maxLength={500} disabled={!!selectedAttemptCount} className={fieldClass} value={question.correctAnswer} onChange={e=>setQuestion(index,{correctAnswer:e.target.value})}/></label>}</div>
          {question.questionType==="MCQ"&&<label className="mt-3 block text-sm font-semibold">Answer options <span className="font-normal text-slate-500">(one per line, 2 to 6)</span><textarea required rows={3} maxLength={3000} disabled={!!selectedAttemptCount} className={fieldClass} value={question.options} onChange={e=>setQuestion(index,{options:e.target.value})}/></label>}
        </article>)}</div>
        <Notice error={error} notice=""/>
        <div className="flex justify-end gap-2 border-t border-slate-100 pt-4"><button type="button" onClick={()=>setMode(null)} className={secondaryButton}>Cancel</button><button disabled={busy==="save"||!courses.length} className={primaryButton}>{busy==="save"?"Saving...":mode==="edit"?"Save examination":"Create examination"}</button></div>
      </form>
    </Dialog>

    <Dialog open={!!attemptsFor} title={`Student results${attemptsFor?` · ${attemptsFor.title}`:""}`} onDismiss={()=>setAttemptsFor(null)} size="max-w-5xl">
      {error&&<div className="mb-4"><Notice error={error} notice="" onDismiss={()=>setError("")}/></div>}
      {attemptsLoading?<LoadingState label="Loading examination results..."/>:!attempts.length?<EmptyState title="No student attempts" detail="Results will appear here after an enrolled student submits this examination."/>:
        <div className="space-y-4">{attempts.map(attempt=><article key={attempt.id} className="rounded-xl border border-slate-200 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2"><div><h3 className="font-semibold">{attempt.student.user.name}</h3><p className="text-xs text-slate-500">{attempt.student.rollNumber} · {attempt.student.user.email} · {attempt.submittedAt?new Date(attempt.submittedAt).toLocaleString():"In progress"}</p></div><span className="rounded-lg bg-indigo-50 px-3 py-1.5 text-sm font-bold text-indigo-800">{attempt.score??0}/{attemptsFor?.totalMarks} marks</span></div>
          {attempt.submittedAt&&<div className="mt-4 space-y-3">{Object.entries(attempt.answers??{}).map(([questionId,answer])=>{
            const question=attempt.exam?.questions.find(item=>item.id===questionId);
            if(!question||question.questionType!=="DESCRIPTIVE") return null;
            const key=`${attempt.id}:${questionId}`;
            const grade=gradeDraft[key]??{marks:answer.awardedMarks===null?"":String(answer.awardedMarks),feedback:answer.feedback??""};
            return <div key={key} className="rounded-xl bg-slate-50 p-3"><p className="text-sm font-semibold">{question.questionText}<span className="ml-2 text-xs font-normal text-slate-500">({question.marks} marks)</span></p><p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-700">{answer.answer||"No response provided."}</p>
              <form onSubmit={event=>void gradeDescriptive(event,attempt,questionId,question.marks)} className="mt-3 grid gap-2 sm:grid-cols-[130px_1fr_auto] sm:items-end"><label className="text-xs font-semibold">Marks<input required type="number" min="0" max={question.marks} step="1" className={fieldClass} value={grade.marks} onChange={e=>setGradeDraft(old=>({...old,[key]:{...grade,marks:e.target.value}}))}/></label><label className="text-xs font-semibold">Feedback<input maxLength={2000} className={fieldClass} value={grade.feedback} onChange={e=>setGradeDraft(old=>({...old,[key]:{...grade,feedback:e.target.value}}))}/></label><button disabled={busy===key} className={primaryButton}>{busy===key?"Saving...":"Save grade"}</button></form>
            </div>;
          })}</div>}
        </article>)}</div>}
      {notice&&<p role="status" className="mt-4 text-sm text-emerald-700">{notice}</p>}
    </Dialog>
    <ConfirmDelete label={`examination "${deleteTarget?.title??""}"`} open={!!deleteTarget} busy={busy===deleteTarget?.id} onDismiss={()=>setDeleteTarget(null)} onConfirm={()=>void remove()}/>
  </section>;
}
