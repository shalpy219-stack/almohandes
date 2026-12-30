"use client";

import Link from "next/link";
import { ArrowLeft, Boxes, Check, Send } from "lucide-react";
import { ProductMark } from "@/components/product-mark";
import { getServiceKey } from "@/lib/service-brand";
import type { Product } from "@/types/product";
import { useCurrency } from "@/components/currency-context";

type BundleView = {
  id: string;
  name: string;
  description: string;
  plans: Product[];
  price: number;
  oldPrice: number;
  badge: string;
};

const bundleRecipes = [
  {
    id: "ai-starter",
    name: "باقة الذكاء الاصطناعي",
    description: "للكتابة والبحث وصناعة المحتوى بسرعة أكبر.",
    keys: ["chatgpt", "gemini", "grammarly"],
    rate: 0.1,
    badge: "الأكثر طلبًا",
  },
  {
    id: "creator",
    name: "باقة المصمم",
    description: "كل ما تحتاجه للتصميم والمونتاج والأصول الإبداعية.",
    keys: ["canva", "adobe", "envato"],
    rate: 0.12,
    badge: "لصنّاع المحتوى",
  },
  {
    id: "productivity",
    name: "باقة العمل والدراسة",
    description: "نظّم ملفاتك ومشروعاتك وأنجز مهامك اليومية.",
    keys: ["microsoft", "notion", "ilovepdf"],
    rate: 0.1,
    badge: "قيمة ممتازة",
  },
];

function buildSuggestedBundles(products: Product[]): BundleView[] {
  const cheapestByService = new Map<string, Product>();
  products
    .filter((product) => !product.is_vip_membership && product.category !== "Bundles")
    .forEach((product) => {
      const key = getServiceKey(product.name, product.category);
      const current = cheapestByService.get(key);
      if (!current || product.price < current.price) cheapestByService.set(key, product);
    });

  return bundleRecipes
    .map((recipe) => {
      const plans = recipe.keys.map((key) => cheapestByService.get(key)).filter(Boolean) as Product[];
      const oldPrice = plans.reduce((sum, plan) => sum + plan.price, 0);
      return {
        id: recipe.id,
        name: recipe.name,
        description: recipe.description,
        plans,
        oldPrice,
        price: Math.round(oldPrice * (1 - recipe.rate)),
        badge: recipe.badge,
      };
    })
    .filter((bundle) => bundle.plans.length >= 2);
}

function resolveManagedBundlePlans(description: string, catalog: Product[]): Product[] {
  const tokens = description
    .split(/\s*\+\s*/)
    .map((part) => part.trim())
    .filter(Boolean);
  if (tokens.length < 2) return [];

  const matched: Product[] = [];
  const usedIds = new Set<string>();

  for (const token of tokens) {
    const normalizedToken = token.toLowerCase();
    const key = getServiceKey(token);
    const exact = catalog.find(
      (p) => !usedIds.has(p.id) && p.name.trim().toLowerCase() === normalizedToken,
    );
    const byKey = catalog
      .filter((p) => !usedIds.has(p.id) && getServiceKey(p.name, p.category) === key)
      .sort((a, b) => a.price - b.price)[0];
    const picked = exact ?? byKey;
    if (picked) {
      usedIds.add(picked.id);
      matched.push(picked);
    }
  }

  return matched;
}

export function ReadyBundles({
  products,
  phone,
  hideHeader = false,
}: {
  products: Product[];
  phone: string;
  hideHeader?: boolean;
}) {
  const catalog = products.filter((product) => !product.is_vip_membership && product.category !== "Bundles");
  const managedBundles = products.filter((product) => product.category === "Bundles");
  const bundles = buildSuggestedBundles(products);
  const cleanPhone = (phone || "201029503746").replace(/\D/g, "");

  return (
    <section id="bundles" className="tabular-nums py-5 sm:py-10 md:py-12">
      <div className="site-container">
        {!hideHeader && (
          <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="section-kicker text-[#075fa9] dark:text-[#68c4ff]">وفر أكثر مع المهندس</p>
              <h2 className="section-title">باقات جاهزة لكل استخدام</h2>
              <p className="section-copy mt-2">
                اختيارات متناسقة بسعر أوفر، أو صمم تركيبتك الخاصة لو احتياجك مختلف.
              </p>
            </div>
            <Link href="/bundle-builder" className="secondary-action w-fit">
              صمم باقتك بنفسك <ArrowLeft className="size-4" aria-hidden="true" />
            </Link>
          </div>
        )}

        <div className="grid gap-5 lg:grid-cols-3">
          {managedBundles.map((bundle) => {
            const plans = resolveManagedBundlePlans(bundle.description, catalog);
            const cleanDescription =
              plans.length >= 2 && bundle.description.includes("+")
                ? "مجموعة اشتراكات متناسقة بسعر أوفر من الشراء الفردي."
                : bundle.description;
            const message = encodeURIComponent(
              plans.length >= 2
                ? [
                    `مرحبًا، أرغب في طلب ${bundle.name}:`,
                    ...plans.map((plan) => `- ${plan.name} (${plan.type} · ${plan.duration_label})`),
                    `السعر: ${bundle.price} جنيه`,
                  ].join("\n")
                : `مرحبًا، أرغب في طلب ${bundle.name} بسعر ${bundle.price} جنيه`,
            );
            return (
              <BundleCard
                key={bundle.id}
                bundle={{
                  id: bundle.id,
                  name: bundle.name,
                  description: cleanDescription,
                  plans,
                  price: bundle.price,
                  oldPrice: bundle.old_price ?? bundle.price,
                  badge: bundle.type,
                }}
                href={`https://wa.me/${cleanPhone}?text=${message}`}
              />
            );
          })}
          {managedBundles.length === 0 &&
            bundles.map((bundle) => {
              const message = encodeURIComponent(
                [
                  `مرحبًا، أرغب في طلب ${bundle.name}:`,
                  ...bundle.plans.map((plan) => `- ${plan.name} (${plan.type} · ${plan.duration_label})`),
                  `السعر: ${bundle.price} جنيه`,
                ].join("\n"),
              );
              return (
                <BundleCard
                  key={bundle.id}
                  bundle={bundle}
                  href={`https://wa.me/${cleanPhone}?text=${message}`}
                />
              );
            })}
        </div>
      </div>
    </section>
  );
}

