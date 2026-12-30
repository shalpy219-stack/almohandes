import { Crown } from "lucide-react";
import { Navbar } from "@/components/navbar";
import { SiteFooter } from "@/components/site-footer";
import { getProducts, getViewer } from "@/lib/data";
import { BundleBuilderClient } from "./bundle-builder-client";

export const dynamic = "force-dynamic";

export default async function BundleBuilderPage() {
  const [products, viewer] = await Promise.all([getProducts(), getViewer()]);
  const bundleProducts = products.filter(
    (product) => !product.is_vip_membership && product.category !== "Bundles",
  );

  return (
    <main className="min-h-screen w-full max-w-full overflow-x-clip">
      <Navbar products={products} viewer={viewer} />

      <section className="border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-[#061222]">
        <div className="site-container flex flex-wrap items-center justify-between gap-3 py-5 sm:gap-4 sm:py-7 md:py-8">
          <div className="min-w-0">
            <p className="text-xs font-extrabold text-[#075fa9] dark:text-[#68c4ff]">
              أنت تختار، ونحن نوفر
            </p>
            <h1 className="mt-1 text-2xl font-black text-slate-900 dark:text-white sm:text-4xl">
              صمم باقتك بنفسك
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm leading-6 text-slate-600 dark:text-slate-300">
              اختر خدمتين أو أكثر وشاهد الخصم والسعر النهائي فورًا.
            </p>
          </div>
          {viewer.profile?.is_vip && (
            <div className="inline-flex items-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-extrabold text-amber-900 dark:border-amber-400/30 dark:bg-amber-400/15 dark:text-amber-200">
              <Crown className="size-4 shrink-0" aria-hidden="true" />
              خصم VIP إضافي 10٪ مفعّل لحسابك
            </div>
          )}
        </div>
      </section>

      <BundleBuilderClient
        products={bundleProducts}
        isVip={Boolean(viewer.profile?.is_vip)}
      />
      <SiteFooter />
    </main>
  );
}
