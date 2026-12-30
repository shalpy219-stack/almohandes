import Link from "next/link";
import { ArrowLeft, Boxes } from "lucide-react";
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

  return (
    <main className="min-h-screen overflow-x-clip">
      <Navbar products={products} />

      <section className="border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-[#061222]">
        <div className="site-container flex flex-wrap items-end justify-between gap-4 py-7 md:py-9">
          <div>
            <p className="text-xs font-extrabold text-[#075fa9] dark:text-[#68c4ff]">متجر المهندس الرقمي</p>
            <h1 className="mt-1 text-3xl font-black text-slate-900 dark:text-white sm:text-4xl">
              كل الاشتراكات
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600 dark:text-slate-300">
              قارن الخطط والأسعار والمدد، واختر اشتراكك مباشرة أو صفّ حسب القسم.
            </p>
          </div>
          <Link
            href="/bundle-builder"
            className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-slate-300 bg-slate-50 px-4 text-sm font-extrabold text-slate-800 transition hover:border-[#075fa9] hover:text-[#075fa9] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          >
            <Boxes className="size-4 text-[#075fa9] dark:text-[#68c4ff]" aria-hidden="true" />
            صمم باقتك ووفر حتى 15٪
          </Link>
        </div>
      </section>

      <ServiceDirectory directory={directory} products={products} hideHeading hideVip />

      <section className="site-container py-8 md:py-12">
        <ProductCatalog products={products} />
      </section>

      <section className="site-container border-t border-slate-200 py-10 text-center dark:border-slate-800">
        <h2 className="text-xl font-black text-slate-900 dark:text-white sm:text-2xl">
          تبحث عن أكثر من اشتراك؟
        </h2>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
          شاهد الباقات الجاهزة أو صمم باقتك بنفسك واحصل على خصم تلقائي.
        </p>
        <div className="mt-5 flex flex-wrap justify-center gap-3">
          <Link href="/bundles" className="secondary-action">
            عرض الباقات <Boxes className="size-4" aria-hidden="true" />
          </Link>
          <Link
            href="/bundle-builder"
            className="keep-white inline-flex min-h-12 items-center gap-2 rounded-xl bg-[#075fa9] px-5 text-sm font-extrabold text-white transition hover:bg-[#0c79d8]"
          >
            صمم باقتك <ArrowLeft className="size-4" aria-hidden="true" />
          </Link>
        </div>
      </section>

      <SiteFooter />
    </main>
  );
}
