import { Boxes, Sparkles } from "lucide-react";
import { Navbar } from "@/components/navbar";
import { ReadyBundles } from "@/components/ready-bundles";
import { SiteFooter } from "@/components/site-footer";
import { getProducts } from "@/lib/data";

export const dynamic = "force-dynamic";

export default async function BundlesPage() {
  const products = await getProducts();
  const phone = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "";

  return (
    <main className="min-h-screen overflow-hidden">
      <Navbar products={products} />
      <section className="relative border-b border-white/7 bg-[radial-gradient(circle_at_20%_20%,rgba(255,173,31,.14),transparent_34rem),#04101e]">
        <div className="site-container py-16 lg:py-20">
          <p className="flex items-center gap-2 text-sm font-bold text-[#ffad1f]"><Sparkles className="size-4" /> وفر أكثر مع المهندس</p>
          <h1 className="mt-3 text-4xl font-black text-white sm:text-5xl">الباقات الجاهزة</h1>
          <p className="mt-4 max-w-2xl text-lg leading-8 text-[#93a7bf]">مجموعة اشتراكات متناسقة في باقة واحدة بسعر أوفر وأسهل في الطلب.</p>
          <span className="mt-6 inline-flex items-center gap-2 rounded-xl border border-[#1597ff]/20 bg-[#1597ff]/8 px-4 py-2 text-sm text-[#b9dfff]"><Boxes className="size-4" /> اختر الباقة المناسبة واطلبها مباشرة</span>
        </div>
      </section>
      <ReadyBundles products={products} phone={phone} />
      <SiteFooter />
    </main>
  );
}
