"use client";

import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { ProductMark } from "@/components/product-mark";
import { useCurrency } from "@/components/currency-context";
import type { PlanSummary } from "@/components/product-card";
import type { Product } from "@/types/product";

export function SubscriptionRow({
  product,
  planSummary,
  bestSeller = false,
  showDescriptionOnDesktop = false,
}: {
  product: Product;
  planSummary?: PlanSummary;
  bestSeller?: boolean;
  showDescriptionOnDesktop?: boolean;
}) {
  const { formatPrice } = useCurrency();
  const hasMultiplePlans = Boolean(planSummary && planSummary.planCount > 1);
  const displayPrice = hasMultiplePlans ? planSummary!.minPrice : product.price;

  const baseType =
    product.type === product.duration_label
      ? product.duration_label
      : `${product.type} • ${product.duration_label}`;
  const mobileMeta = hasMultiplePlans
    ? planSummary!.planCount === 2
      ? `خياران: ${planSummary!.labels.join(" / ")}`
      : `${planSummary!.planCount.toLocaleString("ar-EG")} خطط متاحة`
    : baseType;
  const desktopWarranty = product.warranty ? ` • ضمان ${product.warranty}` : "";

  return (
    <Link
      href={`/products/${encodeURIComponent(product.slug)}`}
      className="group flex min-h-[76px] w-full items-center justify-between gap-2.5 px-3.5 py-3 text-right transition-colors hover:bg-slate-50 active:bg-slate-100/80 dark:hover:bg-slate-800/55 dark:active:bg-slate-800/80 sm:gap-3 sm:px-5 sm:py-3.5"
    >
      {/* Right side (RTL start): icon + title + concise single-line metadata */}
      <div className="flex min-w-0 flex-1 items-center gap-2.5 sm:gap-3">
        <span className="size-12 shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-700/80 dark:bg-[#07121f] sm:size-13">
          {product.image_url ? (
            <img
              src={product.image_url}
              alt=""
              loading="lazy"
              decoding="async"
              className="size-full object-contain p-1"
            />
          ) : (
            <span className="grid size-full place-items-center [&>span]:size-full [&>span]:rounded-xl [&>span]:border-0 [&>span]:shadow-none">
              <ProductMark category={product.category} name={product.name} />
            </span>
          )}
        </span>

        <div className="min-w-0 flex-1">
          <div className="flex min-w-0 items-center gap-2">
            <strong
              dir="auto"
              className="block truncate text-right text-[14px] font-extrabold leading-snug text-slate-900 group-hover:text-[#075fa9] dark:text-white dark:group-hover:text-[#7dd3fc] sm:text-base"
            >
              {product.name}
            </strong>
            {bestSeller && (
              <span className="hidden shrink-0 rounded-md border border-amber-300 bg-amber-50 px-2 py-0.5 text-[11px] font-extrabold leading-none text-amber-900 dark:border-amber-400/30 dark:bg-amber-400/15 dark:text-amber-200 sm:inline-flex">
                الأكثر مبيعًا
              </span>
            )}
          </div>
          <p className="mt-0.5 truncate text-xs font-medium text-slate-600 dark:text-slate-300 sm:text-[13px]">
            {mobileMeta}
            <span className="hidden sm:inline">{desktopWarranty}</span>
          </p>
          {showDescriptionOnDesktop && product.description && (
            <p className="mt-1 hidden truncate text-xs text-slate-500 dark:text-slate-400 md:block">
              {product.description}
            </p>
          )}
        </div>
      </div>

      {/* Left side (RTL end): dedicated price strip + RTL chevron */}
      <div className="flex shrink-0 items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 transition-colors group-hover:border-[#075fa9]/40 group-hover:bg-sky-50/70 dark:border-slate-700/80 dark:bg-slate-900/75 dark:group-hover:border-sky-400/40 dark:group-hover:bg-sky-950/40 sm:gap-2.5 sm:px-4 sm:py-2.5">
        <div className="text-end tabular-nums">
          {hasMultiplePlans && (
            <span className="block whitespace-nowrap text-[10px] font-bold leading-none text-slate-500 dark:text-slate-400 sm:text-[11px]">
              تبدأ من
            </span>
          )}
          <span
            data-price
            className="block whitespace-nowrap text-sm font-black leading-tight text-[#075fa9] dark:text-amber-300 sm:text-base"
          >
            {formatPrice(displayPrice)}
          </span>
          {!hasMultiplePlans && product.old_price && product.old_price > product.price ? (
            <del className="mt-0.5 block whitespace-nowrap text-[10px] font-semibold leading-none text-slate-500 dark:text-slate-400 sm:text-[11px]">
              {formatPrice(product.old_price)}
            </del>
          ) : null}
        </div>
        <ChevronLeft
          className="size-4 shrink-0 text-slate-400 transition-transform group-hover:-translate-x-0.5 group-hover:text-[#075fa9] dark:text-slate-500 dark:group-hover:text-[#7dd3fc]"
          aria-hidden="true"
        />
      </div>
    </Link>
  );
}
