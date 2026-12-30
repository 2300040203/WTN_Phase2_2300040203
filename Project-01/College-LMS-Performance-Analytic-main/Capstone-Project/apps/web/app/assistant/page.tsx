"use client";
import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, BrainCircuit, Send } from "lucide-react";
const api = process.env.NEXT_PUBLIC_AI_URL || "http://localhost:8000/api/v1";
export default function AssistantPage() {
  const [question,setQuestion]=useState("");
  const [answer,setAnswer]=useState("");
  const [loading,setLoading]=useState(false);
  async function ask() {
    if (!question.trim()) return;
    setLoading(true); setAnswer("");
    try {
      const res=await fetch(`${api}/assistant/ask`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({question})});
      if(!res.ok) throw new Error("AI service is unavailable");
      const data=await res.json(); setAnswer(data.answer);
    } catch { setAnswer("The AI service is not running yet. Start the optional FastAPI service from apps/ai-service, then try again."); }
    finally {setLoading(false);}
  }
  return <main className="mx-auto min-h-screen max-w-3xl px-6 py-12">
    <Link href="/" className="text-sm text-indigo-700"><ArrowLeft className="mr-1 inline" size={16}/> Back to dashboard</Link>
    <div className="mt-8 rounded-2xl border bg-white p-7 shadow-sm">
      <div className="flex items-center gap-3"><span className="rounded-xl bg-indigo-50 p-3 text-indigo-700"><BrainCircuit/></span><div><h1 className="text-2xl font-bold">AI Study Assistant</h1><p className="text-sm text-slate-500">Ask a subject-related question</p></div></div>
      <label className="mt-8 block text-sm font-semibold" htmlFor="question">Your question</label>
      <textarea id="question" value={question} onChange={e=>setQuestion(e.target.value)} rows={4} placeholder="Example: Explain normalization in DBMS with a practical example..." className="mt-2 w-full rounded-xl border border-slate-300 p-4 outline-none focus:border-indigo-500"/>
      <button onClick={ask} disabled={loading||!question.trim()} className="mt-3 inline-flex items-center gap-2 rounded-xl bg-indigo-700 px-5 py-3 text-sm font-semibold text-white disabled:opacity-50">{loading?"Thinking...":"Ask assistant"} <Send size={16}/></button>
      {answer&&<div className="mt-6 rounded-xl bg-slate-50 p-5"><h2 className="font-semibold">Assistant response</h2><p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-slate-700">{answer}</p></div>}
    </div>
  </main>;
}
