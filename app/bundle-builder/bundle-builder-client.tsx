"use client";

import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { Check, Crown, Minus, PackageCheck, Search, Send } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { ProductMark } from "@/components/product-mark";
import { useCurrency } from "@/components/currency-context";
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
];

export function BundleBuilderClient({
  products,
  isVip,
}: {
  products: Product[];
  isVip: boolean;
}) {
  const { formatPrice } = useCurrency();
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [category, setCategory] = useState("All");
  const [search, setSearch] = useState("");
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  const categories = useMemo(() => {
    const available = new Set(products.map((p) => p.category));
    return ["All", ...categoryOrder.filter((c) => available.has(c))];
  }, [products]);

  const filteredProducts = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return products.filter((product) => {
      const matchesCategory = category === "All" || product.category === category;
      const matchesSearch =
        !needle ||
        `${product.name} ${product.type} ${product.duration_label} ${categoryLabels[product.category] ?? product.category}`
          .toLowerCase()
          .includes(needle);
      return matchesCategory && matchesSearch;
    });
  }, [products, category, search]);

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
    const progress = Math.min(100, (count / 4) * 100);
    const nextHint =
      count === 0
        ? "اختر خدمتين لتفعيل خصم 5٪"
        : count === 1
          ? "أضف خدمة واحدة إضافية لخصم 5٪"
          : count === 2
            ? "أضف خدمة ثالثة لرفع الخصم إلى 10٪"
            : count === 3
              ? "أضف خدمة رابعة للوصول إلى أقصى خصم 15٪"
              : "وصلت إلى أقصى خصم للباقة (15٪)";

    return {
      count,
      subtotal,
      bundleRate,
      vipRate,
      discount,
      total: subtotal - discount,
      progress,
      nextHint,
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
      (product, index) =>
        `${index + 1}. ${product.name} (${product.type} · ${product.duration_label}) — ${product.price.toLocaleString("ar-EG")} جنيه`,
    ),
    "",
    `خصم الباقة: ${Math.round(summary.bundleRate * 100)}٪`,
    ...(isVip ? ["خصم VIP: 10٪"] : []),
    `الإجمالي: ${Math.round(summary.total).toLocaleString("ar-EG")} جنيه`,
  ].join("\n");

  const phone = (process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "201029503746").replace(/\D/g, "");
  const whatsappUrl = `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
  const canOrder = summary.count >= 2;

  return (
    <>
      <section className="site-container grid w-full max-w-full grid-cols-1 items-start gap-5 overflow-x-clip pb-28 pt-4 sm:gap-7 sm:pt-7 lg:grid-cols-[minmax(0,1fr)_360px] lg:pb-16">
        <div className="min-w-0">
          {/* Quick search + single-row horizontally scrollable category filters */}
          <div className="mb-4 space-y-2.5 sm:mb-5">
            <label className="relative block w-full">
              <Search
                className="pointer-events-none absolute right-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-500 dark:text-slate-400"
                aria-hidden="true"
              />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="ابحث عن خدمة لإضافتها..."
                aria-label="ابحث في خدمات الباقة"
                className="field-surface h-11 min-h-11 w-full rounded-xl pr-10 text-sm"
              />
            </label>

            <div className="w-full overflow-hidden">
              <div
                role="toolbar"
                aria-label="تصفية خدمات الباقة"
                className="no-scrollbar -mx-4 flex flex-nowrap gap-2 overflow-x-auto px-4 py-0.5 sm:mx-0 sm:px-0 lg:flex-wrap lg:overflow-visible"
              >
                {categories.map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setCategory(item)}
                    aria-pressed={category === item}
                    className={`min-h-11 shrink-0 cursor-pointer whitespace-nowrap rounded-xl border px-3.5 text-xs font-extrabold transition ${
                      category === item
                        ? "keep-white border-[#075fa9] bg-[#075fa9] text-white"
                        : "border-slate-200 bg-white text-slate-700 hover:border-[#075fa9]/60 dark:border-slate-700 dark:bg-[#0b1f31] dark:text-slate-200"
                    }`}
                  >
                    {categoryLabels[item] ?? item}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Service rows: Amazon-style rows on mobile, 2-col cards on sm+ */}
          {filteredProducts.length ? (
            <div className="flex flex-col divide-y divide-slate-200 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:divide-slate-800 dark:border-slate-800 dark:bg-[#0b1f31] sm:grid sm:grid-cols-2 sm:gap-3 sm:divide-y-0 sm:overflow-visible sm:rounded-none sm:border-0 sm:bg-transparent sm:shadow-none">
              {filteredProducts.map((product) => {
                const selected = selectedIds.includes(product.id);
                return (
                  <label
                    key={product.id}
                    className={`flex min-h-[72px] w-full min-w-0 cursor-pointer items-center justify-between gap-2.5 px-3.5 py-3 transition sm:rounded-2xl sm:border sm:p-4 ${
                      selected
                        ? "bg-sky-50 dark:bg-sky-950/50 sm:border-[#075fa9] sm:ring-1 sm:ring-[#075fa9] sm:dark:border-[#38bdf8] sm:dark:ring-[#38bdf8]"
                        : "bg-white hover:bg-slate-50 dark:bg-[#0b1f31] dark:hover:bg-slate-800/50 sm:border-slate-200 sm:hover:border-[#075fa9]/50 sm:dark:border-slate-800 sm:dark:hover:border-sky-400/50"
                    }`}
                  >
                    {/* Right side (RTL start): checkbox + icon + title + metadata */}
                    <span className="flex min-w-0 flex-1 items-center gap-2.5 sm:gap-3">
                      <Checkbox
                        checked={selected}
                        onCheckedChange={(checked) => toggleProduct(product.id, checked === true)}
                        aria-label={`اختيار ${product.name} (${product.type} - ${product.duration_label})`}
                        className="size-5 shrink-0 border-2 border-slate-400 bg-white data-[checked]:border-[#075fa9] data-[checked]:bg-[#075fa9] data-[checked]:text-white dark:border-slate-500 dark:bg-slate-900"
                      />
                      <span className="size-11 shrink-0 overflow-hidden rounded-xl sm:size-12 [&>span]:size-full [&>span]:rounded-xl">
                        <ProductMark category={product.category} name={product.name} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <strong
                          dir="auto"
                          className="block truncate text-right text-[14px] font-extrabold text-slate-900 dark:text-white sm:text-[15px]"
                        >
                          {product.name}
                        </strong>
                        <span className="mt-0.5 block truncate text-xs font-medium text-slate-600 dark:text-slate-300">
                          {product.type === product.duration_label
                            ? product.duration_label
                            : `${product.type} • ${product.duration_label}`}
                        </span>
                      </span>
                    </span>

                    {/* Left side (RTL end): dedicated price strip */}
                    <span
                      data-price
                      className={`shrink-0 whitespace-nowrap rounded-xl border px-2.5 py-1.5 text-sm font-black tabular-nums ${
                        selected
                          ? "border-[#075fa9]/35 bg-white text-[#075fa9] dark:border-sky-400/40 dark:bg-slate-900/80 dark:text-amber-300"
                          : "border-slate-200 bg-slate-50 text-[#075fa9] dark:border-slate-700 dark:bg-slate-900/75 dark:text-amber-300"
                      }`}
                    >
                      {formatPrice(product.price)}
                    </span>
                  </label>
                );
              })}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-4 py-12 text-center text-sm font-semibold text-slate-600 dark:border-slate-700 dark:bg-[#0b1f31] dark:text-slate-300">
              لا توجد خدمات مطابقة للفلتر الحالي.
            </div>
          )}
        </div>

        {/* Sticky summary sidebar */}
        <aside id="bundle-summary" className="min-w-0 scroll-mt-32 lg:sticky lg:top-36">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-[#0b1f31] sm:p-6">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-xs font-bold text-slate-600 dark:text-slate-300">اختياراتك الحالية</p>
                <h2 className="mt-0.5 text-xl font-black text-slate-900 dark:text-white">ملخص الباقة</h2>
              </div>
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-sky-50 text-[#075fa9] dark:bg-sky-500/15 dark:text-[#68c4ff]">
                <PackageCheck className="size-5" aria-hidden="true" />
              </span>
            </div>

            {/* Interactive tier progress bar */}
            <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-700 dark:bg-slate-900/60 sm:mt-5">
              <div className="mb-2 flex items-center justify-between text-xs font-extrabold">
                <span className="text-slate-800 dark:text-slate-200">
                  {summary.count} {summary.count === 1 ? "خدمة مختارة" : "خدمات مختارة"}
                </span>
                <span className="text-[#075fa9] dark:text-[#7dd3fc]">
                  خصم {Math.round(summary.bundleRate * 100)}٪
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                <div
                  className="h-full rounded-full bg-[#075fa9] transition-all duration-300 dark:bg-[#38bdf8]"
                  style={{ width: `${summary.progress}%` }}
                />
              </div>
              <div className="mt-2.5 grid grid-cols-3 gap-1.5 text-center text-[11px] font-bold">
                {[
                  { count: 2, label: "2 = 5٪" },
                  { count: 3, label: "3 = 10٪" },
                  { count: 4, label: "4+ = 15٪" },
                ].map((tier) => {
                  const reached = summary.count >= tier.count;
                  return (
                    <span
                      key={tier.count}
                      className={`inline-flex items-center justify-center gap-1 rounded-md border py-1 ${
                        reached
                          ? "border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-500/40 dark:bg-emerald-500/15 dark:text-emerald-200"
                          : "border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                      }`}
                    >
                      {reached && <Check className="size-3" aria-hidden="true" />}
                      {tier.label}
                    </span>
                  );
                })}
              </div>
              <p className="mt-2 text-xs font-medium text-slate-600 dark:text-slate-300">
                {summary.nextHint}
              </p>
            </div>

            {summary.count === 0 ? (
              <div className="my-5 text-center">
                <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">
                  لم تختر أي خدمة بعد.
                </p>
              </div>
            ) : (
              <div className="my-4 max-h-56 space-y-2 overflow-y-auto pl-1">
                {selectedProducts.map((product) => (
                  <div
                    key={product.id}
                    className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2 text-sm last:border-0 dark:border-slate-800"
                  >
                    <div className="min-w-0">
                      <span className="block truncate font-bold text-slate-900 dark:text-slate-100">
                        {product.name}
                      </span>
                      <small className="text-xs text-slate-600 dark:text-slate-300">
                        {product.type} · {product.duration_label}
                      </small>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <span className="whitespace-nowrap font-bold text-slate-900 tabular-nums dark:text-amber-300">
                        {formatPrice(product.price)}
                      </span>
                      <button
                        type="button"
                        onClick={() => toggleProduct(product.id, false)}
                        className="grid size-11 cursor-pointer place-items-center rounded-xl border border-slate-200 bg-slate-50 text-slate-600 hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 lg:size-8 lg:rounded-md"
                        aria-label={`إزالة ${product.name}`}
                      >
                        <Minus className="size-4 lg:size-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="space-y-2.5 border-t border-slate-200 pt-4 text-sm tabular-nums dark:border-slate-700">
              <div className="flex justify-between text-slate-700 dark:text-slate-300">
                <span>المجموع الفرعي</span>
                <span className="font-bold">{formatPrice(summary.subtotal)}</span>
              </div>
              <div className="flex justify-between text-[#075fa9] dark:text-[#7dd3fc]">
                <span>خصم الباقة ({Math.round(summary.bundleRate * 100)}٪)</span>
                <span className="font-bold">− {formatPrice(summary.subtotal * summary.bundleRate)}</span>
              </div>
              {isVip && (
                <div className="flex justify-between text-amber-800 dark:text-amber-300">
                  <span className="inline-flex items-center gap-1 font-semibold">
                    <Crown className="size-3.5" aria-hidden="true" /> خصم VIP (10٪)
                  </span>
                  <span className="font-bold">− {formatPrice(summary.subtotal * summary.vipRate)}</span>
                </div>
              )}
              <div className="flex items-end justify-between border-t border-slate-200 pt-3 dark:border-slate-700">
                <span className="font-extrabold text-slate-900 dark:text-white">الإجمالي</span>
                <strong className="text-2xl font-black text-slate-900 dark:text-amber-300">
                  {formatPrice(summary.total)}
                </strong>
              </div>
            </div>

            {canOrder ? (
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="keep-white mt-5 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#075fa9] px-5 text-sm font-extrabold text-white transition hover:bg-[#0c79d8]"
              >
                اطلب الباقة عبر واتساب <Send className="size-4" aria-hidden="true" />
              </a>
            ) : (
              <button
                type="button"
                disabled
                className="mt-5 min-h-12 w-full cursor-not-allowed rounded-xl border border-slate-300 bg-slate-200 px-4 text-sm font-bold text-slate-600 opacity-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
              >
                اختر خدمتين على الأقل
              </button>
            )}
          </div>
        </aside>
      </section>

      {/* Mobile Sticky Bottom Summary Bar (portaled to body so transforms never break fixed positioning) */}
      {mounted &&
        createPortal(
          <div
            data-bundle-sticky-bar
            className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 px-4 py-3 shadow-[0_-8px_24px_rgba(15,23,42,0.09)] backdrop-blur dark:border-slate-800 dark:bg-[#0b1f31]/95 lg:hidden"
            style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}
          >
            <div className="mx-auto flex max-w-full items-center justify-between gap-3">
              <div className="min-w-0 tabular-nums">
                <div className="flex flex-wrap items-center gap-1.5 text-xs font-bold text-slate-600 dark:text-slate-300">
                  <span>{summary.count} {summary.count === 1 ? "خدمة" : "خدمات"}</span>
                  {summary.bundleRate > 0 && (
                    <span className="rounded-md bg-emerald-100 px-1.5 py-0.5 text-[11px] font-extrabold text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200">
                      خصم {Math.round(summary.bundleRate * 100)}٪
                    </span>
                  )}
                </div>
                <strong className="block truncate text-lg font-black leading-tight text-slate-900 dark:text-amber-300">
                  {formatPrice(summary.total)}
                </strong>
              </div>

              {canOrder ? (
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="keep-white inline-flex min-h-11 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-[#075fa9] px-4 text-xs font-extrabold text-white shadow-sm transition hover:bg-[#0c79d8]"
                >
                  <span>اطلب الباقة</span>
                  <Send className="size-3.5 shrink-0" aria-hidden="true" />
                </a>
              ) : (
                <a
                  href="#bundle-summary"
                  className="inline-flex min-h-11 shrink-0 items-center justify-center whitespace-nowrap rounded-xl border border-slate-300 bg-slate-100 px-4 text-xs font-extrabold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  اختر خدمتين
                </a>
              )}
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
