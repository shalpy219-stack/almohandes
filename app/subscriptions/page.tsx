import Link from "next/link";
import { ArrowLeft, Boxes, Search, SlidersHorizontal } from "lucide-react";
import { Navbar } from "@/components/navbar";
import { ProductCatalog } from "@/components/product-catalog";
import { SiteFooter } from "@/components/site-footer";
import { getProducts } from "@/lib/data";
import { ServiceDirectory } from "@/components/service-directory";
import { getPublicServiceDirectory } from "@/lib/service-directory-data";

export const dynamic = "force-dynamic";

export default async function SubscriptionsPage() {
  const products = await getProducts();
  const directory = await getPublicServiceDirectory(products);
  return <main className="min-h-screen overflow-hidden">
    <Navbar products={products} />
    <section className="relative border-b border-white/7 bg-[radial-gradient(circle_at_20%_20%,rgba(21,151,255,.16),transparent_34rem),#04101e]">
      <div className="site-container py-16 lg:py-20">
        <div className="max-w-3xl"><p className="flex items-center gap-2 text-sm font-bold text-[#ffad1f]"><Boxes className="size-4" /> متجر المهندس الرقمي</p><h1 className="mt-3 text-4xl font-black text-white sm:text-5xl">كل الاشتراكات</h1><p className="mt-4 text-lg leading-8 text-[#93a7bf]">ابحث وقارن بين الخطط والأسعار والمدد، واختر الاشتراك المناسب لك بسهولة.</p><div className="mt-6 flex flex-wrap gap-3 text-sm text-[#8da2bb]"><span className="flex items-center gap-2"><Search className="size-4 text-[#1597ff]" /> بحث فوري</span><span className="flex items-center gap-2"><SlidersHorizontal className="size-4 text-[#1597ff]" /> فلترة وترتيب ذكي</span></div></div>
      </div>
    </section>
    <ServiceDirectory directory={directory} products={products} />
    <section className="site-container py-16">
      <div className="mb-8"><p className="section-kicker">اختر حسب احتياجك</p><h2 className="section-title">الاشتراكات المتاحة</h2></div>
      <ProductCatalog products={products} />
    </section>
    <section className="site-container py-14 text-center"><h2 className="text-2xl font-black text-white">تبحث عن أكثر من اشتراك؟</h2><p className="mt-2 text-[#899db6]">شاهد الباقات الجاهزة أو صمّم باقتك بنفسك واحصل على خصم تلقائي.</p><div className="mt-5 flex flex-wrap justify-center gap-3"><Link href="/bundles" className="secondary-action">عرض الباقات <Boxes className="size-4" /></Link><Link href="/bundle-builder" className="primary-action">صمّم باقتك <ArrowLeft className="size-4" /></Link></div></section>
    <SiteFooter />
  </main>;
}
