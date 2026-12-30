import { Boxes, Sparkles } from "lucide-react";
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
    <main className="min-h-screen">
      <Navbar products={products} viewer={viewer} />
      <section className="site-container pb-10 pt-14 lg:pt-20">
        <div className="mx-auto max-w-3xl text-center">
          <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-[#1597ff]/10 text-[#1597ff]">
            <Boxes className="size-7" />
          </span>
          <p className="mt-5 text-sm font-bold text-[#1597ff]">أنت تختار، ونحن نوفر</p>
          <h1 className="mt-2 text-4xl font-black text-white sm:text-5xl">صمّم باقتك بنفسك</h1>
          <p className="mx-auto mt-5 max-w-2xl leading-8 text-[#95a9c1]">
            اختر خدمتين أو أكثر، وشاهد الخصم والسعر النهائي فورًا. كلما زاد اختيارك، زاد توفيرك.
          </p>
          {viewer.profile?.is_vip && (
            <div className="mx-auto mt-5 inline-flex items-center gap-2 rounded-lg border border-amber-300/25 bg-amber-300/10 px-4 py-2 text-sm text-amber-200">
              <Sparkles className="size-4" /> خصم VIP إضافي 10٪ مفعّل لحسابك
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
