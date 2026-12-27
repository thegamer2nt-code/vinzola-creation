"use client";

import dynamic from "next/dynamic";
import { useRef, useState } from "react";
import { ImagePlus, Plus, Save, ShoppingBag, Trash2, Type, RotateCw, Upload } from "lucide-react";
import { useStore } from "@/components/providers";
import { Legend, Tag } from "@/components/ui";
import { FONTS, GARMENTS, GARMENT_COLORS, TEXT_COLORS, cn, formatINR, slugify } from "@/lib/utils";

const ProductViewer = dynamic(
  () => import("@/components/three/Scene").then((m) => m.ProductViewer),
  { ssr: false, loading: () => <div className="legend p-8 text-center">Loading 3D garment…</div> }
);

type Layer = {
  id: string;
  type: "text" | "image";
  value: string;
  font: string;
  color: string;
  size: number;
  x: number;
  y: number;
  rot: number;
  url?: string;
};

const PRINT_PRICE_TEXT = 150;
const PRINT_PRICE_ART = 250;

function uid() {
  return Math.random().toString(36).slice(2, 9);
}

export function DesignStudio() {
  const { add, toast } = useStore();
  const [garment, setGarment] = useState<string>("oversized-tee");
  const [color, setColor] = useState(GARMENT_COLORS[0]);
  const [side, setSide] = useState<"front" | "back">("front");
  const [mode, setMode] = useState<"flat" | "3d">("flat");
  const [layers, setLayers] = useState<Layer[]>([
    {
      id: uid(),
      type: "text",
      value: "WEAR YOUR IDENTITY",
      font: "Archivo Black",
      color: "#F4F4F5",
      size: 34,
      x: 50,
      y: 38,
      rot: 0,
    },
  ]);
  const [active, setActive] = useState<string | null>(null);
  const [title, setTitle] = useState("My VINZOLA Design");
  const [artwork, setArtwork] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState<string | null>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const garmentMeta = GARMENTS.find((g) => g.id === garment)!;
  const textLayers = layers.filter((l) => l.type === "text" && l.value.trim());
  const artLayers = layers.filter((l) => l.type === "image");
  const printCharge =
    textLayers.length * PRINT_PRICE_TEXT + artLayers.length * PRINT_PRICE_ART;
  const total = garmentMeta.price + printCharge;
  const activeLayer = layers.find((l) => l.id === active) ?? null;

  function patch(id: string, next: Partial<Layer>) {
    setLayers((ls) => ls.map((l) => (l.id === id ? { ...l, ...next } : l)));
  }

  function addText() {
    const l: Layer = {
      id: uid(),
      type: "text",
      value: "YOUR TEXT",
      font: "Archivo Black",
      color: "#F4F4F5",
      size: 30,
      x: 50,
      y: 55,
      rot: 0,
    };
    setLayers((ls) => [...ls, l]);
    setActive(l.id);
  }

  async function upload(file: File) {
    if (file.size > 5 * 1024 * 1024) return toast("Artwork must be under 5 MB", "err");
    setBusy(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) return toast(data.error ?? "Upload failed", "err");
      const l: Layer = {
        id: uid(),
        type: "image",
        value: data.name ?? "artwork",
        font: "",
        color: "#ffffff",
        size: 40,
        x: 50,
        y: 45,
        rot: 0,
        url: data.url,
      };
      setLayers((ls) => [...ls, l]);
      setActive(l.id);
      setArtwork(data.url);
      toast("Artwork uploaded");
    } catch {
      toast("Upload failed", "err");
    } finally {
      setBusy(false);
    }
  }

  function onPointerDown(e: React.PointerEvent, id: string) {
    if (mode !== "flat") return;
    e.preventDefault();
    setActive(id);
    setDragging(id);
    const stage = stageRef.current;
    if (!stage) return;
    const rect = stage.getBoundingClientRect();

    const move = (ev: PointerEvent) => {
      const x = ((ev.clientX - rect.left) / rect.width) * 100;
      const y = ((ev.clientY - rect.top) / rect.height) * 100;
      patch(id, {
        x: Math.max(6, Math.min(94, Math.round(x))),
        y: Math.max(6, Math.min(94, Math.round(y))),
      });
    };
    const up = () => {
      setDragging(null);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  }

  async function save(submit = false) {
    setBusy(true);
    try {
      const res = await fetch("/api/designs", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          title,
          garment,
          side,
          baseColor: color.hex,
          layers,
          artworkUrl: artwork,
          price: printCharge,
          submit,
          quantity: 1,
          instructions: submit ? "Customer submitted from the design studio." : "",
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "save failed");
      toast(submit ? "Sent to the printing studio" : "Design saved");
      return data.design as { id: string };
    } catch (e) {
      toast((e as Error).message || "Could not save", "err");
      return null;
    } finally {
      setBusy(false);
    }
  }

  async function addToCart() {
    const design = await save(false);
    if (!design) return;
    await add({
      designId: design.id,
      name: `${garmentMeta.label} — Custom`,
      size: "M",
      color: color.name,
      unitPrice: total,
      image: artwork || "/images/prod-tee.jpg",
      side,
      quantity: 1,
    });
  }

  const silhouette = garment === "hoodie" || garment === "sweatshirt" ? HOODIE_PATH : TEE_PATH;

  return (
    <div className="grid gap-5 xl:grid-cols-[300px_1fr_320px]">
      {/* ---------------- controls ---------------- */}
      <div className="space-y-4">
        <div className="plate p-4">
          <Legend className="block border-b border-line pb-2">01 — Garment</Legend>
          <div className="mt-3 space-y-2">
            {GARMENTS.map((g) => (
              <button
                key={g.id}
                onClick={() => setGarment(g.id)}
                className={cn(
                  "flex w-full items-center justify-between border px-3 py-2.5 text-left text-[12px] transition-colors",
                  garment === g.id
                    ? "border-chalk bg-raise text-chalk"
                    : "border-line text-mute hover:border-mute hover:text-chalk"
                )}
              >
                <span>{g.label}</span>
                <span className="tnum legend">{formatINR(g.price)}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="plate p-4">
          <Legend className="block border-b border-line pb-2">02 — Garment colour</Legend>
          <div className="mt-3 grid grid-cols-3 gap-2">
            {GARMENT_COLORS.map((c) => (
              <button
                key={c.name}
                onClick={() => setColor(c)}
                title={c.name}
                className={cn(
                  "flex flex-col items-center gap-1.5 border p-2 transition-colors",
                  color.name === c.name ? "border-chalk" : "border-line hover:border-mute"
                )}
              >
                <span
                  className="h-7 w-full border border-black/40"
                  style={{ background: c.hex }}
                />
                <span className="legend text-[8px] leading-tight">{c.name}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="plate p-4">
          <Legend className="block border-b border-line pb-2">03 — Print side</Legend>
          <div className="mt-3 grid grid-cols-2 gap-2">
            {(["front", "back"] as const).map((s) => (
              <button
                key={s}
                onClick={() => setSide(s)}
                className={cn(
                  "border py-2.5 text-[11px] uppercase tracking-[0.16em] transition-colors",
                  side === s ? "border-chalk bg-chalk text-ink" : "border-line text-mute hover:text-chalk"
                )}
              >
                {s}
              </button>
            ))}
          </div>
        </div>

        <div className="plate p-4">
          <Legend className="block border-b border-line pb-2">04 — Artwork</Legend>
          <input
            ref={fileRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/svg+xml,image/gif"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void upload(f);
            }}
          />
          <button
            onClick={() => fileRef.current?.click()}
            className="mt-3 flex w-full flex-col items-center gap-2 border border-dashed border-line py-6 text-mute transition-colors hover:border-violet hover:text-violet-2"
          >
            <Upload size={18} />
            <span className="legend">Drop or upload artwork</span>
            <span className="legend text-[8px]">PNG · JPG · SVG · max 5 MB</span>
          </button>
          <button
            onClick={addText}
            className="mt-2 flex w-full items-center justify-center gap-2 border border-line py-2.5 text-[11px] uppercase tracking-[0.16em] text-chalk transition-colors hover:border-chalk"
          >
            <Type size={13} /> Add text layer
          </button>
        </div>
      </div>

      {/* ---------------- stage ---------------- */}
      <div className="min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-3 border border-line bg-panel px-4 py-3">
          <div className="flex gap-2">
            {(["flat", "3d"] as const).map((m) => (
              <button
                key={m}
                onClick={() => setMode(m)}
                className={cn(
                  "border px-4 py-2 text-[10px] uppercase tracking-[0.16em] transition-colors",
                  mode === m ? "border-chalk bg-chalk text-ink" : "border-line text-mute hover:text-chalk"
                )}
              >
                {m === "flat" ? "Print area" : "3D preview"}
              </button>
            ))}
          </div>
          <span className="legend">
            Drag layers on the print area · {side} view
          </span>
        </div>

        <div
          ref={stageRef}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            const f = e.dataTransfer.files?.[0];
            if (f) void upload(f);
          }}
          className="relative mt-3 aspect-[4/5] w-full select-none overflow-hidden border border-line bg-[radial-gradient(circle_at_50%_35%,#17171b_0%,#0a0a0c_70%)] sm:aspect-[4/4.4]"
        >
          {mode === "flat" ? (
            <>
              <svg
                viewBox="0 0 400 460"
                className="absolute inset-0 h-full w-full p-6"
                aria-hidden="true"
              >
                <path
                  d={silhouette}
                  fill={color.hex}
                  stroke="#3a3a44"
                  strokeWidth="2"
                  strokeLinejoin="round"
                />
                <rect
                  x={garment === "hoodie" ? 118 : 122}
                  y={garment === "hoodie" ? 150 : 140}
                  width={garment === "hoodie" ? 164 : 156}
                  height={garment === "hoodie" ? 210 : 220}
                  fill="none"
                  stroke="#7C5CFF"
                  strokeWidth="1"
                  strokeDasharray="5 6"
                  opacity="0.7"
                />
              </svg>

              <div className="absolute inset-0">
                {layers.map((l) => (
                  <div
                    key={l.id}
                    onPointerDown={(e) => onPointerDown(e, l.id)}
                    onClick={() => setActive(l.id)}
                    className={cn(
                      "absolute -translate-x-1/2 -translate-y-1/2 cursor-move whitespace-nowrap px-1",
                      active === l.id && "outline outline-1 outline-dashed outline-violet",
                      dragging === l.id && "opacity-80"
                    )}
                    style={{
                      left: `${l.x}%`,
                      top: `${l.y}%`,
                      transform: `translate(-50%,-50%) rotate(${l.rot}deg)`,
                    }}
                  >
                    {l.type === "text" ? (
                      <span
                        style={{
                          fontFamily: fontStack(l.font),
                          color: l.color,
                          fontSize: `${l.size * 0.42}px`,
                          letterSpacing: "-0.02em",
                          textTransform: "uppercase",
                          lineHeight: 1,
                          display: "block",
                        }}
                      >
                        {l.value}
                      </span>
                    ) : (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={l.url}
                        alt=""
                        draggable={false}
                        style={{ height: `${l.size * 1.6}px`, display: "block" }}
                      />
                    )}
                  </div>
                ))}
              </div>

              <span className="legend absolute bottom-3 left-3 bg-black/60 px-2 py-1">
                Dashed area = printable zone
              </span>
            </>
          ) : (
            <ProductViewer
              key={`${garment}-${color.hex}-${side}`}
              kind={garment === "hoodie" || garment === "sweatshirt" ? "hoodie" : "tee"}
              color={color.hex}
              print={textLayers.length ? textLayers.map((t) => t.value.toUpperCase().slice(0, 14)) : undefined}
            />
          )}
        </div>

        {/* layer list */}
        <div className="mt-3 border border-line">
          <div className="flex items-center justify-between border-b border-line px-4 py-2.5">
            <Legend>Layers — {layers.length}</Legend>
            <button
              onClick={addText}
              className="flex items-center gap-1.5 legend legend-light hover:text-violet-2"
            >
              <Plus size={12} /> Add
            </button>
          </div>

          {layers.length === 0 ? (
            <p className="px-4 py-5 text-sm text-mute">
              No layers yet — upload artwork or add some text.
            </p>
          ) : (
            <ul className="divide-y divide-line-soft">
              {layers.map((l) => (
                <li
                  key={l.id}
                  onClick={() => setActive(l.id)}
                  className={cn(
                    "flex cursor-pointer items-center gap-3 px-4 py-3",
                    active === l.id && "bg-raise"
                  )}
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center border border-line text-mute">
                    {l.type === "text" ? <Type size={13} /> : <ImagePlus size={13} />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm text-chalk">
                      {l.type === "text" ? l.value || "Empty text" : l.value}
                    </p>
                    <p className="legend mt-0.5">
                      {l.type === "text" ? l.font : "Artwork"} · x{l.x} y{l.y}
                    </p>
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setLayers((ls) => ls.filter((x) => x.id !== l.id));
                      if (active === l.id) setActive(null);
                    }}
                    aria-label="Delete layer"
                    className="text-dim hover:text-alert"
                  >
                    <Trash2 size={14} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* layer editor */}
        {activeLayer && (
          <div className="mt-3 plate p-4">
            <Legend className="block border-b border-line pb-2">
              Edit layer — {activeLayer.type === "text" ? "text" : "artwork"}
            </Legend>
            <div className="mt-3 space-y-4">
              {activeLayer.type === "text" && (
                <>
                  <label className="block">
                    <span className="legend mb-1.5 block">Text</span>
                    <input
                      value={activeLayer.value}
                      maxLength={40}
                      onChange={(e) => patch(activeLayer.id, { value: e.target.value })}
                      className="field"
                    />
                  </label>
                  <label className="block">
                    <span className="legend mb-1.5 block">Typeface</span>
                    <select
                      value={activeLayer.font}
                      onChange={(e) => patch(activeLayer.id, { font: e.target.value })}
                      className="field"
                    >
                      {FONTS.map((f) => (
                        <option key={f.id} value={f.label}>
                          {f.label}
                        </option>
                      ))}
                    </select>
                  </label>
                  <div>
                    <span className="legend mb-2 block">Ink colour</span>
                    <div className="flex flex-wrap gap-2">
                      {TEXT_COLORS.map((c) => (
                        <button
                          key={c}
                          onClick={() => patch(activeLayer.id, { color: c })}
                          aria-label={`Ink ${c}`}
                          className={cn(
                            "h-7 w-7 border-2",
                            activeLayer.color === c ? "border-chalk" : "border-line"
                          )}
                          style={{ background: c }}
                        />
                      ))}
                    </div>
                  </div>
                </>
              )}

              <div className="grid grid-cols-2 gap-4">
                <label className="block">
                  <span className="legend mb-1.5 block">Size</span>
                  <input
                    type="range"
                    min={12}
                    max={70}
                    value={activeLayer.size}
                    onChange={(e) => patch(activeLayer.id, { size: Number(e.target.value) })}
                    className="w-full"
                  />
                </label>
                <label className="block">
                  <span className="legend mb-1.5 block">Rotation</span>
                  <input
                    type="range"
                    min={-45}
                    max={45}
                    value={activeLayer.rot}
                    onChange={(e) => patch(activeLayer.id, { rot: Number(e.target.value) })}
                    className="w-full"
                  />
                </label>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <label className="block">
                  <span className="legend mb-1.5 block">X position</span>
                  <input
                    type="number"
                    min={6}
                    max={94}
                    value={activeLayer.x}
                    onChange={(e) => patch(activeLayer.id, { x: Number(e.target.value) })}
                    className="field tnum"
                  />
                </label>
                <label className="block">
                  <span className="legend mb-1.5 block">Y position</span>
                  <input
                    type="number"
                    min={6}
                    max={94}
                    value={activeLayer.y}
                    onChange={(e) => patch(activeLayer.id, { y: Number(e.target.value) })}
                    className="field tnum"
                  />
                </label>
              </div>

              <div className="flex gap-2">
                <button
                  onClick={() => patch(activeLayer.id, { rot: 0, x: 50 })}
                  className="flex items-center gap-1.5 border border-line px-3 py-2 text-[10px] uppercase tracking-[0.14em] text-mute hover:text-chalk"
                >
                  <RotateCw size={12} /> Reset
                </button>
                <button
                  onClick={() => {
                    setLayers((ls) => ls.filter((x) => x.id !== activeLayer.id));
                    setActive(null);
                  }}
                  className="flex items-center gap-1.5 border border-line px-3 py-2 text-[10px] uppercase tracking-[0.14em] text-mute hover:border-alert hover:text-alert"
                >
                  <Trash2 size={12} /> Delete
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ---------------- summary ---------------- */}
      <div className="xl:sticky xl:top-24 xl:self-start">
        <div className="plate p-5">
          <Legend className="block border-b border-line pb-3">Design summary</Legend>

          <label className="mt-4 block">
            <span className="legend mb-1.5 block">Design name</span>
            <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={60} className="field" />
          </label>

          <dl className="mt-4 space-y-2.5 text-sm">
            <div className="flex justify-between">
              <dt className="text-mute">{garmentMeta.label}</dt>
              <dd className="tnum text-chalk">{formatINR(garmentMeta.price)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-mute">
                Print — {textLayers.length} text, {artLayers.length} artwork
              </dt>
              <dd className="tnum text-chalk">{formatINR(printCharge)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-mute">Colour</dt>
              <span className="flex items-center gap-2 text-chalk">
                <span
                  className="h-3 w-3 border border-line"
                  style={{ background: color.hex }}
                />
                {color.name}
              </span>
            </div>
            <div className="flex justify-between border-t border-line pt-3">
              <dt className="legend">Total</dt>
              <dd className="tnum display text-2xl text-chalk">{formatINR(total)}</dd>
            </div>
          </dl>

          <div className="mt-4 flex flex-wrap gap-2">
            <Tag tone="violet">Proof included</Tag>
            <Tag>Ships in 48 hrs</Tag>
          </div>

          <button
            onClick={addToCart}
            disabled={busy || layers.length === 0}
            className="mt-5 flex w-full items-center justify-center gap-2 border border-chalk bg-chalk py-3.5 text-[12px] font-medium uppercase tracking-[0.18em] text-ink transition-all hover:bg-white disabled:opacity-40"
          >
            <ShoppingBag size={15} /> Add custom piece to cart
          </button>
          <button
            onClick={() => save(false)}
            disabled={busy}
            className="mt-2.5 flex w-full items-center justify-center gap-2 border border-line py-3 text-[11px] uppercase tracking-[0.16em] text-chalk transition-colors hover:border-chalk disabled:opacity-40"
          >
            <Save size={14} /> Save design
          </button>
          <button
            onClick={() => save(true)}
            disabled={busy}
            className="mt-2.5 flex w-full items-center justify-center gap-2 border border-violet bg-violet/15 py-3 text-[11px] uppercase tracking-[0.16em] text-violet-2 transition-colors hover:bg-violet/25 disabled:opacity-40"
          >
            Submit to printing studio
          </button>

          <p className="legend mt-4 leading-relaxed">
            Saved artwork is stored against your account and attached to the order when it ships.
            A proof is sent for approval before any ink is pulled.
          </p>
        </div>
      </div>
    </div>
  );
}

function fontStack(font: string) {
  return FONTS.find((f) => f.label === font)?.stack ?? "'Archivo Black', sans-serif";
}

const TEE_PATH =
  "M148 44 L104 62 L44 96 L84 168 L124 152 L124 424 L276 424 L276 152 L316 168 L356 96 L296 62 L252 44 C238 74 162 74 148 44 Z";

const HOODIE_PATH =
  "M150 54 C150 20 250 20 250 54 L300 74 L364 128 L322 208 L286 186 L286 430 L114 430 L114 186 L78 208 L36 128 L100 74 Z";
