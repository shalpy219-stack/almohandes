"use client";

import Link from "next/link";
import { ArrowLeft, Flame } from "lucide-react";
import { ProductCard, type PlanSummary } from "@/components/product-card";
import { SubscriptionRow } from "@/components/subscription-row";
import type { Product } from "@/types/product";

export function FeaturedSubscriptions({
  products,
  planSummaries = {},
}: {
  products: Product[];
  planSummaries?: Record<string, PlanSummary>;
}) {
  if (!products.length) return null;
  return (
    <section className="site-container py-8 tabular-nums md:py-14">
      <div className="mb-5 flex flex-col gap-3 sm:mb-7 sm:flex-row sm:items-end sm:justify-between sm:gap-4">
        <div className="min-w-0">
          <p className="section-kicker text-[#075fa9] dark:text-[#68c4ff]">
            <Flame className="size-4 text-[#b45309] dark:text-[#fbbf24]" aria-hidden="true" />
            اختيارات موثوقة
          </p>
          <h2 className="section-title text-2xl sm:text-[clamp(1.8rem,4vw,2.65rem)]">الاشتراكات المميزة</h2>
          <p className="section-copy mt-1.5 text-sm sm:mt-2 sm:text-base">
            الأكثر طلبًا والأعلى قيمة، بضمان واضح وتفعيل سريع.
          </p>
        </div>
        <Link href="/subscriptions" className="secondary-action w-full sm:w-fit">
          عرض كل الاشتراكات <ArrowLeft className="size-4" aria-hidden="true" />
        </Link>
      </div>

      {/* Mobile (< md): clean Amazon-style horizontal subscription rows */}
      <div className="flex flex-col divide-y divide-slate-200 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:divide-slate-800 dark:border-slate-800 dark:bg-[#0b1f31] md:hidden">
        {products.map((product, index) => (
          <SubscriptionRow
            key={product.id}
            product={product}
            bestSeller={index === 0}
            planSummary={planSummaries[product.id]}
          />
        ))}
      </div>

      {/* Tablet/Desktop (>= md): preserved approved card grid */}
      <div className="hidden gap-4 md:grid md:grid-cols-2 lg:grid-cols-4">
        {products.map((product, index) => (
          <ProductCard
            key={product.id}
            product={product}
            bestSeller={index === 0}
            planSummary={planSummaries[product.id]}
          />
        ))}
      </div>
    </section>
  );
}
