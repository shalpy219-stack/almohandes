"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { ProductCard } from "@/components/product-card";
import { categoryLabels } from "@/lib/products";
import type { Product } from "@/types/product";

const categoryOrder = ["AI", "Design", "Productivity", "Assets", "Software", "Security", "Career", "Engineering", "Membership"];

export function ProductCatalog({ products }: { products: Product[] }) {
  const [category, setCategory] = useState("All");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<"featured" | "low" | "high" | "newest">("featured");

  const subscriptionProducts = useMemo(() => products.filter((product) => product.category !== "Bundles"), [products]);
  const categories = useMemo(() => {
    const available = new Set(subscriptionProducts.map((product) => product.category));
    return ["All", ...categoryOrder.filter((item) => available.has(item))];
  }, [subscriptionProducts]);

  const visibleProducts = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();
    return subscriptionProducts
      .filter((product) => {
        const matchesCategory = category === "All" || product.category === category;
        const matchesSearch = !normalizedSearch || [product.name, product.description, product.type, categoryLabels[product.category] ?? product.category]
          .some((value) => value.toLowerCase().includes(normalizedSearch));
        return matchesCategory && matchesSearch;
      })
      .sort((a, b) => {
        if (sort === "low") return a.price - b.price;
        if (sort === "high") return b.price - a.price;
        if (sort === "featured") return (b.sales_count ?? 0) - (a.sales_count ?? 0) || Number(Boolean(b.is_featured)) - Number(Boolean(a.is_featured));
        return 0;
      });
  }, [subscriptionProducts, category, search, sort]);

  return (
    <div className="tabular-nums">
      <div className="catalog-toolbar sticky top-[4.75rem] z-30 -mx-2 mb-8 rounded-2xl border border-white/[.08] bg-[#030b17]/96 p-3 shadow-[0_14px_38px_rgba(0,0,0,.2)]">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex gap-2 overflow-x-auto pb-1 lg:pb-0">
            {categories.map((item) => (
              <button key={item} type="button" onClick={() => setCategory(item)} className={`shrink-0 rounded-lg border px-4 py-2.5 text-sm font-bold transition ${category === item ? "border-[#1c9cff] bg-[#1c9cff] text-[#02101d] shadow-[0_8px_24px_rgba(21,151,255,.2)]" : "border-white/8 bg-white/[.025] text-[#8fa3bc] hover:border-[#1597ff]/35 hover:text-white"}`}>
                {categoryLabels[item] ?? item}
              </button>
            ))}
          </div>
          <div className="flex w-full flex-col gap-2 sm:flex-row lg:w-auto">
            <label className="relative block w-full lg:w-72">
              <Search className="absolute right-3 top-1/2 size-4 -translate-y-1/2 text-[#70859e]" />
              <Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="ابحث باسم الخدمة أو الخطة..." className="field-surface h-11 pr-10" />
            </label>
            <select value={sort} onChange={(event) => setSort(event.target.value as typeof sort)} aria-label="ترتيب المنتجات" className="field-surface h-11 rounded-lg border px-3 text-sm">
              <option value="featured">الأكثر مبيعًا</option><option value="low">السعر: الأقل أولًا</option><option value="high">السعر: الأعلى أولًا</option><option value="newest">أحدث الإضافات</option>
            </select>
          </div>
        </div>
      </div>

      {visibleProducts.length ? (
        <div className="grid items-stretch gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {visibleProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      ) : (
        <div className="catalog-empty rounded-2xl border border-dashed border-white/12 py-16 text-center text-[#8398b1]">لا توجد خدمات مطابقة لبحثك.</div>
      )}
    </div>
  );
}
