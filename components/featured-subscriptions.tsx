"use client";

import Link from "next/link";
import { ArrowLeft, Flame } from "lucide-react";
import { ProductCard, type PlanSummary } from "@/components/product-card";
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
    <section className="site-container py-10 md:py-14 tabular-nums">
      <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="section-kicker text-[#075fa9] dark:text-[#68c4ff]">
            <Flame className="size-4 text-[#b45309] dark:text-[#fbbf24]" aria-hidden="true" />
            اختيارات موثوقة
          </p>
          <h2 className="section-title">الاشتراكات المميزة</h2>
          <p className="section-copy mt-2">الأكثر طلبًا والأعلى قيمة، بضمان واضح وتفعيل سريع.</p>
        </div>
        <Link href="/subscriptions" className="secondary-action">
          عرض كل الاشتراكات <ArrowLeft className="size-4" aria-hidden="true" />
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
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
