import Link from "next/link";
import { ArrowLeft } from "lucide-react";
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

export const dynamic = "force-dynamic";

export default async function Home() {
  const products = await getProducts();
  const [marketing, directory, offers] = await Promise.all([getHomeMarketingData(products), getPublicServiceDirectory(products), getPublicHeroOffers()]);

  return (
    <main data-homepage className="min-h-screen overflow-x-clip">
      <Navbar products={products} />
      <HeroOpening products={products} offers={offers} />

      <TrustWall media={marketing.trustMedia} layout={marketing.settings.trust_wall_layout} />

      <ServiceDirectory directory={directory} products={products} />

      <FeaturedSubscriptions products={marketing.featuredProducts.slice(0, 4)} />

      <TrustMetrics {...marketing.metrics} />

      <section className="site-container section-space">
        <div className="surface-card grid overflow-hidden rounded-2xl lg:grid-cols-2">
          <img
            src="/vip-showcase.webp"
            alt="منصة المهندس للاشتراكات الرقمية"
            width="1200"
            height="630"
            loading="lazy"
            decoding="async"
            className="h-full min-h-72 w-full object-cover"
          />
          <div className="flex flex-col justify-center p-8 sm:p-12">
            <p className="text-sm font-bold text-[#1597ff]">نادي المهندس VIP</p>
            <h2 className="mt-3 text-3xl font-black text-white">خصم 10٪ على كل اشتراك.</h2>
            <p className="mt-4 max-w-[65ch] leading-7 text-[#91a4bd]">عضوية سنوية تمنحك سعرًا أفضل، أولوية في الدعم، وعروضًا خاصة طوال مدة العضوية.</p>
            <Link href="/products/al-mohandes-vip" className="secondary-action mt-7 w-fit">اكتشف العضوية <ArrowLeft className="size-4" /></Link>
          </div>
        </div>
      </section>

      <WhyChooseUs benefits={marketing.benefits} />

      <SiteFooter />
    </main>
  );
}
