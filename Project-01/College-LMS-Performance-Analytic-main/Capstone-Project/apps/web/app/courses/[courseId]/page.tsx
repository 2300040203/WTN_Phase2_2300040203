"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, BookOpen, CheckCircle2, Circle, Plus, RefreshCw } from "lucide-react";

const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api/v1";
type Lesson = { id: string; title: string; content?: string | null; sequence: number };
type Course = { id: string; title: string; description?: string; subject?: { name: string; code: string }; faculty?: { user?: { name: string } } };

export default function CoursePage() {
  const params = useParams<{ courseId: string }>();
  const [token,setToken]=useState("");
  const [user,setUser]=useState<{role:string}|null>(null);
  const [course,setCourse]=useState<Course|null>(null);
  const [lessons,setLessons]=useState<Lesson[]>([]);
  const [completed,setCompleted]=useState<string[]>([]);
  const [title,setTitle]=useState("");
  const [content,setContent]=useState("");
  const [sequence,setSequence]=useState("1");
  const [error,setError]=useState("");
  const [notice,setNotice]=useState("");
  const [loading,setLoading]=useState(false);

  async function request(path:string, init:RequestInit={}) {
    const res=await fetch(`${API}${path}`,{...init,headers:{"Content-Type":"application/json",Authorization:`Bearer ${token}`,...(init.headers||{})}});
    const data=await res.json().catch(()=>({}));
    if(!res.ok) throw new Error(data.error || data.message || "Request failed");
    return data;
  }
  async function load(accessToken=token) {
    if(!accessToken) return;
    setLoading(true);setError("");
    try {
      const meRes=await fetch(`${API}/users/me`,{headers:{Authorization:`Bearer ${accessToken}`}});
      const me=await meRes.json(); if(!meRes.ok) throw new Error(me.error||"Session expired");
      setUser(me);setToken(accessToken);
      const courses=me.role==="STUDENT" ? (await fetch(`${API}/courses/mine`,{headers:{Authorization:`Bearer ${accessToken}`} }).then(r=>r.json())).map((e:any)=>e.course) : await fetch(`${API}/courses`,{headers:{Authorization:`Bearer ${accessToken}`} }).then(r=>r.json());
      const found=courses.find((c:Course)=>c.id===params.courseId);
      if(!found) throw new Error("Course not found or you do not have access.");
      setCourse(found);
      const rows=await fetch(`${API}/courses/${params.courseId}/lessons`,{headers:{Authorization:`Bearer ${accessToken}`}});
      const lessonData=await rows.json();if(!rows.ok)throw new Error(lessonData.error||"Unable to load lessons");
      setLessons(lessonData);
      if(me.role==="STUDENT") {
        const progress=await fetch(`${API}/students/me/progress`,{headers:{Authorization:`Bearer ${accessToken}`}});
        if(progress.ok) setCompleted((await progress.json()).filter((x:any)=>x.lessonId).map((x:any)=>x.lessonId));
      }
    } catch(e){setError(e instanceof Error?e.message:"Unable to load course");}
    finally{setLoading(false);}
  }
  useEffect(()=>{const saved=sessionStorage.getItem("college-lms-token");if(saved){setToken(saved);void load(saved);}},[]);

  async function addLesson(e:FormEvent) {
    e.preventDefault();setError("");setNotice("");
    try {
      await request(`/courses/${params.courseId}/lessons`,{method:"POST",body:JSON.stringify({title,content,sequence:Number(sequence),isPublished:true})});
      setTitle("");setContent("");setSequence(String(lessons.length+2));setNotice("Lesson published.");await load();
    } catch(e){setError(e instanceof Error?e.message:"Unable to publish lesson");}
  }
  async function markComplete(id:string) {
    setError("");
    try {
      await request(`/lessons/${id}/complete`,{method:"POST",body:JSON.stringify({})});
      setCompleted(old=>old.includes(id)?old:[...old,id]);
    }
    catch(e){setError(e instanceof Error?e.message:"Unable to update progress");}
  }

  return <main className="mx-auto min-h-screen max-w-5xl px-5 py-9">
    <Link href="/" className="text-sm font-semibold text-indigo-700"><ArrowLeft className="mr-1 inline" size={16}/> Dashboard</Link>
    <header className="mt-6 rounded-3xl bg-gradient-to-br from-indigo-900 to-blue-700 p-7 text-white">
      <p className="text-xs font-semibold uppercase tracking-widest text-indigo-200">{course?.subject?.code || "COURSE CONTENT"}</p>
      <h1 className="mt-2 text-3xl font-bold">{course?.title || "Course workspace"}</h1>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-indigo-100">{course?.description || "Lessons, learning materials and course progress."}</p>
      <p className="mt-4 text-sm text-indigo-200">{course?.subject?.name || ""} {course?.faculty?.user?.name ? `· ${course.faculty.user.name}` : ""}</p>
    </header>
    <div className="mt-7 flex items-center justify-between"><div><h2 className="text-xl font-bold">Course lessons</h2><p className="text-sm text-slate-500">{lessons.length} published lessons · {completed.length} completed</p></div><button onClick={()=>load()} className="inline-flex items-center gap-2 rounded-lg border bg-white px-3 py-2 text-sm"><RefreshCw size={15}/> Refresh</button></div>
    {error&&<p role="alert" className="mt-4 rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}
    {notice&&<p className="mt-4 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-700">{notice}</p>}
    <section className="mt-4 space-y-3">{lessons.map(lesson=><article key={lesson.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex items-start gap-3"><span className="mt-1 text-indigo-700"><BookOpen size={20}/></span><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center justify-between gap-2"><h3 className="font-bold">Lesson {lesson.sequence}: {lesson.title}</h3>{user?.role==="STUDENT"&&<button onClick={()=>markComplete(lesson.id)} className={`inline-flex items-center gap-1 text-xs font-semibold ${completed.includes(lesson.id)?"text-emerald-700":"text-indigo-700"}`}>{completed.includes(lesson.id)?<CheckCircle2 size={16}/>:<Circle size={16}/>} {completed.includes(lesson.id)?"Completed":"Mark complete"}</button>}</div><p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-slate-600">{lesson.content || "No lesson content has been added yet."}</p></div></div></article>)}
      {!lessons.length&&!loading&&<p className="rounded-xl border border-dashed bg-white p-8 text-center text-sm text-slate-500">No published lessons yet.</p>}</section>
    {(user?.role==="FACULTY"||user?.role==="ADMIN")&&<section className="mt-8 rounded-2xl border bg-white p-6 shadow-sm"><div className="flex items-center gap-2"><Plus className="text-indigo-700"/><h2 className="font-bold">Publish a lesson</h2></div><form onSubmit={addLesson} className="mt-4 grid gap-4"><label className="text-sm font-semibold">Lesson title<input required minLength={3} value={title} onChange={e=>setTitle(e.target.value)} className="mt-1 w-full rounded-lg border p-3 font-normal"/></label><label className="text-sm font-semibold">Lesson content<textarea value={content} onChange={e=>setContent(e.target.value)} rows={6} className="mt-1 w-full rounded-lg border p-3 font-normal" placeholder="Explain the topic, add examples and practical steps..."/></label><label className="text-sm font-semibold">Sequence number<input type="number" min="1" required value={sequence} onChange={e=>setSequence(e.target.value)} className="mt-1 w-32 rounded-lg border p-3 font-normal"/></label><button disabled={loading} className="w-fit rounded-lg bg-indigo-700 px-5 py-3 text-sm font-semibold text-white">Publish lesson</button></form></section>}
  </main>;
}
