import Link from "next/link";
import { Boxes, BriefcaseBusiness, Layers3, Palette, ShieldCheck, Sparkles } from "lucide-react";
import { categoryLabels } from "@/lib/products";
import type { Product } from "@/types/product";

const icons = { AI: Sparkles, Design: Palette, Productivity: BriefcaseBusiness, Assets: Layers3, Security: ShieldCheck };
const featured = ["AI", "Design", "Productivity", "Assets", "Security"];

export function CategoryShowcase({ products, preferred = [] }: { products: Product[]; preferred?: string[] }) {
  const ordered = [...new Set([...preferred, ...featured])];
  const items = ordered.map((key) => ({ key, count: products.filter((product) => product.category === key).length })).filter((item) => item.count).slice(0, 5);
  return (
    <section className="mx-auto max-w-7xl px-5 py-8 lg:px-8">
      <div className="mb-5 flex items-center justify-between"><div><p className="text-sm font-bold text-[#1597ff]">اكتشف بسرعة</p><h2 className="mt-1 text-2xl font-black text-white">تصفح حسب احتياجك</h2></div><Link href="/categories" className="text-sm font-bold text-[#ffbd49]">كل الفئات ←</Link></div>
      <div className="flex gap-3 overflow-x-auto pb-2">
        {items.map(({ key, count }) => {
          const Icon = icons[key as keyof typeof icons] ?? Boxes;
          return <Link key={key} href={`/categories/${encodeURIComponent(key)}`} className="group min-w-48 flex-1 rounded-2xl border border-white/8 bg-[#0b1f31]/80 p-5 transition hover:-translate-y-1 hover:border-[#1597ff]/40"><span className="grid size-11 place-items-center rounded-xl bg-[#1597ff]/10 text-[#1597ff]"><Icon className="size-5" /></span><strong className="mt-4 block text-white">{categoryLabels[key] ?? key}</strong><span className="mt-1 block text-sm text-[#71869f]">{count} اشتراك</span></Link>;
        })}
      </div>
    </section>
  );
}
