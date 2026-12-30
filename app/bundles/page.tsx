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
    <main className="min-h-screen w-full max-w-full overflow-x-clip">
      <Navbar products={products} />

      <section className="border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-[#061222]">
        <div className="site-container flex flex-col gap-2.5 py-4 sm:flex-row sm:items-end sm:justify-between sm:gap-4 sm:py-7 md:py-9">
          <div className="min-w-0">
            <p className="text-xs font-extrabold text-[#075fa9] dark:text-[#68c4ff]">وفر أكثر مع المهندس</p>
            <h1 className="mt-1 text-2xl font-black text-slate-900 dark:text-white sm:text-4xl">
              الباقات الجاهزة
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm leading-6 text-slate-600 dark:text-slate-300">
              مجموعات اشتراكات متناسقة بسعر أوفر من الشراء الفردي، جاهزة للطلب الفوري.
            </p>
          </div>
          <Link
            href="/bundle-builder"
            className="secondary-action w-full sm:w-fit"
          >
            <Boxes className="size-4 shrink-0" aria-hidden="true" />
            صمم باقتك بنفسك <ArrowLeft className="size-4 shrink-0" aria-hidden="true" />
          </Link>
        </div>
      </section>

      <ReadyBundles products={products} phone={phone} hideHeader />
      <SiteFooter />
    </main>
  );
}
