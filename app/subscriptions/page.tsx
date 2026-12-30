import Link from "next/link";
import { ArrowLeft, Boxes } from "lucide-react";
import { Navbar } from "@/components/navbar";
import { ProductCatalog } from "@/components/product-catalog";
import { SiteFooter } from "@/components/site-footer";
import { getProducts } from "@/lib/data";

export const dynamic = "force-dynamic";

export default async function SubscriptionsPage() {
  const products = await getProducts();

  return (
    <main className="min-h-screen w-full max-w-full overflow-x-clip">
      <Navbar products={products} />

      <section className="border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-[#061222]">
        <div className="mx-auto flex w-full max-w-5xl flex-col gap-3 px-4 pb-3 pt-4 sm:px-6 sm:flex-row sm:items-end sm:justify-between sm:py-7 lg:px-8">
          <div className="min-w-0">
            <h1 className="text-2xl font-black text-slate-900 dark:text-white sm:text-4xl">
              كل الاشتراكات
            </h1>
            <p className="mt-1 truncate text-xs font-medium text-slate-600 dark:text-slate-300 sm:text-sm">
              قارن الخطط والأسعار والمدد واضغط على أي اشتراك لعرض التفاصيل.
            </p>
          </div>
          <Link
            href="/bundle-builder"
            className="inline-flex min-h-11 w-full shrink-0 items-center justify-center gap-2 rounded-xl border border-sky-200 bg-sky-50 px-4 text-xs font-extrabold text-[#075fa9] transition hover:border-[#075fa9] hover:bg-sky-100 dark:border-sky-500/30 dark:bg-sky-500/15 dark:text-[#7dd3fc] sm:w-fit sm:text-sm"
          >
            <Boxes className="size-4 shrink-0" aria-hidden="true" />
            صمم باقتك ووفر حتى 15٪
          </Link>
        </div>
      </section>

      <section className="w-full px-4 py-4 sm:px-6 sm:py-8 lg:px-8">
        <ProductCatalog products={products} />
      </section>

      <section className="site-container border-t border-slate-200 py-8 text-center dark:border-slate-800 sm:py-10">
        <h2 className="text-lg font-black text-slate-900 dark:text-white sm:text-2xl">
          تبحث عن أكثر من اشتراك؟
        </h2>
        <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300">
          شاهد الباقات الجاهزة أو صمم باقتك بنفسك واحصل على خصم تلقائي.
        </p>
        <div className="mt-5 flex flex-col justify-center gap-2.5 sm:flex-row sm:flex-wrap sm:gap-3">
          <Link href="/bundles" className="secondary-action w-full sm:w-auto">
            عرض الباقات <Boxes className="size-4" aria-hidden="true" />
          </Link>
          <Link
            href="/bundle-builder"
            className="keep-white inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#075fa9] px-5 text-sm font-extrabold text-white transition hover:bg-[#0c79d8] sm:w-auto"
          >
            صمم باقتك <ArrowLeft className="size-4" aria-hidden="true" />
          </Link>
        </div>
      </section>

      <SiteFooter />
    </main>
  );
}
