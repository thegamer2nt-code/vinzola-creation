import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { customDesigns, customPrintOrders, users } from "@/db/schema";
import { AdminShellHead, PrintsManager } from "@/components/admin/ManagersA";
import { Legend } from "@/components/ui";

export const dynamic = "force-dynamic";
export const metadata = { title: "Custom Printing · Admin" };

export default async function AdminPrintsPage() {
  const rows = await db
    .select({
      print: customPrintOrders,
      design: customDesigns,
      customer: users.name,
      email: users.email,
    })
    .from(customPrintOrders)
    .leftJoin(customDesigns, eq(customPrintOrders.designId, customDesigns.id))
    .leftJoin(users, eq(customPrintOrders.userId, users.id))
    .orderBy(desc(customPrintOrders.createdAt))
    .limit(60);

  const stats = {
    submitted: rows.filter((r) => r.print.status === "submitted").length,
    approved: rows.filter((r) => r.print.status === "approved").length,
    printing: rows.filter((r) => r.print.status === "printing").length,
    ready: rows.filter((r) => r.print.status === "ready").length,
  };

  return (
    <div>
      <AdminShellHead
        legend="Artwork approval & print production"
        title="Custom printing"
        action={
          <div className="flex flex-wrap gap-3">
            {Object.entries(stats).map(([k, v]) => (
              <span key={k} className="legend legend-light">
                {k}: <span className="tnum text-chalk">{v}</span>
              </span>
            ))}
          </div>
        }
      />

      <div className="mb-4 grid gap-px bg-line sm:grid-cols-4">
        {[
          ["Printing charges", "₹150 text · ₹250 artwork"],
          ["Proof policy", "Approved before print"],
          ["Max run", "500 pieces"],
          ["Turnaround", "48 hours"],
        ].map(([k, v]) => (
          <div key={k} className="bg-panel px-4 py-3">
            <Legend>{k}</Legend>
            <p className="mt-1.5 text-sm text-chalk">{v}</p>
          </div>
        ))}
      </div>

      <div className="border border-line bg-panel">
        <PrintsManager
          prints={rows.map((r) => ({
            id: r.print.id,
            garment: r.print.garment,
            quantity: r.print.quantity,
            instructions: r.print.instructions ?? "",
            printCharge: r.print.printCharge,
            status: r.print.status,
            progress: r.print.progress,
            createdAt: r.print.createdAt.toISOString(),
            designId: r.print.designId,
            customer: r.customer,
            design: r.design
              ? {
                  title: r.design.title,
                  layers: r.design.layers,
                  baseColor: r.design.baseColor,
                  artworkUrl: r.design.artworkUrl,
                  side: r.design.side,
                }
              : null,
          }))}
        />
      </div>
    </div>
  );
}
