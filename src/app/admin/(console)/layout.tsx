import type { ReactNode } from "react";
import { requireAdmin } from "@/lib/auth";
import { AdminNav } from "@/components/admin/Nav";

export const dynamic = "force-dynamic";

/** Route group so /admin/login stays outside the authenticated console shell. */
export default async function AdminConsoleLayout({ children }: { children: ReactNode }) {
  const admin = await requireAdmin();
  return (
    <div className="min-h-screen bg-ink">
      <AdminNav email={admin.email} />
      <div className="lg:pl-[220px]">
        <div className="mx-auto max-w-[1500px] px-4 py-6 md:px-8 md:py-8">{children}</div>
      </div>
    </div>
  );
}
