"use client";

import { useMemo, useState } from "react";
import { Check, Crown, Minus, PackageCheck, Plus, Send } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { ProductMark } from "@/components/product-mark";
import { categoryLabels } from "@/lib/products";
import type { Product } from "@/types/product";

function formatPrice(value: number) {
  return new Intl.NumberFormat("ar-EG", {
    maximumFractionDigits: 2,
  }).format(value);
}

export function BundleBuilderClient({
  products,
  isVip,
}: {
  products: Product[];
  isVip: boolean;
}) {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const selectedProducts = useMemo(
    () => products.filter((product) => selectedIds.includes(product.id)),
    [products, selectedIds],
  );

  const summary = useMemo(() => {
    const count = selectedProducts.length;
    const subtotal = selectedProducts.reduce((sum, product) => sum + product.price, 0);
    const bundleRate = count >= 4 ? 0.15 : count === 3 ? 0.1 : count === 2 ? 0.05 : 0;
    const vipRate = isVip ? 0.1 : 0;
    const totalRate = bundleRate + vipRate;
    const discount = subtotal * totalRate;

    return {
      count,
      subtotal,
      bundleRate,
      vipRate,
      discount,
      total: subtotal - discount,
    };
  }, [selectedProducts, isVip]);

  function toggleProduct(productId: string, checked: boolean) {
    setSelectedIds((current) =>
      checked
        ? current.includes(productId)
          ? current
          : [...current, productId]
        : current.filter((id) => id !== productId),
    );
  }

  const message = [
    "مرحبًا، أرغب في طلب باقة المهندس التالية:",
    "",
    ...selectedProducts.map(
      (product, index) => `${index + 1}. ${product.name} — ${formatPrice(product.price)} جنيه`,
    ),
    "",
    `خصم الباقة: ${Math.round(summary.bundleRate * 100)}٪`,
    ...(isVip ? ["خصم VIP: 10٪"] : []),
    `الإجمالي: ${formatPrice(summary.total)} جنيه`,
  ].join("\n");

  const phone = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "";
  const whatsappUrl = `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
  const canOrder = summary.count >= 2;

  return (
    <section className="site-container grid gap-8 pb-24 pt-8 lg:grid-cols-[1fr_370px]">
      <div>
        <div className="mb-6 flex flex-wrap gap-2">
          {[2, 3, 4].map((count) => {
            const reached = summary.count >= count;
            const label = count === 2 ? "5٪" : count === 3 ? "10٪" : "15٪";
            return (
              <span
                key={count}
                className={`inline-flex items-center gap-2 rounded-full border px-3 py-2 text-xs font-bold ${reached ? "border-[#1597ff]/35 bg-[#1597ff]/10 text-[#1597ff]" : "border-white/8 text-[#71859e]"}`}
              >
                {reached ? <Check className="size-3.5" /> : <Plus className="size-3.5" />}
                {count === 4 ? "4 خدمات أو أكثر" : `${count} خدمات`} = خصم {label}
              </span>
            );
          })}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          {products.map((product) => {
            const selected = selectedIds.includes(product.id);
            return (
              <label
                key={product.id}
                className={`interactive-card group flex cursor-pointer items-start gap-4 rounded-[1.35rem] border p-5 ${selected ? "border-[#1597ff]/55 bg-[#1597ff]/8 shadow-[0_12px_38px_rgba(21,151,255,.1)]" : "surface-card"}`}
              >
                <ProductMark category={product.category} name={product.name} />
                <span className="min-w-0 flex-1">
                  <span className="flex items-start justify-between gap-2">
                    <strong className="text-base text-white">{product.name}</strong>
                    <Checkbox
                      checked={selected}
                      onCheckedChange={(checked) => toggleProduct(product.id, checked === true)}
                      aria-label={`اختيار ${product.name}`}
                      className="mt-1 size-5"
                    />
                  </span>
                  <span className="mt-1 block text-xs text-[#7f93ad]">
                    {categoryLabels[product.category] ?? product.category} • {product.type}
                  </span>
                  <span className="mt-4 block font-black text-[#ffbd49]">
                    {formatPrice(product.price)} <small className="font-normal">جنيه</small>
                  </span>
                </span>
              </label>
            );
          })}
        </div>
      </div>

      <aside>
        <div className="surface-card sticky top-24 rounded-[1.6rem] p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-[#7f94ae]">اختياراتك الحالية</p>
              <h2 className="mt-1 text-2xl font-black text-white">ملخص الباقة</h2>
            </div>
            <span className="grid size-11 place-items-center rounded-xl bg-[#1597ff]/10 text-[#1597ff]">
              <PackageCheck className="size-5" />
            </span>
          </div>

          {summary.count === 0 ? (
            <div className="my-10 text-center">
              <p className="text-sm text-[#8ca0b9]">لم تختر أي خدمة بعد.</p>
              <p className="mt-2 text-xs text-[#637993]">ابدأ بخدمتين لتفعيل أول خصم.</p>
            </div>
          ) : (
            <div className="my-6 max-h-60 space-y-3 overflow-y-auto pl-1">
              {selectedProducts.map((product) => (
                <div key={product.id} className="flex items-center justify-between gap-3 text-sm">
                  <span className="min-w-0 truncate text-[#cbd7e9]">{product.name}</span>
                  <div className="flex shrink-0 items-center gap-2">
                    <span className="text-white">{formatPrice(product.price)}</span>
                    <button
                      type="button"
                      onClick={() => toggleProduct(product.id, false)}
                      className="grid size-6 place-items-center rounded-md bg-white/5 text-[#7f93ac] hover:text-rose-300"
                      aria-label={`إزالة ${product.name}`}
                    >
                      <Minus className="size-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="space-y-3 border-t border-white/9 pt-5 text-sm">
            <div className="flex justify-between text-[#95a8c0]">
              <span>المجموع الفرعي</span>
              <span>{formatPrice(summary.subtotal)} جنيه</span>
            </div>
            <div className="flex justify-between text-[#1597ff]">
              <span>خصم الباقة ({Math.round(summary.bundleRate * 100)}٪)</span>
              <span>-{formatPrice(summary.subtotal * summary.bundleRate)} جنيه</span>
            </div>
            {isVip && (
              <div className="flex justify-between text-amber-200">
                <span className="inline-flex items-center gap-1"><Crown className="size-3.5" /> خصم VIP</span>
                <span>-{formatPrice(summary.subtotal * summary.vipRate)} جنيه</span>
              </div>
            )}
            <div className="flex items-end justify-between border-t border-white/9 pt-4">
              <span className="font-bold text-white">الإجمالي</span>
              <strong className="text-2xl text-[#ffbd49]">
                {formatPrice(summary.total)} <small className="text-xs">جنيه</small>
              </strong>
            </div>
          </div>

          {canOrder ? (
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="primary-action mt-6 w-full"
            >
              اطلب الباقة الآن <Send className="size-4" />
            </a>
          ) : (
            <button
              type="button"
              disabled
              className="mt-6 w-full cursor-not-allowed rounded-xl bg-white/7 px-4 py-3.5 font-bold text-[#647990]"
            >
              اختر خدمتين على الأقل
            </button>
          )}
        </div>
      </aside>
    </section>
  );
}
