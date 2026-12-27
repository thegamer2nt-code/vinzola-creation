import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { reviews } from "@/db/schema";
import { getHomeCollections } from "@/lib/catalog";
import { Hero } from "@/components/home/Hero";
import {
  CollectionBand,
  CustomStudioBand,
  LimitedBand,
  MarqueeBand,
  NewsletterBand,
  OversizedBand,
  ReviewsBand,
  StoryBand,
  type HomeData,
} from "@/components/home/Sections";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const data: HomeData = await getHomeCollections();
  const reviewRows = await db
    .select()
    .from(reviews)
    .where(eq(reviews.isApproved, true))
    .orderBy(desc(reviews.rating), desc(reviews.createdAt))
    .limit(4);

  return (
    <>
      <Hero />
      <MarqueeBand />

      <CollectionBand
        index="01"
        legend="Just landed — SS26"
        title={
          <>
            New <span className="text-dim">Arrivals</span>
          </>
        }
        products={data.newArrivals}
        action={
          <a
            href="/shop?sort=newest"
            className="legend legend-light transition-colors hover:text-violet-2"
          >
            View all →
          </a>
        }
      />

      <CollectionBand
        index="02"
        legend="Most ordered this season"
        title={
          <>
            Best <span className="text-dim">Sellers</span>
          </>
        }
        products={data.bestSellers}
        action={
          <a
            href="/shop?sort=bestselling"
            className="legend legend-light transition-colors hover:text-violet-2"
          >
            View all →
          </a>
        }
      />

      <div className="border-t border-line">
        <OversizedBand products={data.oversized} />
      </div>

      <CollectionBand
        index="04"
        legend="480 GSM · Brushed fleece"
        title={
          <>
            Hoodie <span className="text-dim">Collection</span>
          </>
        }
        products={data.hoodies}
        action={
          <a
            href="/shop?category=hoodies"
            className="legend legend-light transition-colors hover:text-violet-2"
          >
            View all →
          </a>
        }
      />

      <CollectionBand
        index="05"
        legend="420 GSM · Loopback cotton"
        title={
          <>
            Sweatshirt <span className="text-dim">Collection</span>
          </>
        }
        products={data.sweatshirts}
        action={
          <a
            href="/shop?category=sweatshirts"
            className="legend legend-light transition-colors hover:text-violet-2"
          >
            View all →
          </a>
        }
      />

      <CustomStudioBand />
      <LimitedBand products={data.limited} />
      <ReviewsBand
        reviews={reviewRows.map((r) => ({
          id: r.id,
          author: r.author,
          rating: r.rating,
          title: r.title || "Verified purchase",
          body: r.body,
        }))}
      />
      <StoryBand />
      <NewsletterBand />
    </>
  );
}
