"use client";

import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";
import { ArrowLeft, BookOpenCheck, Clock3, Plus, RefreshCw, Send, Award } from "lucide-react";

const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api/v1";
type User={id:string;name:string;email:string;role:"ADMIN"|"FACULTY"|"STUDENT"};
type Question={id:string;questionText:string;questionType:"MCQ"|"DESCRIPTIVE";options?:string[]|null;marks:number};
type Exam={id:string;title:string;durationMin:number;totalMarks:number;isPublished:boolean;course:{id:string;title:string};_count?:{questions:number;attempts:number}};
type Attempt={id:string;startedAt:string;submittedAt?:string|null;score?:number|null;answers?:Record<string,{answer:string;awardedMarks:number|null;feedback?:string}>;student?:{rollNumber:string;user:{name:string;email:string}};exam?:{questions:{id:string;questionText:string;questionType:string;marks:number}[]}};
type DraftQuestion={questionText:string;questionType:"MCQ"|"DESCRIPTIVE";options:string;correctAnswer:string;marks:string};
const blankQuestion=():DraftQuestion=>({questionText:"",questionType:"MCQ",options:"Option A\nOption B\nOption C\nOption D",correctAnswer:"Option A",marks:"1"});

export default function ExamsPage(){
  const [token,setToken]=useState("");const [user,setUser]=useState<User|null>(null);
  const [exams,setExams]=useState<Exam[]>([]);const [courses,setCourses]=useState<{id:string;title:string}[]>([]);
  const [error,setError]=useState("");const [notice,setNotice]=useState("");const [busy,setBusy]=useState("");
  const [title,setTitle]=useState("");const [courseId,setCourseId]=useState("");const [duration,setDuration]=useState("30");const [published,setPublished]=useState(true);const [drafts,setDrafts]=useState<DraftQuestion[]>([blankQuestion()]);
  const [activeExam,setActiveExam]=useState<{exam:Exam;questions:Question[];attemptId:string;deadline:string}|null>(null);
  const [answers,setAnswers]=useState<Record<string,string>>({});const [remaining,setRemaining]=useState(0);
  const [attempts,setAttempts]=useState<Record<string,Attempt[]>>({});const [grades,setGrades]=useState<Record<string,string>>({});
  const [myResults,setMyResults]=useState<any[]>([]);

  async function api(path:string,accessToken=token,init:RequestInit={}){
    const r=await fetch(`${API}${path}`,{...init,headers:{"Content-Type":"application/json",Authorization:`Bearer ${accessToken}`,...(init.headers||{})}});
    const d=await r.json().catch(()=>({}));if(!r.ok)throw new Error(d.message||d.error||"Request failed");return d;
  }
  async function load(t=token){
    if(!t)return;setError("");
    try{const me:User=await api("/users/me",t);setUser(me);const list:Exam[]=await api("/exams",t);setExams(list);
      if(me.role==="STUDENT"){setMyResults(await api("/exams/me/results",t));}
      if(me.role!=="STUDENT"){const c=await api("/courses",t);setCourses(c.map((x:any)=>({id:x.id,title:x.title})));
        const pairs=await Promise.all(list.map(async e=>[e.id,await api(`/exams/${e.id}/attempts`,t).catch(()=>[])] as const));setAttempts(Object.fromEntries(pairs));}
    }catch(e){setError(e instanceof Error?e.message:"Unable to load exams");}
  }
  useEffect(()=>{const t=sessionStorage.getItem("college-lms-token");if(t){setToken(t);void load(t);}},[]);
  useEffect(()=>{if(!activeExam)return;const update=()=>setRemaining(Math.max(0,Math.ceil((new Date(activeExam.deadline).getTime()-Date.now())/1000)));update();const id=window.setInterval(update,1000);return()=>window.clearInterval(id);},[activeExam]);
  const timeLabel=useMemo(()=>`${Math.floor(remaining/60).toString().padStart(2,"0")}:${(remaining%60).toString().padStart(2,"0")}`,[remaining]);
  useEffect(()=>{if(activeExam&&remaining===0&&busy!=="submit")void submitExam();},[remaining,activeExam,busy]);

  function updateDraft(i:number,patch:Partial<DraftQuestion>){setDrafts(old=>old.map((q,n)=>n===i?{...q,...patch}:q));}
  async function createExam(e:FormEvent<HTMLFormElement>){
    e.preventDefault();setBusy("create");setError("");setNotice("");
    try{const questions=drafts.map(q=>({questionText:q.questionText,questionType:q.questionType,marks:Number(q.marks),...(q.questionType==="MCQ"?{options:q.options.split("\n").map(x=>x.trim()).filter(Boolean),correctAnswer:q.correctAnswer}:{})}));
      await api("/exams",token,{method:"POST",body:JSON.stringify({courseId,title,durationMin:Number(duration),isPublished:published,questions})});
      setTitle("");setDrafts([blankQuestion()]);setNotice("Exam created successfully.");await load();
    }catch(e){setError(e instanceof Error?e.message:"Unable to create exam");}finally{setBusy("");}
  }
  async function startExam(exam:Exam){
    setBusy(exam.id);setError("");
    try{const detail=await api(`/exams/${exam.id}`);const started=await api(`/exams/${exam.id}/start`,token,{method:"POST"});
      setAnswers({});setActiveExam({exam,questions:detail.questions,attemptId:started.id,deadline:started.deadlineAt});
    }catch(e){setError(e instanceof Error?e.message:"Unable to start exam");}finally{setBusy("");}
  }
  async function submitExam(){
    if(!activeExam)return;setBusy("submit");setError("");
    try{const result=await api(`/exams/${activeExam.exam.id}/submit`,token,{method:"POST",body:JSON.stringify({answers})});
      setNotice(`Exam submitted. Your automatically evaluated score is ${result.score}/${result.totalMarks}${result.descriptivePending?" · Descriptive answers are awaiting faculty review.":""}`);
      setActiveExam(null);await load();
    }catch(e){setError(e instanceof Error?e.message:"Unable to submit exam");}finally{setBusy("");}
  }
  async function grade(attemptId:string,questionId:string,examId:string){
    setBusy(`${attemptId}:${questionId}`);setError("");
    try{await api(`/exam-attempts/${attemptId}/grade`,token,{method:"PATCH",body:JSON.stringify({questionId,marks:Number(grades[`${attemptId}:${questionId}`]||0)})});
      const rows=await api(`/exams/${examId}/attempts`);setAttempts(old=>({...old,[examId]:rows}));setNotice("Descriptive answer grade saved.");
    }catch(e){setError(e instanceof Error?e.message:"Unable to grade answer");}finally{setBusy("");}
  }
  return <main className="mx-auto min-h-screen max-w-6xl px-5 py-9">
    <Link href="/" className="text-sm font-semibold text-indigo-700"><ArrowLeft className="mr-1 inline" size={16}/> Dashboard</Link>
    <header className="mt-7 flex flex-wrap items-center justify-between gap-3"><div className="flex items-center gap-3"><span className="rounded-xl bg-indigo-50 p-3 text-indigo-700"><BookOpenCheck/></span><div><h1 className="text-2xl font-bold">Examinations</h1><p className="text-sm text-slate-500">Create exams, take timed assessments and evaluate results.</p></div></div>
      <button onClick={()=>load()} disabled={!token} className="inline-flex items-center gap-2 rounded-lg border bg-white px-4 py-2.5 text-sm font-semibold"><RefreshCw size={15}/>Refresh</button></header>
    {user&&<p className="mt-4 text-xs font-semibold uppercase tracking-wider text-indigo-700">{user.role} workspace · {user.name}</p>}
    {error&&<p role="alert" className="mt-5 rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}
    {notice&&<p role="status" className="mt-5 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-700">{notice}</p>}

    {activeExam&&<section className="mt-6 rounded-2xl border-2 border-indigo-200 bg-white p-5 shadow-sm sm:p-7">
      <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-xs font-bold uppercase text-indigo-700">{activeExam.exam.course.title}</p><h2 className="mt-1 text-xl font-bold">{activeExam.exam.title}</h2><p className="mt-1 text-sm text-slate-500">Answer all questions and submit before time expires.</p></div><span className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-lg font-bold tabular-nums ${remaining<60?"bg-rose-100 text-rose-700":"bg-amber-50 text-amber-800"}`}><Clock3 size={18}/>{timeLabel}</span></div>
      <div className="mt-5 space-y-4">{activeExam.questions.map((q,i)=><article key={q.id} className="rounded-xl border p-4"><div className="flex justify-between gap-3"><h3 className="font-semibold">{i+1}. {q.questionText}</h3><span className="shrink-0 text-xs font-bold text-slate-500">{q.marks} marks</span></div>
        {q.questionType==="MCQ"?<div className="mt-3 grid gap-2 sm:grid-cols-2">{(q.options||[]).map(opt=><label key={opt} className={`flex cursor-pointer items-center gap-2 rounded-lg border p-3 text-sm ${answers[q.id]===opt?"border-indigo-500 bg-indigo-50":""}`}><input type="radio" name={q.id} checked={answers[q.id]===opt} onChange={()=>setAnswers(old=>({...old,[q.id]:opt}))}/>{opt}</label>)}</div>:
          <textarea rows={4} value={answers[q.id]||""} onChange={e=>setAnswers(old=>({...old,[q.id]:e.target.value}))} placeholder="Write your answer..." className="mt-3 w-full rounded-lg border p-3 text-sm"/>}
      </article>)}</div>
      <button onClick={submitExam} disabled={busy==="submit"} className="mt-5 inline-flex items-center gap-2 rounded-lg bg-indigo-700 px-5 py-3 text-sm font-semibold text-white disabled:opacity-50"><Send size={16}/>{busy==="submit"?"Submitting...":"Submit examination"}</button>
    </section>}

    {!activeExam&&user?.role!=="STUDENT"&&<section className="mt-7 rounded-2xl border bg-white p-5 shadow-sm sm:p-6">
      <h2 className="flex items-center gap-2 text-lg font-bold"><Plus size={19}/> Create examination</h2>
      <form onSubmit={createExam} className="mt-4 space-y-4">
        <div className="grid gap-3 sm:grid-cols-3"><label className="text-sm font-semibold sm:col-span-2">Exam title<input required minLength={3} value={title} onChange={e=>setTitle(e.target.value)} className="mt-1 w-full rounded-lg border p-2.5 font-normal"/></label>
          <label className="text-sm font-semibold">Course<select required value={courseId} onChange={e=>setCourseId(e.target.value)} className="mt-1 w-full rounded-lg border p-2.5 font-normal"><option value="">Select course</option>{courses.map(c=><option key={c.id} value={c.id}>{c.title}</option>)}</select></label>
          <label className="text-sm font-semibold">Duration (minutes)<input type="number" min="1" max="360" required value={duration} onChange={e=>setDuration(e.target.value)} className="mt-1 w-full rounded-lg border p-2.5 font-normal"/></label>
          <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={published} onChange={e=>setPublished(e.target.checked)}/> Publish immediately</label>
        </div>
        <div className="space-y-3">{drafts.map((q,i)=><div key={i} className="rounded-xl border p-4"><div className="mb-3 flex items-center justify-between"><h3 className="font-semibold">Question {i+1}</h3><button type="button" onClick={()=>setDrafts(old=>old.length>1?old.filter((_,n)=>n!==i):old)} className="text-xs font-semibold text-rose-600">Remove</button></div>
          <label className="block text-sm font-semibold">Question<textarea required minLength={3} rows={2} value={q.questionText} onChange={e=>updateDraft(i,{questionText:e.target.value})} className="mt-1 w-full rounded-lg border p-2.5 font-normal"/></label>
          <div className="mt-3 grid gap-3 sm:grid-cols-3"><label className="text-sm font-semibold">Type<select value={q.questionType} onChange={e=>updateDraft(i,{questionType:e.target.value as "MCQ"|"DESCRIPTIVE"})} className="mt-1 w-full rounded-lg border p-2.5 font-normal"><option value="MCQ">Multiple choice</option><option value="DESCRIPTIVE">Descriptive</option></select></label>
            <label className="text-sm font-semibold">Marks<input type="number" min="1" max="100" value={q.marks} onChange={e=>updateDraft(i,{marks:e.target.value})} className="mt-1 w-full rounded-lg border p-2.5 font-normal"/></label>
            {q.questionType==="MCQ"&&<label className="text-sm font-semibold">Correct answer<select value={q.correctAnswer} onChange={e=>updateDraft(i,{correctAnswer:e.target.value})} className="mt-1 w-full rounded-lg border p-2.5 font-normal">{q.options.split("\n").map(x=>x.trim()).filter(Boolean).map(x=><option key={x}>{x}</option>)}</select></label>}</div>
          {q.questionType==="MCQ"&&<label className="mt-3 block text-sm font-semibold">Options (one per line)<textarea required rows={3} value={q.options} onChange={e=>updateDraft(i,{options:e.target.value})} className="mt-1 w-full rounded-lg border p-2.5 font-normal"/></label>}
        </div>)}</div>
        <div className="flex flex-wrap gap-2"><button type="button" onClick={()=>setDrafts(old=>[...old,blankQuestion()])} className="rounded-lg border px-4 py-2.5 text-sm font-semibold">Add question</button><button disabled={busy==="create"||!courseId} className="rounded-lg bg-indigo-700 px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50">{busy==="create"?"Creating...":"Create exam"}</button></div>
      </form>
    </section>}

    {!activeExam&&<section className="mt-7 space-y-4"><h2 className="text-lg font-bold">{user?.role==="STUDENT"?"Available examinations":"Examinations and submissions"}</h2>
      {exams.map(exam=><article key={exam.id} className="rounded-2xl border bg-white p-5 shadow-sm"><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-xs font-bold uppercase text-indigo-700">{exam.course.title}</p><h3 className="mt-1 text-lg font-bold">{exam.title}</h3><p className="mt-1 text-sm text-slate-500">{exam.durationMin} minutes · {exam.totalMarks} marks · {exam._count?.questions??0} questions</p></div>
        {user?.role==="STUDENT"?<button disabled={busy===exam.id} onClick={()=>startExam(exam)} className="rounded-lg bg-indigo-700 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50">{busy===exam.id?"Starting...":"Start exam"}</button>:<span className={`rounded-lg px-3 py-1.5 text-xs font-bold ${exam.isPublished?"bg-emerald-50 text-emerald-700":"bg-slate-100 text-slate-600"}`}>{exam.isPublished?"Published":"Draft"}</span>}</div>
        {(user?.role==="FACULTY"||user?.role==="ADMIN")&&<div className="mt-4 border-t pt-4"><h4 className="font-semibold">Student attempts ({(attempts[exam.id]||[]).length})</h4>{(attempts[exam.id]||[]).map(a=><div key={a.id} className="mt-3 rounded-xl bg-slate-50 p-3"><div className="flex flex-wrap justify-between gap-2 text-sm"><span className="font-semibold">{a.student?.user.name||"Student"} · {a.student?.rollNumber||a.student?.user.email}</span><span className="font-bold">{a.score??0}/{exam.totalMarks} marks {a.submittedAt?"· Submitted":"· In progress"}</span></div>
          {a.submittedAt&&(Object.entries(a.answers||{}) as [string,{answer:string;awardedMarks:number|null;feedback?:string}][]).map(([qid,answer])=>{const q=a.exam?.questions.find(item=>item.id===qid);return answer.awardedMarks===null?<div key={qid} className="mt-3 rounded-lg border bg-white p-3"><p className="text-sm font-semibold">{q?.questionText||"Descriptive response"} <span className="text-xs font-normal text-slate-500">({q?.marks??"?"} marks)</span></p><p className="mt-1 whitespace-pre-wrap text-sm text-slate-600">{answer.answer||"No answer provided"}</p><div className="mt-2 flex gap-2"><input type="number" min="0" max={q?.marks??100} step="1" placeholder="Marks" value={grades[`${a.id}:${qid}`]??""} onChange={e=>setGrades(old=>({...old,[`${a.id}:${qid}`]:e.target.value}))} className="w-24 rounded-lg border p-2 text-sm"/><button onClick={()=>grade(a.id,qid,exam.id)} disabled={busy===`${a.id}:${qid}`} className="rounded-lg bg-indigo-700 px-3 py-2 text-xs font-semibold text-white">Save grade</button></div></div>:null;})}
        </div>)}</div>}
      </article>)}
      {!exams.length&&<p className="rounded-xl border border-dashed bg-white p-10 text-center text-sm text-slate-500">No examinations available.</p>}
    </section>}
    {user?.role==="STUDENT"&&!activeExam&&<section className="mt-7 rounded-2xl border bg-white p-5 shadow-sm"><h2 className="text-lg font-bold">My examination results</h2>
      {myResults.length?<div className="mt-3 divide-y">{myResults.map(row=><div key={row.id} className="flex flex-wrap items-center justify-between gap-3 py-3"><div><p className="font-semibold">{row.exam.title}</p><p className="text-xs text-slate-500">{row.exam.course.title} · {row.submittedAt?new Date(row.submittedAt).toLocaleString():"Submitted"}</p></div><span className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-3 py-2 text-sm font-bold text-emerald-700"><Award size={15}/>{row.score??0}/{row.exam.totalMarks??"—"}</span></div>)}</div>:<p className="mt-3 text-sm text-slate-500">Your submitted exam results will appear here.</p>}
    </section>}
    {user?.role==="STUDENT"&&!activeExam&&<p className="mt-5 text-xs text-slate-500">Each exam permits one attempt. MCQ answers are auto-evaluated; descriptive answers are graded by faculty.</p>}
  </main>;
}
