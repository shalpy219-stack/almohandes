"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { SubscriptionRow } from "@/components/subscription-row";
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
          [
            product.name,
            product.description,
            product.type,
            product.duration_label,
            categoryLabels[product.category] ?? product.category,
          ].some((value) => value.toLowerCase().includes(normalizedSearch));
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
    <div className="mx-auto w-full max-w-5xl tabular-nums">
      {/* Top Controls: zero overflow search + single-row horizontally scrollable category pills */}
      <div className="mb-3 space-y-2.5 sm:mb-4 sm:space-y-3">
        <label className="relative block w-full min-w-0">
          <Search
            className="pointer-events-none absolute right-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-500 dark:text-slate-400"
            aria-hidden="true"
          />
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="ابحث باسم الخدمة أو الخطة أو الفئة..."
            aria-label="ابحث في الاشتراكات"
            className="field-surface h-11 min-h-11 w-full rounded-xl pr-10 text-sm"
          />
        </label>

        {/* Single-row category filter pills cleanly contained inside overflow-hidden wrapper */}
        <div className="w-full overflow-hidden">
          <div
            role="toolbar"
            aria-label="تصفية حسب الفئة"
            className="no-scrollbar flex flex-nowrap gap-2 overflow-x-auto py-0.5 lg:flex-wrap lg:overflow-visible"
          >
            {categories.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setCategory(item)}
                aria-pressed={category === item}
                className={`min-h-11 shrink-0 cursor-pointer whitespace-nowrap rounded-xl border px-3.5 text-sm font-bold transition ${
                  category === item
                    ? "keep-white border-[#075fa9] bg-[#075fa9] text-white"
                    : "border-slate-200 bg-white text-slate-700 hover:border-[#075fa9]/60 hover:text-[#075fa9] dark:border-slate-700 dark:bg-[#0b1f31] dark:text-slate-200 dark:hover:border-sky-400"
                }`}
              >
                {categoryLabels[item] ?? item}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Results count + compact sort select on one line */}
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <p className="text-xs font-bold text-slate-600 dark:text-slate-400">
          {visibleProducts.length.toLocaleString("ar-EG")} اشتراك متاح
        </p>

        <select
          value={sort}
          onChange={(event) => setSort(event.target.value as typeof sort)}
          aria-label="ترتيب المنتجات"
          className="field-surface h-11 min-h-11 shrink-0 cursor-pointer rounded-xl border px-3 py-0 text-xs font-bold sm:w-48 sm:text-sm"
        >
          <option value="featured">الأكثر طلبًا</option>
          <option value="low">السعر: الأقل أولًا</option>
          <option value="high">السعر: الأعلى أولًا</option>
          <option value="newest">أحدث الإضافات</option>
        </select>
      </div>

      {/* Amazon-style stacked subscription list rows */}
      {visibleProducts.length ? (
        <div className="flex flex-col divide-y divide-slate-200 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:divide-slate-800 dark:border-slate-800 dark:bg-[#0b1f31]">
          {visibleProducts.map((product, index) => (
            <SubscriptionRow
              key={product.id}
              product={product}
              bestSeller={sort === "featured" && index === 0 && !search.trim() && category === "All"}
              showDescriptionOnDesktop
            />
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-4 py-14 text-center text-sm font-semibold text-slate-600 dark:border-slate-700 dark:bg-[#0b1f31] dark:text-slate-300">
          لا توجد خدمات مطابقة لبحثك. جرّب كلمة بحث أخرى أو اختر «الكل».
        </div>
      )}
    </div>
  );
}
