"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
import { motion, useScroll, useTransform } from "framer-motion";
import { ArrowDown, MoveHorizontal } from "lucide-react";
import { HeroScene } from "@/components/three/Scene";
import { LinkButton } from "@/components/ui";

const LINES = ["WEAR", "YOUR", "IDENTITY."];

const SPECS: [string, string][] = [
  ["Collection", "SS26 / LOT 001"],
  ["Fabric", "240 GSM COTTON"],
  ["Fit", "OVERSIZED BOX"],
  ["Studio", "MUMBAI · IN"],
];

export function Hero() {
  const ref = useRef<HTMLElement>(null);
  const spin = useRef({ current: 0 });
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const textY = useTransform(scrollYProgress, [0, 1], [0, 120]);
  const textOpacity = useTransform(scrollYProgress, [0, 0.75], [1, 0]);
  const sceneY = useTransform(scrollYProgress, [0, 1], [0, -90]);
  const badgeY = useTransform(scrollYProgress, [0, 1], [0, 60]);

  function onScroll() {
    const h = ref.current?.offsetHeight || 1;
    spin.current.current = Math.min(0.55, (window.scrollY / h) * 0.55);
  }

  useEffect(() => {
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <section
      ref={ref}
      onScroll={onScroll}
      className="relative min-h-[92vh] w-full overflow-hidden border-b border-line"
    >
      {/* studio sweep backdrop */}
      <div className="absolute inset-0">
        <Image
          src="/images/hero-sweep.jpg"
          alt=""
          fill
          priority
          sizes="100vw"
          className="object-cover opacity-70"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-ink via-ink/85 to-ink/30" />
        <div className="absolute inset-0 bg-gradient-to-t from-ink via-transparent to-ink/70" />
      </div>

      {/* 3D garments */}
      <motion.div
        style={{ y: sceneY }}
        className="absolute inset-0 z-[1] h-[112%] w-full cursor-grab active:cursor-grabbing"
      >
        <HeroScene spin={spin.current} />
      </motion.div>

      <div className="grain pointer-events-none absolute inset-0 z-[2]" />

      {/* copy */}
      <motion.div
        style={{ y: textY, opacity: textOpacity }}
        className="relative z-10 mx-auto flex min-h-[92vh] max-w-[1600px] flex-col justify-center px-4 pb-24 pt-16 md:px-8 pointer-events-none"
      >
        <div className="max-w-[62rem]">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="mb-6 flex flex-wrap items-center gap-4"
          >
            <span className="legend legend-light border border-line bg-black/40 px-3 py-1.5 backdrop-blur">
              VINZOLA CREATION
            </span>
            <span className="legend text-violet-2">Custom Streetwear House — Est. 2026</span>
          </motion.div>

          <h1 className="display text-[clamp(3.4rem,12vw,10rem)] text-chalk">
            {LINES.map((line, i) => (
              <span key={line} className="block overflow-hidden py-[0.02em]">
                <motion.span
                  className="block"
                  initial={{ y: "110%" }}
                  animate={{ y: "0%" }}
                  transition={{
                    duration: 0.95,
                    delay: 0.16 + i * 0.11,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                >
                  {i === 2 ? (
                    <span className="foil">{line}</span>
                  ) : (
                    line
                  )}
                </motion.span>
              </span>
            ))}
          </h1>

          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.6 }}
            className="mt-7 max-w-xl text-base leading-relaxed text-mute md:text-lg"
          >
            Redefining Streetwear Through Creativity, Comfort &amp; Custom Designs.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.72 }}
            className="pointer-events-auto mt-9 flex flex-wrap gap-3"
          >
            <LinkButton href="/shop" size="lg">
              Explore Collection
            </LinkButton>
            <LinkButton href="/custom" size="lg" variant="outline">
              Create Your Design
            </LinkButton>
          </motion.div>

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.8, delay: 1 }}
            className="mt-12 flex flex-wrap items-center gap-x-8 gap-y-3"
          >
            <span className="flex items-center gap-2 legend legend-light">
              <MoveHorizontal size={13} className="text-violet-2" /> Drag garment to rotate 360°
            </span>
            <span className="legend">Free shipping over ₹2,999</span>
            <span className="legend">Custom print from 1 piece</span>
          </motion.div>
        </div>
      </motion.div>

      {/* spec rail */}
      <motion.div
        style={{ y: badgeY }}
        initial={{ opacity: 0, x: 24 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.8, delay: 0.9 }}
        className="pointer-events-none absolute right-6 top-1/2 z-10 hidden -translate-y-1/2 border border-line bg-black/45 backdrop-blur-md xl:block"
      >
        <div className="border-b border-line px-5 py-3">
          <span className="legend text-violet-2">Specification</span>
        </div>
        <dl className="px-5 py-4">
          {SPECS.map(([k, v]) => (
            <div key={k} className="flex items-baseline justify-between gap-8 py-1.5">
              <dt className="legend">{k}</dt>
              <dd className="tnum text-[11px] font-medium tracking-[0.14em] text-chalk">{v}</dd>
            </div>
          ))}
        </dl>
        <div className="flex items-center gap-2 border-t border-line px-5 py-3">
          <span className="lamp" />
          <span className="legend legend-light">Live drop</span>
        </div>
      </motion.div>

      {/* scroll cue */}
      <div className="pointer-events-none absolute bottom-6 left-1/2 z-10 hidden -translate-x-1/2 flex-col items-center gap-2 md:flex">
        <span className="legend">Scroll</span>
        <ArrowDown size={14} className="text-violet-2 animate-bounce" />
      </div>
    </section>
  );
}
