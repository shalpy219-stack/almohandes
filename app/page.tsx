import Link from "next/link";
import { ArrowLeft, Crown } from "lucide-react";
import { Navbar } from "@/components/navbar";
import { SiteFooter } from "@/components/site-footer";
import { FeaturedSubscriptions } from "@/components/featured-subscriptions";
import { TrustMetrics } from "@/components/trust-metrics";
import { TrustWall } from "@/components/trust-wall";
import { WhyChooseUs } from "@/components/why-choose-us";
import { getHomeMarketingData, getProducts } from "@/lib/data";
import { ServiceDirectory } from "@/components/service-directory";
import { getPublicServiceDirectory } from "@/lib/service-directory-data";
import { HeroOpening } from "@/components/hero-opening";
import { getPublicHeroOffers } from "@/lib/hero-offers";
import { getServiceKey } from "@/lib/service-brand";
import type { PlanSummary } from "@/components/product-card";
import type { Product } from "@/types/product";

export const dynamic = "force-dynamic";

function buildDistinctFeatured(candidates: Product[], allProducts: Product[]) {
  const nonBundleProducts = allProducts.filter(
    (item) => item.category !== "Bundles" && !item.is_vip_membership,
  );
  const grouped = new Map<string, Product[]>();
  for (const product of nonBundleProducts) {
    const key = getServiceKey(product.name, product.category);
    const list = grouped.get(key) ?? [];
    list.push(product);
    grouped.set(key, list);
  }

  const orderedPool = [...candidates, ...nonBundleProducts];
  const seenKeys = new Set<string>();
  const picked: Product[] = [];
  const planSummaries: Record<string, PlanSummary> = {};

  for (const item of orderedPool) {
    if (item.category === "Bundles" || item.is_vip_membership) continue;
    const key = getServiceKey(item.name, item.category);
    if (seenKeys.has(key)) continue;
    seenKeys.add(key);

    const siblings = grouped.get(key) ?? [item];
    const cheapest = [...siblings].sort((a, b) => a.price - b.price)[0] ?? item;
    picked.push(cheapest);
    if (siblings.length > 1) {
      planSummaries[cheapest.id] = {
        minPrice: cheapest.price,
        planCount: siblings.length,
        labels: [...new Set(siblings.map((s) => s.type))].slice(0, 2),
      };
    }
    if (picked.length === 4) break;
  }

  return { picked, planSummaries };
}

export default async function Home() {
  const products = await getProducts();
  const [marketing, directory, offers] = await Promise.all([
    getHomeMarketingData(products),
    getPublicServiceDirectory(products),
    getPublicHeroOffers(),
  ]);

  const { picked, planSummaries } = buildDistinctFeatured(marketing.featuredProducts, products);

  return (
    <main data-homepage className="min-h-screen overflow-x-clip">
      <Navbar products={products} />
      <HeroOpening products={products} offers={offers} />

      <TrustWall media={marketing.trustMedia} layout={marketing.settings.trust_wall_layout} />

      <ServiceDirectory directory={directory} products={products} hideVip />

      <FeaturedSubscriptions products={picked} planSummaries={planSummaries} />

      <TrustMetrics {...marketing.metrics} />

      {/* Single strong VIP Membership promo banner */}
      <section className="site-container py-10 md:py-14">
        <div className="grid overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-[#0b1f31] lg:grid-cols-2">
          <img
            src="/vip-showcase.webp"
            alt="عضوية نادي المهندس VIP"
            width="1200"
            height="630"
            loading="lazy"
            decoding="async"
            className="h-full min-h-64 w-full object-cover"
          />
          <div className="flex flex-col justify-center p-7 sm:p-10">
            <p className="inline-flex w-fit items-center gap-1.5 rounded-full border border-amber-300 bg-amber-50 px-3 py-1 text-xs font-extrabold text-amber-900 dark:border-amber-400/30 dark:bg-amber-400/15 dark:text-amber-200">
              <Crown className="size-3.5" aria-hidden="true" /> نادي المهندس VIP
            </p>
            <h2 className="mt-4 text-2xl font-black text-slate-900 dark:text-white sm:text-3xl">
              خصم 10٪ على كل اشتراك طوال العام
            </h2>
            <p className="mt-3 max-w-[60ch] text-sm leading-7 text-slate-700 dark:text-slate-300 sm:text-base">
              عضوية سنوية تمنحك خصمًا دائمًا على جميع الاشتراكات، أولوية في الدعم الفني والتفعيل، وعروضًا حصرية للأعضاء.
            </p>
            <Link
              href="/products/al-mohandes-vip"
              className="keep-white mt-6 inline-flex min-h-11 w-fit items-center gap-2 rounded-xl bg-[#075fa9] px-5 text-sm font-extrabold text-white transition hover:bg-[#0c79d8]"
            >
              اكتشف العضوية <ArrowLeft className="size-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      <WhyChooseUs benefits={marketing.benefits} />

      <SiteFooter />
    </main>
  );
}
