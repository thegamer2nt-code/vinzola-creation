import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { AccountDashboard } from "@/components/account/Dashboard";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "My Account" };

export default async function AccountPage() {
  const user = await requireUser("/login?next=/account");
  return (
    <div className="mx-auto max-w-[1600px] px-4 py-10 md:px-8 md:py-14">
      <header className="border-b border-line pb-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="legend">Member — {user.email}</span>
            <h1 className="display mt-3 text-[clamp(2.2rem,6vw,4.5rem)] text-chalk">
              My Account
            </h1>
          </div>
          <span className="flex items-center gap-2 legend legend-light">
            <span className="lamp" /> Session secured
          </span>
        </div>
      </header>
      <AccountDashboard />
    </div>
  );
}
