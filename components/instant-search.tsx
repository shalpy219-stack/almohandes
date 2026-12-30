"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Search, Sparkles } from "lucide-react";
import { ProductMark } from "@/components/product-mark";
import { categoryLabels } from "@/lib/products";
import type { Product } from "@/types/product";
import { logSearchQuery } from "@/app/search/actions";
import { useCurrency } from "@/components/currency-context";

function normalize(value: string) {
  return value.trim().toLocaleLowerCase("ar");
}

export function InstantSearch({ products }: { products: Product[] }) {
  const { formatPrice } = useCurrency();
  const [query, setQuery] = useState("");
  const [focused, setFocused] = useState(false);
  const results = useMemo(() => {
    const needle = normalize(query);
    if (needle.length < 2) return [];
    return products
      .filter((product) => product.category !== "Bundles")
      .filter((product) => normalize(`${product.name} ${product.description} ${product.type} ${categoryLabels[product.category] ?? product.category}`).includes(needle))
      .slice(0, 6);
  }, [products, query]);
  const suggested = query.trim().length >= 2 && results.length === 0
    ? products.filter((product) => product.category === "Design").slice(0, 3)
    : [];
  useEffect(() => {
    if (query.trim().length < 2) return;
    const timer = window.setTimeout(() => void logSearchQuery(query, results.length), 900);
    return () => window.clearTimeout(timer);
  }, [query, results.length]);

  return (
    <div className="commerce-search relative w-full max-w-sm" onFocus={() => setFocused(true)} onBlur={() => setTimeout(() => setFocused(false), 120)}>
      <label className="relative flex rounded-xl border border-[var(--line-soft)] bg-[var(--card)] p-1 shadow-sm">
        <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="ابحث عن ChatGPT أو تصميم صور..." className="h-9 min-w-0 flex-1 bg-transparent px-3 text-sm text-[var(--card-foreground)] outline-none placeholder:text-[var(--muted-foreground)]" />
        <button type="button" aria-label="بحث" className="grid size-9 shrink-0 place-items-center rounded-lg bg-[#0c79d8] text-white"><Search className="size-4" /></button>
      </label>
      {focused && query.trim().length >= 2 && (
        <div className="absolute inset-x-0 top-13 z-[70] overflow-hidden rounded-xl border border-[var(--line-soft)] bg-[var(--card)] p-2 shadow-2xl">
          {(results.length ? results : suggested).map((product) => (
            <Link key={product.id} href={`/products/${product.slug}`} className="flex items-center gap-3 rounded-lg p-3 transition hover:bg-[#0c79d810]">
              <ProductMark name={product.name} category={product.category} />
              <span className="min-w-0 flex-1"><strong className="block truncate text-sm text-[var(--card-foreground)]">{product.name}</strong><small className="text-[var(--muted-foreground)]">{product.type} · {categoryLabels[product.category] ?? product.category}</small></span>
              <b className="text-sm text-[#b45309]">{formatPrice(product.price)}</b>
            </Link>
          ))}
          {!results.length && <div className="border-t border-white/8 px-3 py-3 text-xs leading-5 text-[#8fa3bc]"><Sparkles className="ml-1 inline size-3.5 text-[#ffad1f]" /> لم نجد الاسم نفسه؛ هذه اقتراحات قريبة من أدوات التصميم.</div>}
        </div>
      )}
    </div>
  );
}
