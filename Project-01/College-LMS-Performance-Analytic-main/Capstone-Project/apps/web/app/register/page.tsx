"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { GraduationCap } from "lucide-react";

const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api/v1";
type Department = { id: string; name: string; code: string };

export default function RegisterPage() {
  const router = useRouter();
  const [departments, setDepartments] = useState<Department[]>([]);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rollNumber, setRollNumber] = useState("");
  const [departmentId, setDepartmentId] = useState("");
  const [semester, setSemester] = useState("1");
  const [admissionYear, setAdmissionYear] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch(`${API}/departments`)
      .then(async response => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.message || data.error || "Unable to load departments.");
        setDepartments(data);
        if (data.length) setDepartmentId(data[0].id);
      })
      .catch(reason => setError(reason instanceof Error ? reason.message : "Unable to load departments."));
  }, []);

  async function register(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      const response = await fetch(`${API}/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name, email, password, rollNumber, departmentId,
          semester: Number(semester),
          ...(admissionYear ? { admissionYear: Number(admissionYear) } : {})
        })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || data.error || "Registration failed.");
      sessionStorage.setItem("college-lms-token", data.accessToken);
      router.push("/");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Registration failed.");
      setLoading(false);
    }
  }

  return <main className="grid min-h-screen place-items-center bg-slate-50 px-5 py-10">
    <section className="w-full max-w-xl rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
      <div className="mb-6 flex items-center gap-3">
        <span className="rounded-xl bg-indigo-700 p-3 text-white"><GraduationCap size={25}/></span>
        <div><p className="text-xl font-bold">Student registration</p><p className="text-xs tracking-wide text-slate-500">CREATE YOUR COLLEGE LMS ACCOUNT</p></div>
      </div>
      <p className="mb-6 text-sm leading-6 text-slate-600">Provide your student profile details to create an account. Your account will be assigned the Student role.</p>
      <form onSubmit={register} className="grid gap-4 sm:grid-cols-2">
        <label className="text-sm font-semibold sm:col-span-2">Full name
          <input required minLength={2} maxLength={100} autoComplete="name" value={name} onChange={event => setName(event.target.value)} className="mt-1 w-full rounded-xl border border-slate-300 px-4 py-3 font-normal"/>
        </label>
        <label className="text-sm font-semibold sm:col-span-2">Email address
          <input required type="email" maxLength={254} autoComplete="email" value={email} onChange={event => setEmail(event.target.value)} className="mt-1 w-full rounded-xl border border-slate-300 px-4 py-3 font-normal"/>
        </label>
        <label className="text-sm font-semibold sm:col-span-2">Password
          <input required type="password" minLength={8} maxLength={128} autoComplete="new-password" value={password} onChange={event => setPassword(event.target.value)} className="mt-1 w-full rounded-xl border border-slate-300 px-4 py-3 font-normal"/>
          <span className="mt-1 block text-xs font-normal text-slate-500">Use at least 8 characters.</span>
        </label>
        <label className="text-sm font-semibold">Roll number
          <input required minLength={2} maxLength={32} value={rollNumber} onChange={event => setRollNumber(event.target.value)} className="mt-1 w-full rounded-xl border border-slate-300 px-4 py-3 font-normal"/>
        </label>
        <label className="text-sm font-semibold">Department
          <select required value={departmentId} onChange={event => setDepartmentId(event.target.value)} className="mt-1 w-full rounded-xl border border-slate-300 px-4 py-3 font-normal">
            <option value="" disabled>Select department</option>
            {departments.map(department => <option key={department.id} value={department.id}>{department.code} · {department.name}</option>)}
          </select>
        </label>
        <label className="text-sm font-semibold">Semester
          <select required value={semester} onChange={event => setSemester(event.target.value)} className="mt-1 w-full rounded-xl border border-slate-300 px-4 py-3 font-normal">
            {Array.from({ length: 12 }, (_, index) => index + 1).map(value => <option key={value} value={value}>{value}</option>)}
          </select>
        </label>
        <label className="text-sm font-semibold">Admission year <span className="font-normal text-slate-500">(optional)</span>
          <input type="number" min="1900" max={new Date().getFullYear() + 1} value={admissionYear} onChange={event => setAdmissionYear(event.target.value)} className="mt-1 w-full rounded-xl border border-slate-300 px-4 py-3 font-normal"/>
        </label>
        {error && <p role="alert" className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700 sm:col-span-2">{error}</p>}
        <button disabled={loading || !departments.length} className="rounded-xl bg-indigo-700 px-4 py-3 font-semibold text-white disabled:opacity-60 sm:col-span-2">
          {loading ? "Creating account..." : "Register"}
        </button>
      </form>
      <p className="mt-5 text-center text-sm text-slate-600">Already registered? <Link href="/" className="font-semibold text-indigo-700 hover:underline">Sign in</Link></p>
    </section>
  </main>;
}
