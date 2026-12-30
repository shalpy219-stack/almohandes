import Link from "next/link";
import { ArrowLeft, Boxes } from "lucide-react";
import { Navbar } from "@/components/navbar";
import { ReadyBundles } from "@/components/ready-bundles";
import { SiteFooter } from "@/components/site-footer";
import { getProducts } from "@/lib/data";

export const dynamic = "force-dynamic";

export default async function BundlesPage() {
  const products = await getProducts();
  const phone = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "201029503746";

  return (
    <main className="min-h-screen overflow-x-clip">
      <Navbar products={products} />

      <section className="border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-[#061222]">
        <div className="site-container flex flex-wrap items-end justify-between gap-4 py-7 md:py-9">
          <div>
            <p className="text-xs font-extrabold text-[#075fa9] dark:text-[#68c4ff]">وفر أكثر مع المهندس</p>
            <h1 className="mt-1 text-3xl font-black text-slate-900 dark:text-white sm:text-4xl">
              الباقات الجاهزة
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600 dark:text-slate-300">
              مجموعات اشتراكات متناسقة بسعر أوفر من الشراء الفردي، جاهزة للطلب الفوري.
            </p>
          </div>
          <Link
            href="/bundle-builder"
            className="secondary-action w-fit"
          >
            <Boxes className="size-4" aria-hidden="true" />
            صمم باقتك بنفسك <ArrowLeft className="size-4" aria-hidden="true" />
          </Link>
        </div>
      </section>

      <ReadyBundles products={products} phone={phone} hideHeader />
      <SiteFooter />
    </main>
  );
}
