import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, BadgeCheck, CalendarDays, Headphones, ShieldCheck } from "lucide-react";
import { Navbar } from "@/components/navbar";
import { ProductMark } from "@/components/product-mark";
import { SiteFooter } from "@/components/site-footer";
import { getProduct } from "@/lib/data";
import { categoryLabels } from "@/lib/products";
import { PurchasePanel } from "./purchase-panel";
import { CurrencyPrice } from "@/components/currency-price";

type ProductPageProps = {
  params: { id: string };
};

export async function generateMetadata({ params }: ProductPageProps): Promise<Metadata> {
  const product = await getProduct(params.id);

  if (!product) {
    return { title: "المنتج غير موجود | المهندس" };
  }

  return {
    title: `${product.name} | المهندس`,
    description: product.description,
    openGraph: {
      title: `${product.name} | المهندس`,
      description: product.description,
      images: product.image_url ? [product.image_url] : [],
    },
    twitter: {
      card: "summary_large_image",
      title: `${product.name} | المهندس`,
      description: product.description,
      images: product.image_url ? [product.image_url] : [],
    },
  };
}

export default async function ProductPage({ params }: ProductPageProps) {
  const product = await getProduct(params.id);

  if (!product) {
    notFound();
  }
  const cashNumber = process.env.NEXT_PUBLIC_VODAFONE_CASH_NUMBER ?? "01029503746";

  return (
    <main className="min-h-screen">
      <Navbar />
      <section className="site-container py-14 md:py-20">
        <Link href="/subscriptions" className="inline-flex items-center gap-2 text-sm text-[#8fa3bc] hover:text-[#1597ff]">
          <ArrowRight className="size-4" /> العودة إلى الاشتراكات
        </Link>

        <div className="mt-8 grid gap-10 lg:grid-cols-[.85fr_1.15fr]">
          <div className="glass-panel neon-frame overflow-hidden rounded-2xl border border-[#1597ff]/30">
            <div className="aspect-[4/3] bg-[radial-gradient(circle_at_top,#133b5d,#071522_60%,#030b17)]">
              {product.image_url ? <img src={product.image_url} alt={`صورة اشتراك ${product.name}`} className="h-full w-full object-cover" /> : <div className="flex h-full flex-col items-center justify-center gap-5 p-8 text-center"><ProductMark category={product.category} name={product.name} large /><strong className="text-2xl font-black text-white">{product.name}</strong></div>}
            </div>
            <div className="p-6 text-right tabular-nums">
              <span className="rounded-lg border border-[#1597ff]/20 bg-[#1597ff]/8 px-4 py-2 text-sm text-[#1597ff]">{categoryLabels[product.category] ?? product.category}</span>
              <CurrencyPrice value={product.price} className="mt-6 block text-5xl font-black text-[#b45309]" />
              <p className="mt-2 text-sm text-[#8fa3bc]">السعر حسب العملة المختارة</p>
              {product.old_price && product.old_price > product.price ? <CurrencyPrice value={product.old_price} className="mt-2 block text-sm text-[#71869f] line-through" /> : null}
              <p className="mt-4 text-xs font-bold text-[#65bdff]">{product.activation_label ?? "تفعيل سريع"} · {(product.sales_count ?? 0).toLocaleString("ar-EG")} عملية بيع</p>
            </div>
          </div>

          <div className="py-3">
            <div className="flex flex-wrap gap-2">
              <span className="rounded-lg bg-white/6 px-3 py-1.5 text-xs text-[#a3b4c9]">{product.type}</span>
              {product.is_vip_membership && (
                <span className="rounded-lg bg-amber-300/10 px-3 py-1.5 text-xs font-bold text-amber-200">VIP</span>
              )}
            </div>
            <h1 className="mt-5 text-4xl font-black text-white sm:text-5xl">{product.name}</h1>
            <p className="mt-6 max-w-[65ch] text-lg leading-8 text-[#98aac1]">{product.description}</p>

            <div className="mt-8 grid gap-3 sm:grid-cols-2">
              <div className="flex items-center gap-3 rounded-xl border border-white/8 bg-white/[.025] p-4">
                <CalendarDays className="size-5 text-[#1597ff]" />
                <div><p className="text-xs text-[#7388a2]">مدة الاشتراك</p><p className="mt-1 font-bold text-white">{product.duration_label}</p></div>
              </div>
              <div className="flex items-center gap-3 rounded-xl border border-white/8 bg-white/[.025] p-4">
                <ShieldCheck className="size-5 text-[#1597ff]" />
                <div><p className="text-xs text-[#7388a2]">الضمان</p><p className="mt-1 font-bold text-white">{product.warranty}</p></div>
              </div>
            </div>

            <div className="mt-8 space-y-3">
              {["متابعة حتى اكتمال التفعيل", "بيانات الطلب محفوظة في حسابك", "إمكانية التجديد بسهولة"].map((item) => (
                <p key={item} className="flex items-center gap-3 text-sm text-[#a3b4ca]"><BadgeCheck className="size-4 text-[#1597ff]" />{item}</p>
              ))}
            </div>

            <div className="mt-9 flex flex-wrap gap-3">
              <PurchasePanel product={product} cashNumber={cashNumber} />
              <Link href="/bundle-builder" className="inline-flex items-center gap-2 rounded-xl border border-white/12 px-6 py-3.5 font-bold text-white hover:border-[#1597ff]/40">
                أضفه إلى باقة
              </Link>
            </div>
            <p className="mt-5 flex items-center gap-2 text-xs text-[#70859e]"><Headphones className="size-4" /> سيراجع فريق المهندس طلبك ويتواصل معك لإتمام التفعيل.</p>
          </div>
        </div>
      </section>
      <SiteFooter />
    </main>
  );
}
