import { ShieldCheck, Sparkles } from "lucide-react";
import { Navbar } from "@/components/navbar";
import { SiteFooter } from "@/components/site-footer";
import { WhyChooseUs } from "@/components/why-choose-us";
import { TrustMetrics } from "@/components/trust-metrics";
import { getHomeMarketingData, getProducts } from "@/lib/data";

export const dynamic = "force-dynamic";

export default async function WhyUsPage() {
  const products = await getProducts();
  const marketing = await getHomeMarketingData(products);

  return (
    <main className="min-h-screen overflow-hidden">
      <Navbar products={products} />
      <section className="relative border-b border-white/7 bg-[radial-gradient(circle_at_75%_15%,rgba(21,151,255,.17),transparent_34rem),#04101e]">
        <div className="site-container py-16 text-center lg:py-20">
          <p className="inline-flex items-center gap-2 text-sm font-bold text-[#ffad1f]"><Sparkles className="size-4" /> تجربة تستحق الثقة</p>
          <h1 className="mt-3 text-4xl font-black text-white sm:text-5xl">لماذا تختار المهندس؟</h1>
          <p className="mx-auto mt-4 max-w-2xl text-lg leading-8 text-[#93a7bf]">خدمة واضحة، تفعيل سريع، وضمان ودعم مستمران قبل الاشتراك وبعده.</p>
          <span className="mx-auto mt-6 inline-flex items-center gap-2 rounded-xl border border-[#1597ff]/20 bg-[#1597ff]/8 px-4 py-2 text-sm text-[#b9dfff]"><ShieldCheck className="size-4" /> اشتراكات رقمية بثقة ووضوح</span>
        </div>
      </section>
      <WhyChooseUs benefits={marketing.benefits} />
      <TrustMetrics {...marketing.metrics} />
      <SiteFooter />
    </main>
  );
}
