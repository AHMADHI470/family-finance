"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../supabase";

export default function LoginPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleLogin(e: FormEvent) {
    e.preventDefault();

    setLoading(true);
    setError("");

    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

if (error) {
  setError(error.message);
  setLoading(false);
  return;
}

    router.push("/");
    router.refresh();
  }

  return (
    <main
      dir="rtl"
      className="flex min-h-screen items-center justify-center bg-slate-100 p-4"
    >
      <div className="w-full max-w-md rounded-3xl bg-white p-7 shadow-xl">
        <div className="mb-8 text-center">
          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-3xl bg-slate-900 text-4xl">
            💰
          </div>

          <h1 className="mt-5 text-3xl font-black">
            حساباتنا
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            تسجيل الدخول إلى الحساب المشترك
          </p>
        </div>

        <form onSubmit={handleLogin} className="space-y-5">
          <div>
            <label className="mb-2 block font-bold">
              البريد الإلكتروني
            </label>

            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="example@email.com"
              required
className="w-full rounded-2xl border px-4 py-3 text-slate-900 placeholder:text-slate-400 outline-none transition focus:border-slate-900"            />
          </div>

          <div>
            <label className="mb-2 block font-bold">
              كلمة المرور
            </label>

            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
className="w-full rounded-2xl border px-4 py-3 text-slate-900 placeholder:text-slate-400 outline-none transition focus:border-slate-900"            />
          </div>

          {error && (
            <div className="rounded-2xl bg-red-50 p-3 text-center text-sm font-bold text-red-600">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-2xl bg-slate-900 py-4 text-lg font-black text-white transition hover:bg-slate-700 disabled:opacity-50"
          >
            {loading ? "جاري الدخول..." : "تسجيل الدخول"}
          </button>
        </form>
      </div>
    </main>
  );
}