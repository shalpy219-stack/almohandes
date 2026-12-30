"use client";
import Link from "next/link";
import { ArrowLeft, Boxes, Check, Send, Sparkles } from "lucide-react";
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

  return bundleRecipes.map((recipe) => {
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
  }).filter((bundle) => bundle.plans.length >= 2);
}

export function ReadyBundles({ products, phone }: { products: Product[]; phone: string }) {
  const managedBundles = products.filter((product) => product.category === "Bundles");
  const bundles = buildSuggestedBundles(products);

  return (
    <section id="bundles" className="bundle-section tabular-nums relative border-y border-white/7 bg-[#06111f]/72 py-14 md:py-20">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(255,173,31,.09),transparent_30rem),radial-gradient(circle_at_85%_80%,rgba(21,151,255,.11),transparent_32rem)]" />
      <div className="site-container relative">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="section-kicker text-[#ffad1f]">وفر أكثر مع المهندس</p>
            <h2 className="section-title">باقات جاهزة لكل استخدام</h2>
            <p className="section-copy">اختيارات متناسقة بسعر أوفر، أو صمّم تركيبتك الخاصة لو احتياجك مختلف.</p>
          </div>
          <Link href="/bundle-builder" className="secondary-action w-fit">
            صمّم باقتك بنفسك <ArrowLeft className="size-4" />
          </Link>
        </div>

        <div className="mt-9 grid gap-5 lg:grid-cols-3">
          {managedBundles.map((bundle) => {
            const message = encodeURIComponent(`مرحبًا، أرغب في طلب ${bundle.name} بسعر ${bundle.price} جنيه`);
            return (
              <BundleCard key={bundle.id} bundle={{ id: bundle.id, name: bundle.name, description: bundle.description, plans: [], price: bundle.price, oldPrice: bundle.old_price ?? bundle.price, badge: bundle.type }} href={`https://wa.me/${phone}?text=${message}`} />
            );
          })}
          {managedBundles.length === 0 && bundles.map((bundle) => {
            const message = encodeURIComponent([
              `مرحبًا، أرغب في طلب ${bundle.name}:`,
              ...bundle.plans.map((plan) => `- ${plan.name} (${plan.type})`),
              `السعر: ${bundle.price} جنيه`,
            ].join("\n"));
            return <BundleCard key={bundle.id} bundle={bundle} href={`https://wa.me/${phone}?text=${message}`} />;
          })}
        </div>
      </div>
    </section>
  );
}

function BundleCard({ bundle, href }: { bundle: BundleView; href: string }) {
  const { formatPrice } = useCurrency();
  return (
    <article className="bundle-card surface-card interactive-card group relative flex h-full flex-col overflow-hidden rounded-[14px] p-6 text-right hover:border-[#ffad1f]/35">
      <div className="absolute -left-14 -top-14 size-36 rounded-full bg-[#ffad1f]/9 blur-3xl" />
      <div className="relative flex items-center justify-between">
        <span className="grid size-12 place-items-center rounded-2xl border border-[#ffad1f]/20 bg-[#ffad1f]/8 text-[#ffbd49]"><Boxes className="size-6" /></span>
        <span className="inline-flex items-center gap-1 rounded-lg bg-[#ffad1f]/10 px-3 py-1.5 text-[10px] font-black text-[#ffbd49]"><Sparkles className="size-3" />{bundle.badge}</span>
      </div>
      <h3 className="relative mt-5 text-xl font-black text-white">{bundle.name}</h3>
      <p className="relative mt-2 min-h-12 max-w-[65ch] text-sm leading-6 text-[#8498b1]">{bundle.description}</p>

      {bundle.plans.length > 0 && (
        <div className="relative mt-5 space-y-2.5">
          {bundle.plans.map((plan) => (
            <div key={plan.id} className="flex items-center gap-2.5 text-sm text-[#bfccdd]">
              <ProductMark category={plan.category} name={plan.name} />
              <span className="min-w-0 flex-1 truncate">{plan.name}</span>
              <Check className="size-4 text-[#1597ff]" />
            </div>
          ))}
        </div>
      )}

      <div className="relative mt-auto flex items-end justify-between gap-3 border-t border-white/8 pt-5">
        <div>
          {bundle.oldPrice > bundle.price && <p className="text-xs text-[#657a93] line-through">{formatPrice(bundle.oldPrice)}</p>}
          <p data-price className="text-2xl font-black text-[#b45309]">{formatPrice(bundle.price)}</p>
        </div>
        <a href={href} target="_blank" rel="noopener noreferrer" className="primary-action min-h-11 px-4">
          اطلبها <Send className="size-4" />
        </a>
      </div>
    </article>
  );
}
