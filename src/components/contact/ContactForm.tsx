"use client";

import { useState } from "react";
import { Mail, MessageSquare, Send } from "lucide-react";
import { Legend } from "@/components/ui";
import { useStore } from "@/components/providers";

const SUBJECTS = [
  "Order enquiry",
  "Custom printing / bulk order",
  "Returns & exchanges",
  "Size and fit advice",
  "Press & collaborations",
];

export function ContactForm() {
  const { toast } = useStore();
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    subject: SUBJECTS[0],
    message: "",
  });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        toast(data.error ?? "Could not send", "err");
        return;
      }
      toast(data.message ?? "Message sent");
      setForm({ ...form, message: "" });
    } catch {
      toast("Network error", "err");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="plate p-6 md:p-8">
      <div className="flex items-center gap-3 border-b border-line pb-4">
        <MessageSquare size={16} className="text-violet-2" />
        <Legend>Send a message — we reply within one working day</Legend>
      </div>

      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <label className="block">
          <span className="legend mb-1.5 block">Name *</span>
          <input
            required
            minLength={2}
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="field"
            placeholder="Your name"
          />
        </label>
        <label className="block">
          <span className="legend mb-1.5 block">Email *</span>
          <input
            type="email"
            required
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            className="field"
            placeholder="you@example.com"
          />
        </label>
        <label className="block">
          <span className="legend mb-1.5 block">Phone (optional)</span>
          <input
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
            className="field tnum"
            placeholder="+91 ..."
          />
        </label>
        <label className="block">
          <span className="legend mb-1.5 block">Subject</span>
          <select
            value={form.subject}
            onChange={(e) => setForm({ ...form, subject: e.target.value })}
            className="field"
          >
            {SUBJECTS.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </label>
        <label className="block md:col-span-2">
          <span className="legend mb-1.5 block">Message *</span>
          <textarea
            required
            minLength={10}
            rows={7}
            value={form.message}
            onChange={(e) => setForm({ ...form, message: e.target.value })}
            className="field resize-none"
            placeholder="Tell us what you need — quantities, sizes, artwork deadlines…"
          />
        </label>
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-4">
        <button
          type="submit"
          disabled={busy}
          className="flex items-center gap-2 border border-chalk bg-chalk px-7 py-3.5 text-[12px] font-medium uppercase tracking-[0.18em] text-ink transition-all hover:bg-white disabled:opacity-50"
        >
          <Send size={14} />
          {busy ? "Sending…" : "Send message"}
        </button>
        <a
          href="https://wa.me/919820000001?text=Hi%20VINZOLA%20CREATION"
          target="_blank"
          rel="noreferrer"
          className="flex items-center gap-2 border border-line px-5 py-3.5 text-[11px] uppercase tracking-[0.16em] text-chalk transition-colors hover:border-chalk"
        >
          <Mail size={14} /> Or WhatsApp us
        </a>
      </div>
    </form>
  );
}
