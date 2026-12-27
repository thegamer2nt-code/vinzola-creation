import type { Metadata } from "next";
import { Suspense } from "react";
import Image from "next/image";
import { AuthForm } from "@/components/auth/AuthForm";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage() {
  return (
    <div className="relative min-h-[calc(100vh-8rem)] overflow-hidden">
      <div className="absolute inset-0">
        <Image
          src="/images/look-01.jpg"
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
            <span className="legend text-violet-2">Member access</span>
            <h2 className="display mt-4 text-[clamp(2.4rem,5vw,4.4rem)] text-chalk">
              Your fits,
              <br />
              <span className="foil">your files,</span>
              <br />
              one login.
            </h2>
            <p className="mt-5 text-sm leading-relaxed text-mute md:text-base">
              Track orders, re-order in one tap, keep your saved designs and manage addresses —
              all behind a single secure session.
            </p>
            <ul className="mt-7 space-y-2.5">
              {[
                "Order tracking with live status",
                "Saved custom designs & artwork",
                "Wishlist and price-drop alerts",
                "Faster checkout with saved addresses",
              ].map((t) => (
                <li key={t} className="flex items-center gap-3 text-sm text-mute">
                  <span className="h-1.5 w-1.5 rotate-45 bg-violet" />
                  {t}
                </li>
              ))}
            </ul>
          </div>
          <Suspense fallback={<div className="legend">Loading…</div>}>
            <AuthForm mode="login" />
          </Suspense>
        </div>
      </div>
    </div>
  );
}
