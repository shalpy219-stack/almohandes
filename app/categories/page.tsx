import Link from "next/link";
import { Boxes, BriefcaseBusiness, Cpu, Crown, Layers3, Monitor, Palette, Ruler, ShieldCheck } from "lucide-react";
import { Navbar } from "@/components/navbar";
import { SiteFooter } from "@/components/site-footer";
import { getProducts } from "@/lib/data";
import { categoryLabels } from "@/lib/products";
import { ServiceDirectory } from "@/components/service-directory";
import { getPublicServiceDirectory } from "@/lib/service-directory-data";

export const dynamic = "force-dynamic";
const order = ["AI", "Design", "Productivity", "Assets", "Software", "Security", "Career", "Engineering", "Membership", "Bundles"];
const icons = {
  AI: Cpu,
  Design: Palette,
  Productivity: BriefcaseBusiness,
  Assets: Layers3,
  Software: Monitor,
  Security: ShieldCheck,
  Career: BriefcaseBusiness,
  Engineering: Ruler,
  Membership: Crown,
  Bundles: Boxes,
};

export default async function CategoriesPage() {
  const products = await getProducts();
  const directory = await getPublicServiceDirectory(products);

  return (
    <main className="min-h-screen">
      <Navbar products={products} />
      <section className="site-container py-8 md:py-12">
        <p className="text-xs font-extrabold text-[#075fa9] dark:text-[#68c4ff]">دليل الخدمات</p>
        <h1 className="mt-1 text-3xl font-black text-slate-900 dark:text-white sm:text-4xl">
          كل الفئات
        </h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
          اختر المجال الذي تحتاجه وشاهد الاشتراكات المتاحة داخله.
        </p>

        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {order
            .map((key) => ({ key, count: products.filter((product) => product.category === key).length }))
            .filter((item) => item.count)
            .map(({ key, count }) => {
              const Icon = icons[key as keyof typeof icons] ?? Boxes;
              return (
                <Link
                  key={key}
                  href={`/categories/${encodeURIComponent(key)}`}
                  className="group rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:border-[#075fa9]/50 dark:border-slate-800 dark:bg-[#0b1f31]"
                >
                  <span className="grid size-12 place-items-center rounded-xl bg-sky-50 text-[#075fa9] dark:bg-sky-500/15 dark:text-[#68c4ff]">
                    <Icon className="size-6" aria-hidden="true" />
                  </span>
                  <h2 className="mt-4 text-lg font-extrabold text-slate-900 dark:text-white">
                    {categoryLabels[key] ?? key}
                  </h2>
                  <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                    {count.toLocaleString("ar-EG")} اشتراك متاح
                  </p>
                  <span className="mt-4 block text-sm font-extrabold text-[#075fa9] dark:text-[#7dd3fc]">
                    عرض الخدمات ←
                  </span>
                </Link>
              );
            })}
        </div>
      </section>
      <ServiceDirectory directory={directory} products={products} hideVip />
      <SiteFooter />
    </main>
  );
}
