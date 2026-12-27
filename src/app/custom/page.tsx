import type { Metadata } from "next";
import { Legend } from "@/components/ui";
import { DesignStudio } from "@/components/studio/DesignStudio";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Custom Printing Studio",
  description:
    "Design your own VINZOLA CREATION piece — upload artwork, add text, position it on the garment and preview it in 3D.",
};

export default function CustomPage() {
  return (
    <div className="mx-auto max-w-[1600px] px-4 py-10 md:px-8 md:py-14">
      <header className="mb-8 border-b border-line pb-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <Legend className="text-violet-2">Custom printing studio — from 1 piece</Legend>
            <h1 className="display mt-3 text-[clamp(2.2rem,6.5vw,5rem)] text-chalk">
              Create your <span className="foil">design</span>
            </h1>
            <p className="mt-4 max-w-2xl text-sm leading-relaxed text-mute md:text-base">
              Pick the garment, set the colour, upload your artwork or type a message, then drag it
              exactly where you want it. Preview the result in 3D, save it to your account or send
              it straight to the printing queue.
            </p>
          </div>
          <div className="grid grid-cols-3 gap-px border border-line bg-line">
            {[
              ["Min qty", "1 PC"],
              ["Proof", "INCLUDED"],
              ["Turnaround", "48 HRS"],
            ].map(([k, v]) => (
              <div key={k} className="bg-panel px-4 py-3">
                <div className="legend">{k}</div>
                <div className="tnum mt-1 text-[13px] text-chalk">{v}</div>
              </div>
            ))}
          </div>
        </div>
      </header>

      <DesignStudio />
    </div>
  );
}
