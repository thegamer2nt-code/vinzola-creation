"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import Link from "next/link";
import { Lock, ShieldCheck } from "lucide-react";
import { VCMonogram } from "@/components/brand/Logo";
import { Legend } from "@/components/ui";

function LoginForm() {
  const router = useRouter();
  const sp = useSearchParams();
  const [email, setEmail] = useState("admin@vinzolacreation.com");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/auth", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action: "login", email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Sign-in failed");
        setBusy(false);
        return;
      }
      if (data.redirect !== "/admin") {
        setError("This account does not have administrator permissions.");
        setBusy(false);
        return;
      }
      const next = sp.get("next");
      router.push(next && next.startsWith("/admin") ? next : "/admin");
      router.refresh();
    } catch {
      setError("Network error");
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="plate-raised w-full max-w-md p-7">
      <div className="flex items-center gap-3 border-b border-line pb-4">
        <VCMonogram size={34} className="text-chalk" />
        <div>
          <Legend>Restricted access</Legend>
          <h1 className="display mt-1 text-xl text-chalk">Admin Console</h1>
        </div>
        <Lock size={15} className="ml-auto text-violet-2" />
      </div>

      <label className="mt-5 block">
        <span className="legend mb-1.5 block">Administrator email</span>
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="field"
          autoComplete="username"
        />
      </label>
      <label className="mt-3.5 block">
        <span className="legend mb-1.5 block">Password</span>
        <input
          type="password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="field"
          autoComplete="current-password"
          placeholder="••••••••"
        />
      </label>

      {error && (
        <p className="mt-4 border border-alert/50 bg-alert/10 px-3 py-2.5 text-xs text-alert">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={busy}
        className="mt-5 w-full border border-chalk bg-chalk py-3.5 text-[12px] font-medium uppercase tracking-[0.2em] text-ink transition-all hover:bg-white disabled:opacity-50"
      >
        {busy ? "Verifying…" : "Enter console"}
      </button>

      <p className="legend mt-4 flex items-center gap-2 leading-relaxed">
        <ShieldCheck size={13} className="shrink-0 text-violet-2" />
        Session is HMAC signed and re-checked against the database on every admin request.
      </p>
      <p className="legend mt-3 border border-line bg-[#0c0c0f] p-3">
        admin@vinzolacreation.com / VinZola@2026
      </p>
      <Link href="/" className="legend legend-light mt-4 block text-center hover:text-chalk">
        ← Back to store
      </Link>
    </form>
  );
}

export default function AdminLoginPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-ink px-4">
      <div className="grain absolute inset-0 pointer-events-none" />
      <Suspense fallback={<div className="legend">Loading…</div>}>
        <LoginForm />
      </Suspense>
    </div>
  );
}
