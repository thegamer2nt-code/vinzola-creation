import type { Metadata } from "next";
import { Suspense } from "react";
import Image from "next/image";
import { AuthForm } from "@/components/auth/AuthForm";

export const metadata: Metadata = { title: "Create account" };

export default function RegisterPage() {
  return (
    <div className="relative min-h-[calc(100vh-8rem)] overflow-hidden">
      <div className="absolute inset-0">
        <Image
          src="/images/look-02.jpg"
          alt=""
          fill
          sizes="100vw"
          className="object-cover opacity-35"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-ink via-ink/92 to-ink/70" />
      </div>
      <div className="relative mx-auto flex min-h-[calc(100vh-8rem)] max-w-[1600px] items-center px-4 py-14 md:px-8">
        <div className="grid w-full gap-10 lg:grid-cols-[1fr_auto] lg:items-center">
          <div className="hidden max-w-lg lg:block">
            <span className="legend text-violet-2">Join the house</span>
            <h2 className="display mt-4 text-[clamp(2.4rem,5vw,4.4rem)] text-chalk">
              Wear your
              <br />
              <span className="foil">identity.</span>
            </h2>
            <p className="mt-5 text-sm leading-relaxed text-mute md:text-base">
              Create a VINZOLA CREATION account to save designs, track custom print jobs and get
              first access to every lot before it goes public.
            </p>
            <div className="mt-8 grid grid-cols-3 gap-px border border-line bg-line">
              {[
                ["10%", "off first order"],
                ["48h", "dispatch"],
                ["1", "piece minimum"],
              ].map(([k, v]) => (
                <div key={v} className="bg-ink px-3 py-4">
                  <div className="display text-2xl text-chalk">{k}</div>
                  <div className="legend mt-1">{v}</div>
                </div>
              ))}
            </div>
          </div>
          <Suspense fallback={<div className="legend">Loading…</div>}>
            <AuthForm mode="register" />
          </Suspense>
        </div>
      </div>
    </div>
  );
}
