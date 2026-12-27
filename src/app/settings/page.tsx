import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { AccountDashboard } from "@/components/account/Dashboard";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Account Settings" };

export default async function SettingsPage() {
  const user = await requireUser("/login?next=/settings");
  return (
    <div className="mx-auto max-w-[1600px] px-4 py-10 md:px-8 md:py-14">
      <header className="border-b border-line pb-6">
        <span className="legend">Signed in as {user.email}</span>
        <h1 className="display mt-3 text-[clamp(2.2rem,6vw,4.5rem)] text-chalk">
          Account Settings
        </h1>
      </header>
      <AccountDashboard initialTab="settings" />
    </div>
  );
}
