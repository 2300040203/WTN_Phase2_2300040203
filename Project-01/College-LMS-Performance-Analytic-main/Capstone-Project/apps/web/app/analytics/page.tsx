"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, BarChart3, BookOpenCheck, GraduationCap, RefreshCw, Users, ClipboardCheck } from "lucide-react";

const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api/v1";
type CourseMetric={courseId:string;courseTitle:string;subjectCode:string;subjectName:string;credits:number;students:number;lessonCompletionRate:number;attendanceRate:number;assignmentAverage:number|null;examAverage:number|null;assessmentAverage:number|null};
type Report={role:string;metrics:{courses:number;students:number;attendanceRate:number;assessmentAverage:number|null;lessonCompletionRate:number};coursePerformance:CourseMetric[]};

function Metric({label,value,suffix="",icon:Icon}:{label:string;value:number|string; suffix?:string;icon:any}){
  return <article className="rounded-2xl border bg-white p-5 shadow-sm"><div className="flex items-center justify-between"><span className="text-sm text-slate-500">{label}</span><span className="rounded-xl bg-indigo-50 p-2 text-indigo-700"><Icon size={18}/></span></div><p className="mt-3 text-3xl font-bold tabular-nums">{value}{suffix}</p></article>;
}
function Bar({label,value}:{label:string;value:number|null}){
  return <div><div className="mb-1 flex justify-between gap-3 text-xs"><span className="text-slate-600">{label}</span><strong>{value===null?"Not graded":`${value}%`}</strong></div><div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-indigo-600" style={{width:`${Math.max(0,Math.min(100,value??0))}%`}}/></div></div>;
}
export default function AnalyticsPage(){
  const [token,setToken]=useState("");const [report,setReport]=useState<Report|null>(null);const [error,setError]=useState("");const [loading,setLoading]=useState(false);
  async function load(t=token){if(!t)return;setLoading(true);setError("");try{const response=await fetch(`${API}/analytics/overview`,{headers:{Authorization:`Bearer ${t}`}});const data=await response.json();if(!response.ok)throw new Error(data.error||"Unable to load analytics");setReport(data);}catch(e){setError(e instanceof Error?e.message:"Unable to load analytics");}finally{setLoading(false);}}
  useEffect(()=>{const t=sessionStorage.getItem("college-lms-token");if(t){setToken(t);void load(t);}else setError("Please sign in from the dashboard first.");},[]);
  const m=report?.metrics;
  return <main className="mx-auto min-h-screen max-w-6xl px-5 py-9">
    <Link href="/" className="text-sm font-semibold text-indigo-700"><ArrowLeft className="mr-1 inline" size={16}/> Dashboard</Link>
    <header className="mt-7 flex flex-wrap items-center justify-between gap-3"><div className="flex items-center gap-3"><span className="rounded-xl bg-indigo-50 p-3 text-indigo-700"><BarChart3/></span><div><h1 className="text-2xl font-bold">Performance & Analytics</h1><p className="text-sm text-slate-500">Academic progress, attendance and assessment performance.</p></div></div><button onClick={()=>load()} disabled={loading} className="inline-flex items-center gap-2 rounded-lg border bg-white px-4 py-2.5 text-sm font-semibold disabled:opacity-50"><RefreshCw size={15}/>{loading?"Refreshing...":"Refresh"}</button></header>
    {report&&<p className="mt-4 text-xs font-bold uppercase tracking-wider text-indigo-700">{report.role} analytics</p>}
    {error&&<p role="alert" className="mt-5 rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}
    {m&&<><section className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <Metric label="Courses" value={m.courses} icon={BookOpenCheck}/>
      <Metric label={report?.role==="STUDENT"?"Your profile":"Students enrolled"} value={m.students} icon={Users}/>
      <Metric label="Attendance rate" value={m.attendanceRate} suffix="%" icon={GraduationCap}/>
      <Metric label="Assessment average" value={m.assessmentAverage===null?"—":m.assessmentAverage} suffix={m.assessmentAverage===null?"":"%"} icon={ClipboardCheck}/>
    </section>
    <section className="mt-6 rounded-2xl border bg-white p-5 shadow-sm"><div className="flex items-center justify-between"><div><h2 className="font-bold">Learning completion</h2><p className="text-sm text-slate-500">Published lesson completion across accessible courses.</p></div><strong className="text-2xl tabular-nums">{m.lessonCompletionRate}%</strong></div><div className="mt-4 h-3 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-indigo-600" style={{width:`${m.lessonCompletionRate}%`}}/></div></section>
    <section className="mt-7"><div className="mb-4"><h2 className="text-lg font-bold">Course-wise performance</h2><p className="text-sm text-slate-500">Assessment averages are based only on graded submissions and submitted exam attempts.</p></div>
      <div className="grid gap-4 md:grid-cols-2">{report.coursePerformance.map(course=><article key={course.courseId} className="rounded-2xl border bg-white p-5 shadow-sm"><div className="mb-4 flex items-start justify-between gap-3"><div><p className="text-xs font-bold uppercase text-indigo-700">{course.subjectCode} · {course.subjectName}</p><h3 className="mt-1 font-bold">{course.courseTitle}</h3><p className="mt-1 text-xs text-slate-500">{course.credits} credits · {course.students} students enrolled</p></div><span className="rounded-lg bg-slate-100 px-3 py-1 text-xs font-bold">{course.assessmentAverage===null?"No grades":`${course.assessmentAverage}% avg.`}</span></div><div className="space-y-4"><Bar label="Attendance" value={course.attendanceRate}/><Bar label="Lesson completion" value={course.lessonCompletionRate}/><Bar label="Assignment average" value={course.assignmentAverage}/><Bar label="Examination average" value={course.examAverage}/></div></article>)}</div>
      {!report.coursePerformance.length&&<p className="rounded-xl border border-dashed bg-white p-10 text-center text-sm text-slate-500">No course performance data is available yet.</p>}
    </section></>}
    <p className="mt-7 text-xs text-slate-500">These reports are calculated from recorded attendance, lesson completion, graded assignments and submitted examination attempts. Missing grades are excluded from averages.</p>
  </main>;
}