function BundleCard({ bundle, href }: { bundle: BundleView; href: string }) {
  const { formatPrice } = useCurrency();
  const savings = Math.max(0, bundle.oldPrice - bundle.price);

  return (
    <article className="bundle-card flex h-full min-w-0 flex-col rounded-2xl border border-slate-200 bg-white p-4 text-right shadow-sm transition hover:-translate-y-0.5 hover:border-[#075fa9]/50 dark:border-slate-800 dark:bg-[#0b1f31] sm:p-6">
      <div className="flex items-center justify-between gap-2">
        <span className="grid size-11 shrink-0 place-items-center rounded-xl border border-sky-200 bg-sky-50 text-[#075fa9] dark:border-sky-500/30 dark:bg-sky-500/15 dark:text-[#68c4ff]">
          <Boxes className="size-5" aria-hidden="true" />
        </span>
        <div className="flex flex-wrap items-center justify-end gap-1.5">
          {bundle.plans.length > 0 && (
            <span className="rounded-lg border border-sky-200 bg-sky-50 px-2.5 py-1 text-xs font-extrabold text-sky-900 dark:border-sky-500/30 dark:bg-sky-500/15 dark:text-sky-200">
              {bundle.plans.length} خدمات
            </span>
          )}
          {bundle.badge && !(bundle.plans.length > 0 && /خدمات/.test(bundle.badge)) && (
            <span className="rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1 text-xs font-extrabold text-amber-900 dark:border-amber-400/30 dark:bg-amber-400/15 dark:text-amber-200">
              {bundle.badge}
            </span>
          )}
        </div>
      </div>

      <h3 className="mt-3.5 text-lg font-black text-slate-900 dark:text-white sm:mt-4 sm:text-xl">
        {bundle.name}
      </h3>
      <p className="mt-1.5 min-h-10 text-sm leading-6 text-slate-600 dark:text-slate-300 sm:mt-2 sm:min-h-11">
        {bundle.description}
      </p>

      {bundle.plans.length > 0 && (
        <div className="mt-4 space-y-2.5 border-t border-slate-100 pt-3.5 dark:border-slate-800 sm:mt-5 sm:pt-4">
          {bundle.plans.map((plan) => (
            <div key={plan.id} className="flex min-w-0 items-center gap-2.5 text-sm text-slate-800 dark:text-slate-200 sm:gap-3">
              <ProductMark category={plan.category} name={plan.name} />
              <div className="min-w-0 flex-1">
                <strong className="block truncate font-bold text-slate-900 dark:text-white">
                  {plan.name}
                </strong>
                <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300">
                  <span>{plan.type}</span>
                  <span aria-hidden="true">•</span>
                  <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-bold text-slate-800 dark:bg-slate-800 dark:text-slate-200">
                    {plan.duration_label}
                  </span>
                </div>
              </div>
              <Check className="size-4 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
            </div>
          ))}
        </div>
      )}

      <div className="mt-auto flex w-full flex-col gap-3 border-t border-slate-200 pt-4 dark:border-slate-800 sm:flex-row sm:items-end sm:justify-between sm:pt-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2 sm:block">
          <p className="text-2xl font-black text-slate-900 dark:text-amber-300">
            {formatPrice(bundle.price)}
          </p>
          {savings > 0 && (
            <div className="flex flex-wrap items-center gap-2 sm:mt-1">
              <span className="text-xs font-semibold text-slate-500 line-through dark:text-slate-400">
                {formatPrice(bundle.oldPrice)}
              </span>
              <span className="rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-extrabold text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-200">
                وفر {formatPrice(savings)}
              </span>
            </div>
          )}
        </div>

        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className="keep-white inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#075fa9] px-5 text-sm font-extrabold text-white transition hover:bg-[#0c79d8] sm:min-h-11 sm:w-auto"
        >
          اطلب الباقة <Send className="size-4 shrink-0" aria-hidden="true" />
        </a>
      </div>
    </article>
  );
}
