import type { Metadata } from "next";
import Image from "next/image";
import { Legend, LinkButton } from "@/components/ui";

export const metadata: Metadata = {
  title: "About Us",
  description:
    "VINZOLA CREATION is a custom streetwear house in Mumbai — heavyweight blanks, hand-pulled prints and clothing engineered like equipment.",
};

const TIMELINE = [
  ["2024", "One carousel", "A single manual screen printing carousel in a 400 sq ft room in Mumbai."],
  ["2025", "The oversized block", "We re-cut every pattern for a true boxy fit — dropped shoulder, held collar."],
  ["2026", "The studio opens", "VINZOLA CREATION launches with SS26 and the limited LOT 001 run."],
];

export default function AboutPage() {
  return (
    <div>
      <header className="relative overflow-hidden border-b border-line">
        <div className="absolute inset-0">
          <Image
            src="/images/look-01.jpg"
            alt="VINZOLA CREATION lookbook"
            fill
            priority
            sizes="100vw"
            className="object-cover opacity-45"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-ink via-ink/85 to-ink/40" />
        </div>
        <div className="grain pointer-events-none absolute inset-0" />
        <div className="relative mx-auto max-w-[1600px] px-4 py-24 md:px-8 md:py-32">
          <Legend className="text-violet-2">About us — the house</Legend>
          <h1 className="display mt-5 max-w-4xl text-[clamp(2.6rem,8vw,7rem)] text-chalk">
            Clothing built
            <br />
            <span className="foil">like equipment.</span>
          </h1>
          <p className="mt-7 max-w-xl text-base leading-relaxed text-mute md:text-lg">
            VINZOLA CREATION is a custom streetwear house. We specify fabric weight, neck rib,
            seam construction and ink system the way an engineer specifies a part — then print,
            wash and inspect everything in our own studio.
          </p>
        </div>
      </header>

      <section className="mx-auto grid max-w-[1600px] gap-10 px-4 py-16 md:px-8 md:py-24 lg:grid-cols-[1.1fr_1fr]">
        <div className="space-y-5 text-sm leading-relaxed text-mute md:text-base">
          <p className="text-chalk">
            We started because the market was full of thin blanks with loud prints that fell apart
            after four washes. We wanted the opposite: quiet garments, heavy cotton, precise
            printing, and a fit that looks deliberate rather than accidental.
          </p>
          <p>
            Every VINZOLA piece begins as a spec sheet. 240 GSM for the oversized tees, 480 GSM
            brushed fleece for the hoodies, a ribbed collar that holds its shape, side seams that
            keep the body straight. Water-based inks cured at 160°C so the print moves with the
            fabric instead of sitting on top of it.
          </p>
          <p>
            The custom studio is the heart of the business. Upload your artwork, position it to
            the millimetre, preview it in 3D, and a proof comes back before a single screen is
            burned. One piece or five hundred — the same press, the same standard.
          </p>
          <p className="text-chalk">
            We make clothing for people who wear their identity out loud.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <LinkButton href="/shop">Explore Collection</LinkButton>
            <LinkButton href="/custom" variant="outline">
              Create Your Design
            </LinkButton>
          </div>
        </div>

        <div className="relative min-h-[340px] overflow-hidden border border-line">
          <Image
            src="/images/atelier.jpg"
            alt="VINZOLA CREATION atelier detail"
            fill
            sizes="(max-width:1024px) 100vw, 45vw"
            className="object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent" />
          <span className="legend absolute bottom-4 left-4">Pattern · Cut · Sew — Mumbai</span>
        </div>
      </section>

      <section className="border-y border-line bg-[#0b0b0e]">
        <div className="mx-auto max-w-[1600px] px-4 py-16 md:px-8 md:py-20">
          <Legend className="text-violet-2">The timeline</Legend>
          <div className="mt-8 grid gap-px bg-line md:grid-cols-3">
            {TIMELINE.map(([year, title, body]) => (
              <div key={year} className="bg-[#0b0b0e] p-7">
                <span className="tnum display text-4xl text-chalk">{year}</span>
                <h3 className="display mt-4 text-lg text-violet-2">{title}</h3>
                <p className="mt-3 text-sm leading-relaxed text-mute">{body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-[1600px] px-4 py-16 md:px-8 md:py-24">
        <div className="grid gap-px bg-line md:grid-cols-3">
          {[
            ["18,400+", "Pieces printed"],
            ["640", "Custom runs delivered"],
            ["4.9 / 5", "Average rating"],
          ].map(([k, v]) => (
            <div key={v} className="bg-ink px-6 py-10 text-center">
              <p className="display text-[clamp(2rem,5vw,3.5rem)] text-chalk">{k}</p>
              <p className="legend mt-3">{v}</p>
            </div>
          ))}
        </div>
        <div className="mt-10 flex flex-wrap justify-center gap-3">
          <LinkButton href="/contact" size="lg" variant="outline">
            Talk to the studio
          </LinkButton>
          <LinkButton href="/admin" size="lg">
            Admin console
          </LinkButton>
        </div>
      </section>
    </div>
  );
}
