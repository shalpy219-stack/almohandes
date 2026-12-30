import Link from "next/link";
import { Boxes, BriefcaseBusiness, Cpu, Layers3, Palette, ShieldCheck } from "lucide-react";
import { categoryLabels } from "@/lib/products";
import type { Product } from "@/types/product";

const icons = { AI: Cpu, Design: Palette, Productivity: BriefcaseBusiness, Assets: Layers3, Security: ShieldCheck };
const featured = ["AI", "Design", "Productivity", "Assets", "Security"];

export function CategoryShowcase({ products, preferred = [] }: { products: Product[]; preferred?: string[] }) {
  const ordered = [...new Set([...preferred, ...featured])];
  const items = ordered
    .map((key) => ({ key, count: products.filter((product) => product.category === key).length }))
    .filter((item) => item.count)
    .slice(0, 5);

  return (
    <section className="mx-auto max-w-7xl px-5 py-8 lg:px-8">
      <div className="mb-5 flex items-center justify-between">
        <div>
          <p className="text-xs font-extrabold text-[#075fa9] dark:text-[#68c4ff]">اكتشف بسرعة</p>
          <h2 className="mt-1 text-2xl font-black text-slate-900 dark:text-white">تصفح حسب احتياجك</h2>
        </div>
        <Link href="/categories" className="text-sm font-extrabold text-[#075fa9] hover:underline dark:text-[#7dd3fc]">
          كل الفئات ←
        </Link>
      </div>
      <div className="flex gap-3 overflow-x-auto pb-2">
        {items.map(({ key, count }) => {
          const Icon = icons[key as keyof typeof icons] ?? Boxes;
          return (
            <Link
              key={key}
              href={`/categories/${encodeURIComponent(key)}`}
              className="group min-w-48 flex-1 rounded-2xl border border-slate-200 bg-white p-5 transition hover:-translate-y-0.5 hover:border-[#075fa9]/50 dark:border-slate-800 dark:bg-[#0b1f31]"
            >
              <span className="grid size-11 place-items-center rounded-xl bg-sky-50 text-[#075fa9] dark:bg-sky-500/15 dark:text-[#68c4ff]">
                <Icon className="size-5" aria-hidden="true" />
              </span>
              <strong className="mt-4 block text-slate-900 dark:text-white">
                {categoryLabels[key] ?? key}
              </strong>
              <span className="mt-1 block text-sm text-slate-600 dark:text-slate-300">
                {count.toLocaleString("ar-EG")} اشتراك
              </span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
