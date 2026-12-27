/**
 * VC monogram — hand-authored vector mark for VINZOLA CREATION.
 * Interlocked V and C struck through a machined hexagonal plate.
 * Single colour via `currentColor`, legible down to 16px.
 */
export function VCMonogram({
  size = 40,
  className = "",
  plate = true,
  title = "VINZOLA CREATION",
}: {
  size?: number;
  className?: string;
  plate?: boolean;
  title?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      role="img"
      aria-label={title}
      className={className}
      fill="none"
    >
      <title>{title}</title>
      {plate && (
        <path
          d="M60 5.5 L111.5 32.75 L111.5 87.25 L60 114.5 L8.5 87.25 L8.5 32.75 Z"
          stroke="currentColor"
          strokeWidth="4"
          opacity="0.55"
          strokeLinejoin="miter"
        />
      )}
      {/* C — open ring, terminals cut at 46 degrees */}
      <path
        d="M86.84 38.42 A30 30 0 1 0 86.84 81.58"
        stroke="currentColor"
        strokeWidth="12"
        strokeLinecap="butt"
      />
      {/* V — straddles the ring on both shoulders */}
      <path
        d="M42 38 L66 84 L90 38"
        stroke="currentColor"
        strokeWidth="12"
        strokeLinecap="butt"
        strokeLinejoin="miter"
      />
    </svg>
  );
}

export function VinzolaWordmark({ className = "" }: { className?: string }) {
  return (
    <span className={`display leading-none ${className}`}>
      VINZOLA<span className="text-violet"> </span>CREATION
    </span>
  );
}

export function BrandLockup({ size = 34, compact = false }: { size?: number; compact?: boolean }) {
  return (
    <span className="flex items-center gap-3">
      <VCMonogram size={size} className="text-chalk" />
      {!compact && (
        <span className="flex flex-col leading-none">
          <span
            className="display text-chalk"
            style={{ fontSize: size * 0.44, letterSpacing: "-0.03em" }}
          >
            VINZOLA CREATION
          </span>
          <span className="legend mt-1" style={{ fontSize: Math.max(8, size * 0.24) }}>
            Wear Your Identity
          </span>
        </span>
      )}
    </span>
  );
}
