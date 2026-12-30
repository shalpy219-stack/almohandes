"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import { ProductMark } from "@/components/product-mark";
import { categoryLabels } from "@/lib/products";
import type { Product } from "@/types/product";
import { logSearchQuery } from "@/app/search/actions";
import { useCurrency } from "@/components/currency-context";

function normalize(value: string) {
  return value.trim().toLocaleLowerCase("ar");
}

export function InstantSearch({ products, fullWidth = false }: { products: Product[]; fullWidth?: boolean }) {
  const { formatPrice } = useCurrency();
  const [query, setQuery] = useState("");
  const [focused, setFocused] = useState(false);

  const results = useMemo(() => {
    const needle = normalize(query);
    if (needle.length < 2) return [];
    return products
      .filter((product) => product.category !== "Bundles")
      .filter((product) =>
        normalize(`${product.name} ${product.description} ${product.type} ${categoryLabels[product.category] ?? product.category}`).includes(needle),
      )
      .slice(0, 6);
  }, [products, query]);

  const suggested =
    query.trim().length >= 2 && results.length === 0
      ? products.filter((product) => product.category === "Design").slice(0, 3)
      : [];

  useEffect(() => {
    if (query.trim().length < 2) return;
    const timer = window.setTimeout(() => void logSearchQuery(query, results.length), 900);
    return () => window.clearTimeout(timer);
  }, [query, results.length]);

  return (
    <div
      className={`commerce-search relative w-full ${fullWidth ? "max-w-none" : "max-w-sm"}`}
      onFocus={() => setFocused(true)}
      onBlur={() => setTimeout(() => setFocused(false), 140)}
    >
      <label className="relative flex w-full rounded-xl border border-slate-300 bg-white p-1 shadow-sm dark:border-slate-700 dark:bg-slate-900">
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="ابحث عن ChatGPT أو Canva أو Adobe..."
          aria-label="ابحث عن اشتراك"
          className="h-11 min-h-11 min-w-0 flex-1 bg-transparent px-3 text-sm text-slate-900 outline-none placeholder:text-slate-500 dark:text-slate-100 dark:placeholder:text-slate-400 lg:h-9 lg:min-h-9"
        />
        <button
          type="button"
          aria-label="بحث"
          className="keep-white grid size-11 shrink-0 place-items-center rounded-lg bg-[#075fa9] text-white transition hover:bg-[#0c79d8] lg:size-9"
        >
          <Search className="size-4" aria-hidden="true" />
        </button>
      </label>

      {focused && query.trim().length >= 2 && (
        <div className="absolute inset-x-0 top-[calc(100%+0.375rem)] z-[70] overflow-hidden rounded-xl border border-slate-200 bg-white p-2 shadow-2xl dark:border-slate-700 dark:bg-slate-900">
          {(results.length ? results : suggested).map((product) => (
            <Link
              key={product.id}
              href={`/products/${product.slug}`}
              className="flex items-center gap-3 rounded-lg p-2.5 transition hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <ProductMark name={product.name} category={product.category} />
              <span className="min-w-0 flex-1">
                <strong className="block truncate text-sm font-bold text-slate-900 dark:text-slate-100">
                  {product.name}
                </strong>
                <small className="text-xs text-slate-600 dark:text-slate-300">
                  {product.type} · {categoryLabels[product.category] ?? product.category}
                </small>
              </span>
              <b className="text-sm font-extrabold text-slate-900 dark:text-amber-300">
                {formatPrice(product.price)}
              </b>
            </Link>
          ))}
          {!results.length && (
            <div className="border-t border-slate-200 px-3 py-2.5 text-xs leading-5 text-slate-600 dark:border-slate-700 dark:text-slate-300">
              لم نجد الاسم نفسه؛ هذه اقتراحات قريبة من أدوات التصميم.
            </div>
          )}
        </div>
      )}
    </div>
  );
}
