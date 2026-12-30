"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { ProductCard } from "@/components/product-card";
import { categoryLabels } from "@/lib/products";
import type { Product } from "@/types/product";

const categoryOrder = [
  "AI",
  "Design",
  "Productivity",
  "Assets",
  "Software",
  "Security",
  "Career",
  "Engineering",
  "Membership",
];

export function ProductCatalog({ products }: { products: Product[] }) {
  const [category, setCategory] = useState("All");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<"featured" | "low" | "high" | "newest">("featured");

  const subscriptionProducts = useMemo(
    () => products.filter((product) => product.category !== "Bundles"),
    [products],
  );
  const categories = useMemo(() => {
    const available = new Set(subscriptionProducts.map((product) => product.category));
    return ["All", ...categoryOrder.filter((item) => available.has(item))];
  }, [subscriptionProducts]);

  const visibleProducts = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();
    return subscriptionProducts
      .filter((product) => {
        const matchesCategory = category === "All" || product.category === category;
        const matchesSearch =
          !normalizedSearch ||
          [product.name, product.description, product.type, product.duration_label, categoryLabels[product.category] ?? product.category].some(
            (value) => value.toLowerCase().includes(normalizedSearch),
          );
        return matchesCategory && matchesSearch;
      })
      .sort((a, b) => {
        if (sort === "low") return a.price - b.price;
        if (sort === "high") return b.price - a.price;
        if (sort === "featured")
          return (
            (b.sales_count ?? 0) - (a.sales_count ?? 0) ||
            Number(Boolean(b.is_featured)) - Number(Boolean(a.is_featured))
          );
        return 0;
      });
  }, [subscriptionProducts, category, search, sort]);

  return (
    <div className="tabular-nums">
      <div className="mb-7 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm dark:border-slate-800 dark:bg-[#0b1f31]">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex gap-1.5 overflow-x-auto pb-1 lg:flex-wrap lg:overflow-visible lg:pb-0">
            {categories.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setCategory(item)}
                aria-pressed={category === item}
                className={`min-h-10 shrink-0 cursor-pointer rounded-lg border px-3.5 text-sm font-bold transition ${
                  category === item
                    ? "keep-white border-[#075fa9] bg-[#075fa9] text-white"
                    : "border-slate-200 bg-slate-50 text-slate-700 hover:border-[#075fa9]/60 hover:text-[#075fa9] dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-200 dark:hover:border-sky-400"
                }`}
              >
                {categoryLabels[item] ?? item}
              </button>
            ))}
          </div>

          <div className="flex w-full flex-col gap-2 sm:flex-row lg:w-auto">
            <label className="relative block w-full lg:w-64">
              <Search
                className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-slate-500 dark:text-slate-400"
                aria-hidden="true"
              />
              <Input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="ابحث باسم الخدمة أو الخطة..."
                aria-label="ابحث في الاشتراكات"
                className="field-surface h-11 pr-10 text-sm"
              />
            </label>

            <select
              value={sort}
              onChange={(event) => setSort(event.target.value as typeof sort)}
              aria-label="ترتيب المنتجات"
              className="field-surface h-11 min-h-11 shrink-0 cursor-pointer rounded-lg border px-3 py-0 text-sm font-semibold"
            >
              <option value="featured">الأكثر طلبًا</option>
              <option value="low">السعر: الأقل أولًا</option>
              <option value="high">السعر: الأعلى أولًا</option>
              <option value="newest">أحدث الإضافات</option>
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
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white py-14 text-center text-sm font-semibold text-slate-600 dark:border-slate-700 dark:bg-[#0b1f31] dark:text-slate-300">
          لا توجد خدمات مطابقة لبحثك. جرّب كلمة بحث أخرى أو اختر «الكل».
        </div>
      )}
    </div>
  );
}
