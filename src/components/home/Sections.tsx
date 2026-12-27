import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Quote, Star } from "lucide-react";
import { ProductRow, ProductCard } from "@/components/ProductCard";
import { Legend, LinkButton, SectionHead, Tag } from "@/components/ui";
import { formatINR } from "@/lib/utils";
import type { ProductMeta } from "@/lib/catalog";

export type HomeData = {
  newArrivals: ProductMeta[];
  bestSellers: ProductMeta[];
  oversized: ProductMeta[];
  hoodies: ProductMeta[];
  sweatshirts: ProductMeta[];
  limited: ProductMeta[];
};

function Marquee() {
  const items = [
    "WEAR YOUR IDENTITY",
    "VINZOLA CREATION",
    "CUSTOM PRINT STUDIO",
    "SS26 LOT 001",
    "OVERSIZED · HOODIES · SWEATS",
  ];
  return (
    <div className="overflow-hidden border-y border-line bg-[#0b0b0e] py-4">
      <div className="flex w-max animate-[marquee_34s_linear_infinite] gap-10 whitespace-nowrap">
        {[0, 1].map((dup) => (
          <div key={dup} className="flex gap-10">
            {items.map((t) => (
              <span key={t + dup} className="flex items-center gap-10">
                <span className="display text-2xl text-chalk/85 md:text-3xl">{t}</span>
                <span className="h-1.5 w-1.5 rotate-45 bg-violet" />
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

function FeatureTile({ p, index }: { p: ProductMeta; index: number }) {
  return (
    <article className="group relative flex h-full flex-col overflow-hidden border border-line bg-panel">
      <Link href={`/product/${p.slug}`} className="relative block aspect-[16/11] overflow-hidden">
        <Image
          src={p.image}
          alt={p.name}
          fill
          sizes="(max-width: 1024px) 100vw, 58vw"
          className="object-cover transition-transform duration-[900ms] ease-out group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent" />
        <span className="legend tnum absolute left-4 top-4">{String(index).padStart(2, "0")}</span>
        <div className="absolute inset-x-4 bottom-4">
          <Tag tone="violet" className="mb-3">
            {p.categoryName ?? "Featured"}
          </Tag>
          <h3 className="display text-[clamp(1.8rem,3.4vw,3rem)] text-chalk">{p.name}</h3>
        </div>
      </Link>

      <div className="grid grid-cols-3 divide-x divide-line border-t border-line">
        {[
          ["Price", formatINR(p.price)],
          ["Fabric", (p.fabric ?? "").split(",")[1]?.trim() ?? "COTTON"],
          ["Stock", p.totalStock > 0 ? `${p.totalStock} UNITS` : "SOLD OUT"],
        ].map(([k, v]) => (
          <div key={k} className="px-4 py-3">
            <div className="legend">{k}</div>
            <div className="tnum mt-1 text-[13px] font-medium text-chalk">{v}</div>
          </div>
        ))}
      </div>
      <div className="flex items-center justify-between gap-3 border-t border-line px-4 py-3">
        <p className="text-xs text-mute">{p.subtitle}</p>
        <Link
          href={`/product/${p.slug}`}
          className="flex items-center gap-1 text-[11px] uppercase tracking-[0.18em] text-chalk hover:text-violet-2"
        >
          View <ArrowUpRight size={13} />
        </Link>
      </div>
    </article>
  );
}

export function CollectionBand({
  index,
  legend,
  title,
  products,
  action,
  children,
}: {
  index: string;
  legend: string;
  title: React.ReactNode;
  products: ProductMeta[];
  action?: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <section className="mx-auto max-w-[1600px] px-4 py-14 md:px-8 md:py-20">
      <SectionHead index={index} legend={legend} title={title} action={action} />
      {children}
      <ProductRow products={products} />
    </section>
  );
}

export function OversizedBand({ products }: { products: ProductMeta[] }) {
  const [hero, ...rest] = products;
  return (
    <section className="mx-auto max-w-[1600px] px-4 py-14 md:px-8 md:py-20">
      <SectionHead
        index="03"
        legend="Boxy · Dropped shoulder · 240 GSM"
        title={
          <>
            Oversized <span className="text-dim">Collection</span>
          </>
        }
        action={
          <LinkButton href="/shop?category=oversized-tees" variant="outline" size="sm">
            View all
          </LinkButton>
        }
      />
      {hero && (
        <div className="grid gap-4 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <FeatureTile p={hero} index={1} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:col-span-5 lg:grid-cols-1">
            {rest.slice(0, 2).map((p, i) => (
              <ProductCard key={p.id} p={p} index={i + 1} />
            ))}
          </div>
        </div>
      )}
    </section>
  );
}

export function CustomStudioBand() {
  return (
    <section className="relative overflow-hidden border-y border-line">
      <div className="absolute inset-0">
        <Image
          src="/images/print-studio.jpg"
          alt="VINZOLA CREATION screen printing studio"
          fill
          sizes="100vw"
          className="object-cover opacity-55"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-ink via-ink/90 to-ink/40" />
      </div>
      <div className="grain pointer-events-none absolute inset-0" />
      <div className="relative mx-auto grid max-w-[1600px] gap-10 px-4 py-20 md:px-8 md:py-28 lg:grid-cols-[1.1fr_1fr]">
        <div>
          <Legend className="text-violet-2">06 — Custom Printing Studio</Legend>
          <h2 className="display mt-5 text-[clamp(2.2rem,6vw,5rem)] text-chalk">
            Print anything.
            <br />
            <span className="foil">From one piece.</span>
          </h2>
          <p className="mt-6 max-w-lg text-base leading-relaxed text-mute">
            Upload your artwork, set it on the garment in real time, choose the ink and approve the
            proof. We pull it by hand on a manual carousel — from a single custom tee to a
            500-piece bulk run.
          </p>
          <div className="mt-8 grid max-w-lg grid-cols-2 gap-px border border-line bg-line sm:grid-cols-4">
            {[
              ["Min qty", "1 PC"],
              ["Turnaround", "48 HRS"],
              ["Inks", "WATER-BASED"],
              ["Bulk", "500+"],
            ].map(([k, v]) => (
              <div key={k} className="bg-panel px-3 py-4">
                <div className="legend">{k}</div>
                <div className="tnum mt-1.5 text-[13px] font-medium text-chalk">{v}</div>
              </div>
            ))}
          </div>
          <div className="mt-8 flex flex-wrap gap-3">
            <LinkButton href="/custom" size="lg">
              Open Design Studio
            </LinkButton>
            <LinkButton href="/contact" size="lg" variant="outline">
              Bulk Order Enquiry
            </LinkButton>
          </div>
        </div>

        <div className="flex items-end justify-end">
          <div className="w-full max-w-sm border border-line bg-black/60 p-5 backdrop-blur-md">
            <div className="flex items-center justify-between border-b border-line pb-3">
              <Legend>Studio rate card</Legend>
              <span className="lamp" />
            </div>
            <ul className="mt-3 divide-y divide-line-soft">
              {[
                ["DTG print — front", "₹249 / pc"],
                ["Screen print — 1 colour", "₹149 / pc"],
                ["Screen print — 4 colour", "₹349 / pc"],
                ["Embroidery — cap badge", "₹199 / pc"],
                ["Setup / screen charge", "₹0 — waived"],
              ].map(([k, v]) => (
                <li key={k} className="flex items-center justify-between py-2.5">
                  <span className="text-sm text-mute">{k}</span>
                  <span className="tnum text-sm text-chalk">{v}</span>
                </li>
              ))}
            </ul>
            <p className="legend mt-4">All prices exclusive of GST · artwork proof included</p>
          </div>
        </div>
      </div>
    </section>
  );
}

export function LimitedBand({ products }: { products: ProductMeta[] }) {
  const p = products[0];
  return (
    <section className="relative overflow-hidden border-b border-line bg-[#0b0b0e]">
      <div className="mx-auto grid max-w-[1600px] gap-0 px-0 lg:grid-cols-2">
        <div className="relative min-h-[380px] lg:min-h-[560px]">
          <Image
            src="/images/look-01.jpg"
            alt="VINZOLA CREATION limited edition lookbook"
            fill
            sizes="(max-width: 1024px) 100vw, 50vw"
            className="object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0b0b0e] via-transparent to-transparent lg:bg-gradient-to-r" />
        </div>
        <div className="flex flex-col justify-center px-4 py-16 md:px-12">
          <Legend className="text-violet-2">07 — Limited Edition</Legend>
          <h2 className="display mt-5 text-[clamp(2.2rem,5.4vw,4.5rem)] text-chalk">
            LOT 001
            <br />
            <span className="foil">150 pieces only</span>
          </h2>
          <p className="mt-5 max-w-md text-sm leading-relaxed text-mute md:text-base">
            550 GSM loopback, boxed fit, numbered woven label inside the hem. Every piece is
            inspected, logged and sealed before it leaves the studio. Once the lot closes, it does
            not return.
          </p>

          {p && (
            <div className="mt-8 max-w-md border border-line bg-panel">
              <div className="flex items-center justify-between border-b border-line px-4 py-3">
                <Legend>Current lot</Legend>
                <span className="tnum text-[11px] tracking-[0.16em] text-alert">
                  {Math.max(0, 150 - p.soldCount)} REMAINING
                </span>
              </div>
              <div className="flex items-center justify-between gap-4 px-4 py-4">
                <div>
                  <p className="display text-lg text-chalk">{p.name}</p>
                  <p className="tnum mt-1 text-sm text-mute">
                    {formatINR(p.price)}
                    {p.compareAtPrice && (
                      <span className="ml-2 text-dim line-through">
                        {formatINR(p.compareAtPrice)}
                      </span>
                    )}
                  </p>
                </div>
                <LinkButton href={`/product/${p.slug}`} size="sm">
                  Claim
                </LinkButton>
              </div>
              <div className="h-1.5 w-full bg-raise">
                <div
                  className="h-full bg-violet"
                  style={{ width: `${Math.min(100, (p.soldCount / 150) * 100)}%` }}
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

export function ReviewsBand({ reviews }: { reviews: { id: string; author: string; rating: number; title: string; body: string }[] }) {
  return (
    <section className="mx-auto max-w-[1600px] px-4 py-14 md:px-8 md:py-20">
      <SectionHead
        index="08"
        legend="Verified buyers · 4.9 average"
        title={
          <>
            Customer <span className="text-dim">Reviews</span>
          </>
        }
      />
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {reviews.map((r, i) => (
          <figure key={r.id} className="plate flex h-full flex-col p-5">
            <div className="flex items-center justify-between">
              <span className="legend tnum">{String(i + 1).padStart(2, "0")}</span>
              <Quote size={16} className="text-violet" />
            </div>
            <div className="mt-4 flex gap-0.5">
              {Array.from({ length: 5 }).map((_, s) => (
                <Star
                  key={s}
                  size={12}
                  className={s < r.rating ? "fill-violet-2 text-violet-2" : "text-line"}
                />
              ))}
            </div>
            <figcaption className="display mt-3 text-base leading-snug text-chalk">
              {r.title}
            </figcaption>
            <p className="mt-3 flex-1 text-sm leading-relaxed text-mute">{r.body}</p>
            <div className="mt-5 flex items-center gap-3 border-t border-line pt-4">
              <span className="flex h-7 w-7 items-center justify-center border border-line text-[11px] font-medium text-chalk">
                {r.author.slice(0, 1)}
              </span>
              <span className="legend legend-light">{r.author}</span>
            </div>
          </figure>
        ))}
      </div>
    </section>
  );
}

export function StoryBand() {
  return (
    <section className="border-y border-line bg-[#0b0b0e]">
      <div className="mx-auto grid max-w-[1600px] gap-10 px-4 py-16 md:px-8 md:py-24 lg:grid-cols-[1fr_1.1fr]">
        <div className="relative min-h-[320px] overflow-hidden border border-line lg:min-h-[520px]">
          <Image
            src="/images/atelier.jpg"
            alt="VINZOLA CREATION atelier"
            fill
            sizes="(max-width: 1024px) 100vw, 45vw"
            className="object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent" />
          <span className="legend absolute bottom-4 left-4">Cut · Sew · Print — Mumbai</span>
        </div>
        <div className="flex flex-col justify-center">
          <Legend className="text-violet-2">09 — Brand Story</Legend>
          <h2 className="display mt-5 text-[clamp(2rem,5vw,4rem)] text-chalk">
            Clothing built
            <br />
            like equipment.
          </h2>
          <div className="mt-6 space-y-4 text-sm leading-relaxed text-mute md:text-base">
            <p>
              VINZOLA CREATION started with a single manual carousel, a stack of 240 GSM blanks and
              a stubborn belief that streetwear should feel engineered rather than printed and
              forgotten.
            </p>
            <p>
              Every garment is specified like hardware — fabric weight, neck rib, seam
              construction, ink system — then printed, washed and inspected in our own studio. No
              mystery blanks, no middlemen, no compromise on the fit.
            </p>
            <p className="text-chalk">
              We make clothing for people who wear their identity out loud.
            </p>
          </div>
          <div className="mt-8 grid grid-cols-2 gap-px border border-line bg-line sm:grid-cols-4">
            {[
              ["Pieces printed", "18,400+"],
              ["Avg. rating", "4.9 / 5"],
              ["Cities served", "120+"],
              ["Custom runs", "640"],
            ].map(([k, v]) => (
              <div key={k} className="bg-[#0b0b0e] px-3 py-4">
                <div className="legend">{k}</div>
                <div className="tnum mt-1.5 text-lg font-medium text-chalk">{v}</div>
              </div>
            ))}
          </div>
          <div className="mt-8">
            <LinkButton href="/about" variant="outline">
              Read the full story
            </LinkButton>
          </div>
        </div>
      </div>
    </section>
  );
}

export function NewsletterBand() {
  return (
    <section className="mx-auto max-w-[1600px] px-4 py-16 md:px-8 md:py-24">
      <div className="plate relative overflow-hidden p-8 md:p-14">
        <div className="grain pointer-events-none absolute inset-0" />
        <div className="relative grid gap-8 lg:grid-cols-[1.2fr_1fr] lg:items-end">
          <div>
            <Legend className="text-violet-2">10 — Newsletter</Legend>
            <h2 className="display mt-4 text-[clamp(1.9rem,4.6vw,3.6rem)] text-chalk">
              Get the drop before
              <br />
              <span className="foil">anyone else.</span>
            </h2>
            <p className="mt-4 max-w-md text-sm text-mute">
              One email per release. Early access to LOT runs, restocks and studio openings.
            </p>
          </div>
          <form
            action="/api/newsletter"
            method="post"
            className="flex w-full gap-3"
          >
            <input
              type="email"
              name="email"
              required
              placeholder="your@email.com"
              aria-label="Email address"
              className="field flex-1"
            />
            <button
              type="submit"
              className="shrink-0 border border-chalk bg-chalk px-6 text-[11px] font-medium uppercase tracking-[0.18em] text-ink transition-colors hover:bg-white"
            >
              Join
            </button>
          </form>
        </div>
      </div>
    </section>
  );
}

export function MarqueeBand() {
  return <Marquee />;
}
