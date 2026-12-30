"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";
import { ArrowLeft, ClipboardList, RefreshCw, Send, CheckCircle2, Clock3, Award, MessageSquare } from "lucide-react";

type Assignment = {
  id: string; title: string; description?: string | null; dueDate: string; totalMarks: number;
  course?: { id: string; title: string };
};
type Submission = {
  id: string; assignmentId?: string; textAnswer?: string | null; submittedAt: string;
  marks?: number | null; feedback?: string | null;
  assignment?: { id: string; title: string; totalMarks: number; course: { title: string } };
  student?: { rollNumber?: string; user: { name: string; email: string } };
};
type User = { id: string; name: string; email: string; role: "ADMIN" | "FACULTY" | "STUDENT" };
const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api/v1";

export default function AssignmentsPage() {
  const [token,setToken]=useState("");
  const [user,setUser]=useState<User|null>(null);
  const [items,setItems]=useState<Assignment[]>([]);
  const [mySubmissions,setMySubmissions]=useState<Submission[]>([]);
  const [submissionMap,setSubmissionMap]=useState<Record<string,Submission[]>>({});
  const [answers,setAnswers]=useState<Record<string,string>>({});
  const [grades,setGrades]=useState<Record<string,{marks:string;feedback:string}>>({});
  const [error,setError]=useState("");
  const [notice,setNotice]=useState("");
  const [loading,setLoading]=useState(false);
  const [busy,setBusy]=useState("");

  async function api(path:string, accessToken=token, init:RequestInit={}) {
    const response=await fetch(`${API}${path}`,{
      ...init,
      headers:{"Content-Type":"application/json",Authorization:`Bearer ${accessToken}`,...(init.headers||{})}
    });
    const data=await response.json().catch(()=>({}));
    if(!response.ok) throw new Error(data.message||data.error||"Request failed");
    return data;
  }

  async function load(accessToken=token) {
    if(!accessToken) return;
    setLoading(true);setError("");setNotice("");
    try {
      const me=await api("/users/me",accessToken);
      setUser(me);setToken(accessToken);
      const assignments:Assignment[]=await api("/assignments",accessToken);
      setItems(assignments);
      if(me.role==="STUDENT") {
        const rows:Submission[]=await api("/submissions/me",accessToken);
        setMySubmissions(rows);
      } else {
        const pairs=await Promise.all(assignments.map(async a=>{
          try { return [a.id,await api(`/assignments/${a.id}/submissions`,accessToken)] as const; }
          catch { return [a.id,[]] as const; }
        }));
        setSubmissionMap(Object.fromEntries(pairs));
      }
    } catch(e) { setError(e instanceof Error?e.message:"Unable to load assignments"); }
    finally {setLoading(false);}
  }

  useEffect(() => {
    const saved=sessionStorage.getItem("college-lms-token");
    if(saved){setToken(saved);void load(saved);}
  }, []);

  async function submitAnswer(e:FormEvent<HTMLFormElement>, assignmentId:string) {
    e.preventDefault();setError("");setNotice("");setBusy(assignmentId);
    try {
      await api(`/assignments/${assignmentId}/submit`,token,{
        method:"POST",body:JSON.stringify({textAnswer:answers[assignmentId]})
      });
      setAnswers(old=>({...old,[assignmentId]:""}));
      setNotice("Your assignment has been submitted successfully.");
      await load();
    } catch(e) {setError(e instanceof Error?e.message:"Submission failed");}
    finally {setBusy("");}
  }

  async function gradeSubmission(e:FormEvent<HTMLFormElement>, submissionId:string, assignmentId:string) {
    e.preventDefault();setError("");setNotice("");setBusy(submissionId);
    const grade=grades[submissionId]||{marks:"",feedback:""};
    try {
      await api(`/submissions/${submissionId}/grade`,token,{
        method:"PATCH",body:JSON.stringify({marks:Number(grade.marks),feedback:grade.feedback})
      });
      setNotice("Grade and feedback saved.");
      const rows=await api(`/assignments/${assignmentId}/submissions`);
      setSubmissionMap(old=>({...old,[assignmentId]:rows}));
    } catch(e) {setError(e instanceof Error?e.message:"Unable to save grade");}
    finally {setBusy("");}
  }

  function ownSubmission(assignmentId:string) {
    return mySubmissions.find(s=>s.assignment?.id===assignmentId);
  }

  return <main className="mx-auto min-h-screen max-w-5xl px-5 py-9">
    <Link href="/" className="text-sm font-semibold text-indigo-700"><ArrowLeft className="mr-1 inline" size={16}/> Dashboard</Link>
    <header className="mt-7 flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-3"><span className="rounded-xl bg-indigo-50 p-3 text-indigo-700"><ClipboardList/></span><div><h1 className="text-2xl font-bold">Assignments</h1><p className="text-sm text-slate-500">Submit coursework, review responses and record grades.</p></div></div>
      <button onClick={()=>load()} disabled={!token||loading} className="inline-flex items-center gap-2 rounded-lg border bg-white px-4 py-2.5 text-sm font-semibold disabled:opacity-50"><RefreshCw size={15}/>{loading?"Refreshing...":"Refresh"}</button>
    </header>
    {user&&<p className="mt-4 text-xs font-semibold uppercase tracking-wider text-indigo-700">{user.role} workspace · {user.name}</p>}
    {error&&<p role="alert" className="mt-5 rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}
    {notice&&<p role="status" className="mt-5 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-700">{notice}</p>}

    <section className="mt-6 space-y-5">
      {items.map(item=>{
        const mine=ownSubmission(item.id);
        const closed=new Date(item.dueDate)<new Date();
        const facultyRows=submissionMap[item.id]||[];
        return <article key={item.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div><p className="text-xs font-semibold uppercase tracking-wide text-indigo-700">{item.course?.title||"Course"}</p><h2 className="mt-1 text-lg font-bold">{item.title}</h2></div>
            <span className="rounded-lg bg-slate-100 px-3 py-1.5 text-sm font-semibold">{item.totalMarks} marks</span>
          </div>
          {item.description&&<p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-slate-600">{item.description}</p>}
          <p className={`mt-3 inline-flex items-center gap-1.5 text-xs font-medium ${closed?"text-rose-600":"text-slate-500"}`}><Clock3 size={14}/> Due {new Date(item.dueDate).toLocaleString()} {closed?"· Closed":""}</p>

          {user?.role==="STUDENT"&&<div className="mt-5 border-t pt-4">
            {mine?<div className="rounded-xl bg-slate-50 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2"><p className="inline-flex items-center gap-2 text-sm font-semibold"><CheckCircle2 size={17} className="text-emerald-600"/> Submitted {new Date(mine.submittedAt).toLocaleString()}</p>
                {mine.marks!==null&&mine.marks!==undefined?<span className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-3 py-1.5 text-sm font-bold text-emerald-700"><Award size={16}/>{mine.marks}/{item.totalMarks}</span>:<span className="text-xs font-semibold text-amber-700">Awaiting review</span>}</div>
              {mine.textAnswer&&<p className="mt-3 whitespace-pre-wrap text-sm text-slate-700">{mine.textAnswer}</p>}
              {mine.feedback&&<div className="mt-3 rounded-lg border border-indigo-100 bg-white p-3"><p className="mb-1 inline-flex items-center gap-1 text-xs font-bold text-indigo-700"><MessageSquare size={13}/> Faculty feedback</p><p className="whitespace-pre-wrap text-sm text-slate-700">{mine.feedback}</p></div>}
            </div>:<form onSubmit={e=>submitAnswer(e,item.id)} className="space-y-3">
              <label className="block text-sm font-semibold">Your answer<textarea required minLength={2} maxLength={20000} value={answers[item.id]||""} onChange={e=>setAnswers(old=>({...old,[item.id]:e.target.value}))} rows={5} disabled={closed} placeholder="Write your assignment answer here..." className="mt-2 w-full rounded-xl border border-slate-300 p-3 text-sm font-normal outline-none focus:border-indigo-600 disabled:bg-slate-100"/></label>
              <button disabled={closed||busy===item.id||!answers[item.id]?.trim()} className="inline-flex items-center gap-2 rounded-lg bg-indigo-700 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50"><Send size={15}/>{busy===item.id?"Submitting...":"Submit assignment"}</button>
            </form>}
          </div>}

          {(user?.role==="FACULTY"||user?.role==="ADMIN")&&<div className="mt-5 border-t pt-4">
            <div className="flex items-center justify-between"><h3 className="font-semibold">Student submissions</h3><span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-700">{facultyRows.length} received</span></div>
            {facultyRows.length? <div className="mt-3 space-y-3">{facultyRows.map(sub=><div key={sub.id} className="rounded-xl border border-slate-200 p-4">
              <div className="flex flex-wrap items-start justify-between gap-2"><div><p className="font-semibold">{sub.student?.user.name||"Student"}</p><p className="text-xs text-slate-500">{sub.student?.rollNumber||sub.student?.user.email} · {new Date(sub.submittedAt).toLocaleString()}</p></div>
                {sub.marks!==null&&sub.marks!==undefined?<span className="rounded-lg bg-emerald-50 px-3 py-1 text-sm font-bold text-emerald-700">{sub.marks}/{item.totalMarks}</span>:<span className="text-xs font-semibold text-amber-700">Needs grading</span>}</div>
              {sub.textAnswer&&<p className="mt-3 whitespace-pre-wrap rounded-lg bg-slate-50 p-3 text-sm leading-6">{sub.textAnswer}</p>}
              <form onSubmit={e=>gradeSubmission(e,sub.id,item.id)} className="mt-4 grid gap-3 sm:grid-cols-[120px_1fr_auto] sm:items-end">
                <label className="text-xs font-semibold">Marks (max {item.totalMarks})<input required type="number" min="0" max={item.totalMarks} step="0.5" value={grades[sub.id]?.marks??(sub.marks??"")} onChange={e=>setGrades(old=>({...old,[sub.id]:{marks:e.target.value,feedback:old[sub.id]?.feedback??sub.feedback??""}}))} className="mt-1 w-full rounded-lg border p-2.5 text-sm font-normal"/></label>
                <label className="text-xs font-semibold">Feedback<textarea rows={2} maxLength={2000} value={grades[sub.id]?.feedback??sub.feedback??""} onChange={e=>setGrades(old=>({...old,[sub.id]:{marks:old[sub.id]?.marks??String(sub.marks??""),feedback:e.target.value}}))} className="mt-1 w-full rounded-lg border p-2.5 text-sm font-normal"/></label>
                <button disabled={busy===sub.id||!(grades[sub.id]?.marks??String(sub.marks??"")).trim()} className="rounded-lg bg-indigo-700 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50">{busy===sub.id?"Saving...":"Save grade"}</button>
              </form>
            </div>)}</div>:<p className="mt-3 rounded-lg bg-slate-50 p-4 text-sm text-slate-500">No students have submitted this assignment yet.</p>}
          </div>}
        </article>;
      })}
      {!items.length&&!loading&&<p className="rounded-xl border border-dashed bg-white p-10 text-center text-sm text-slate-500">No assignments are available for this account.</p>}
    </section>
  </main>;
}
