import Link from "next/link";
import { Legend, LinkButton } from "@/components/ui";
import { VCMonogram } from "@/components/brand/Logo";

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-[70vh] max-w-[1600px] flex-col items-center justify-center px-4 py-20 text-center">
      <VCMonogram size={64} className="text-line" />
      <Legend className="mt-6">Error 404 — signal lost</Legend>
      <h1 className="display mt-4 text-[clamp(2.5rem,9vw,7rem)] text-chalk">
        This piece
        <br />
        <span className="foil">does not exist.</span>
      </h1>
      <p className="mt-5 max-w-md text-sm text-mute">
        The page you asked for is not in the current lot. Try the catalogue or head back to the
        homepage.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <LinkButton href="/" size="lg">
          Back home
        </LinkButton>
        <LinkButton href="/shop" size="lg" variant="outline">
          Explore Collection
        </LinkButton>
      </div>
      <Link href="/custom" className="legend mt-8 legend-light hover:text-violet-2">
        Or design your own in the studio →
      </Link>
    </div>
  );
}
