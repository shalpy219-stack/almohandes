"use client";

import Link from "next/link";
import { ArrowLeft, Flame } from "lucide-react";
import { ProductCard } from "@/components/product-card";
import type { Product } from "@/types/product";

export function FeaturedSubscriptions({ products }: { products: Product[] }) {
  if (!products.length) return null;
  return (
    <section className="site-container section-space tabular-nums">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div><p className="section-kicker text-[#ffad1f]"><Flame className="size-4" /> اختيارات موثوقة</p><h2 className="section-title">الاشتراكات المميزة</h2><p className="section-copy">الأكثر طلبًا والقيمة الأفضل، في مكان واحد.</p></div>
        <Link href="/subscriptions" className="secondary-action">عرض كل الاشتراكات <ArrowLeft className="size-4" /></Link>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {products.map((product, index) => (
          <ProductCard key={product.id} product={product} featured={index < 3} />
        ))}
      </div>
      <div className="mt-8 text-center"><Link href="/subscriptions" className="secondary-action">عرض جميع الاشتراكات <ArrowLeft className="size-4" /></Link></div>
    </section>
  );
}
