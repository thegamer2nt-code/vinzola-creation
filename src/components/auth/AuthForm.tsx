"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Eye, EyeOff, Lock, Mail, User } from "lucide-react";
import { Legend } from "@/components/ui";
import { useStore } from "@/components/providers";

declare global {
  interface Window {
    location: Location;
  }
}

export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const router = useRouter();
  const sp = useSearchParams();
  const { toast, refresh } = useStore();
  const [form, setForm] = useState({ name: "", email: "", password: "", phone: "" });
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const next = sp.get("next") || (mode === "login" ? "/account" : "/account");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/auth", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action: mode, ...form }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Something went wrong");
        setBusy(false);
        return;
      }
      await refresh();
      toast(mode === "login" ? "Welcome back" : "Account created");
      router.push(next);
      router.refresh();
    } catch {
      setError("Network error — try again");
      setBusy(false);
    }
  }

  async function google() {
    setError("");
    try {
      const res = await fetch(
        `/api/auth/google?next=${encodeURIComponent(next)}`,
        { method: "GET" }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "Google sign-in is not configured on this deployment");
        return;
      }
      if (data.url) window.location.href = data.url;
    } catch {
      setError("Could not start Google sign-in");
    }
  }

  const isLogin = mode === "login";

  return (
    <div className="plate-raised w-full max-w-md p-7">
      <div className="flex items-center justify-between border-b border-line pb-4">
        <div>
          <Legend>{isLogin ? "Returning member" : "New member"}</Legend>
          <h1 className="display mt-2 text-2xl text-chalk">
            {isLogin ? "Sign in" : "Create account"}
          </h1>
        </div>
        <Lock size={16} className="text-violet-2" />
      </div>

      <button
        onClick={google}
        className="mt-5 flex w-full items-center justify-center gap-3 border border-line bg-[#0c0c0f] py-3 text-[12px] uppercase tracking-[0.16em] text-chalk transition-colors hover:border-chalk"
      >
        <svg width="15" height="15" viewBox="0 0 48 48" aria-hidden="true">
          <path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.3 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.2 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.6-.4-3.9z" />
          <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.2 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
          <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.3 0-9.7-3.4-11.3-8.1l-6.5 5C9.6 39.6 16.2 44 24 44z" />
          <path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3c-.8 2.3-2.3 4.3-4.2 5.6l6.2 5.2C36.9 40.2 44 35 44 24c0-1.3-.1-2.6-.4-3.9z" />
        </svg>
        Continue with Google
      </button>

      <div className="my-5 flex items-center gap-3">
        <span className="rule flex-1" />
        <span className="legend">or with email</span>
        <span className="rule flex-1" />
      </div>

      <form onSubmit={submit} className="space-y-3.5">
        {!isLogin && (
          <label className="block">
            <span className="legend mb-1.5 block">Full name</span>
            <div className="relative">
              <User size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-dim" />
              <input
                required
                minLength={2}
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="field pl-9"
                placeholder="Aarav Mehta"
                autoComplete="name"
              />
            </div>
          </label>
        )}
        <label className="block">
          <span className="legend mb-1.5 block">Email</span>
          <div className="relative">
            <Mail size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-dim" />
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="field pl-9"
              placeholder="you@example.com"
              autoComplete="email"
            />
          </div>
        </label>
        <label className="block">
          <span className="legend mb-1.5 block">Password</span>
          <div className="relative">
            <Lock size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-dim" />
            <input
              type={show ? "text" : "password"}
              required
              minLength={isLogin ? 1 : 8}
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              className="field pl-9 pr-10"
              placeholder={isLogin ? "••••••••" : "Minimum 8 characters"}
              autoComplete={isLogin ? "current-password" : "new-password"}
            />
            <button
              type="button"
              onClick={() => setShow((s) => !s)}
              aria-label={show ? "Hide password" : "Show password"}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-dim hover:text-chalk"
            >
              {show ? <EyeOff size={14} /> : <Eye size={14} />}
            </button>
          </div>
        </label>

        {error && (
          <p className="border border-alert/50 bg-alert/10 px-3 py-2.5 text-xs text-alert">{error}</p>
        )}

        <button
          type="submit"
          disabled={busy}
          className="w-full border border-chalk bg-chalk py-3.5 text-[12px] font-medium uppercase tracking-[0.2em] text-ink transition-all hover:bg-white disabled:opacity-50"
        >
          {busy ? "Please wait…" : isLogin ? "Sign in" : "Create account"}
        </button>
      </form>

      <p className="mt-5 border-t border-line pt-4 text-center text-sm text-mute">
        {isLogin ? "New to VINZOLA CREATION? " : "Already have an account? "}
        <Link
          href={isLogin ? `/register?next=${encodeURIComponent(next)}` : `/login?next=${encodeURIComponent(next)}`}
          className="text-chalk underline decoration-violet underline-offset-4 hover:text-violet-2"
        >
          {isLogin ? "Create one" : "Sign in"}
        </Link>
      </p>

      {isLogin && (
        <p className="legend mt-4 border border-line bg-[#0c0c0f] p-3 leading-relaxed">
          Demo customer — aarav.mehta@example.com / password123
          <br />
          Demo admin — admin@vinzolacreation.com / VinZola@2026
        </p>
      )}
    </div>
  );
}
