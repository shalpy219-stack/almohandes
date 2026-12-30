import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowRight,
  BadgeCheck,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Headphones,
  Layers3,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import { Navbar } from "@/components/navbar";
import { ProductMark } from "@/components/product-mark";
import { SiteFooter } from "@/components/site-footer";
import { getProduct, getProducts } from "@/lib/data";
import { categoryLabels } from "@/lib/products";
import { getServiceKey } from "@/lib/service-brand";
import { getStoreSettings } from "@/lib/store-settings";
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
  const [product, allProducts, settings] = await Promise.all([
    getProduct(params.id),
    getProducts(),
    getStoreSettings(),
  ]);

  if (!product) {
    notFound();
  }

  const cashNumber = process.env.NEXT_PUBLIC_VODAFONE_CASH_NUMBER ?? "01029503746";
  const serviceKey = getServiceKey(product.name, product.category);
  const siblingPlans =
    product.category === "Bundles"
      ? []
      : allProducts
          .filter(
            (item) =>
              item.category !== "Bundles" &&
              getServiceKey(item.name, item.category) === serviceKey,
          )
          .sort((a, b) => a.price - b.price);

  const salesCount = product.sales_count ?? 0;
  const showSalesCount = salesCount >= 10;

  return (
    <main className="min-h-screen w-full max-w-full overflow-x-clip">
      <Navbar products={allProducts} />

      <section className="w-full max-w-7xl mx-auto px-4 py-4 sm:px-6 md:py-10 lg:px-8 lg:py-12">
        <Link
          href="/subscriptions"
          className="inline-flex min-h-11 items-center gap-2 text-sm font-bold text-slate-600 transition hover:text-[#075fa9] dark:text-slate-300 dark:hover:text-[#7dd3fc]"
        >
          <ArrowRight className="size-4 shrink-0" aria-hidden="true" /> العودة إلى الاشتراكات
        </Link>

        {/* Responsive grid: compact mobile above-the-fold stack, preserved desktop 2-column layout */}
        <div className="mt-3 grid grid-cols-1 items-start gap-4 lg:mt-6 lg:grid-cols-[0.82fr_1.18fr] lg:gap-8">
          {/* Desktop Visual & Price Summary Column (hidden on < lg so mobile stays compact) */}
          <div className="hidden min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-[#0b1f31] lg:block lg:col-start-1 lg:row-start-1">
            <div className="on-dark relative overflow-hidden bg-[linear-gradient(145deg,#0c2848_0%,#07162a_65%,#040c18_100%)] px-6 py-8">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(56,189,248,0.22),transparent_60%)]"
              />
              {product.image_url ? (
                <img
                  src={product.image_url}
                  alt={`صورة اشتراك ${product.name}`}
                  className="relative mx-auto max-h-56 w-full rounded-xl object-contain"
                />
              ) : (
                <div className="relative flex flex-col items-center justify-center gap-4 text-center">
                  <ProductMark category={product.category} name={product.name} large />
                  <div>
                    <strong className="block text-2xl font-black text-white sm:text-[1.7rem]">
                      {product.name}
                    </strong>
                    <span className="mt-1.5 inline-flex items-center rounded-full border border-sky-400/35 bg-sky-400/15 px-3 py-1 text-xs font-bold text-sky-100">
                      {product.type} • {product.duration_label}
                    </span>
                  </div>
                </div>
              )}
            </div>

            <div className="p-6 text-right tabular-nums">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center rounded-lg border border-sky-200 bg-sky-50 px-3 py-1.5 text-xs font-extrabold text-sky-800 dark:border-sky-500/30 dark:bg-sky-500/15 dark:text-sky-200">
                  {categoryLabels[product.category] ?? product.category}
                </span>
                {product.is_vip_membership && (
                  <span className="inline-flex items-center rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-extrabold text-amber-900 dark:border-amber-400/30 dark:bg-amber-400/15 dark:text-amber-200">
                    عضوية VIP
                  </span>
                )}
              </div>

              <div className="mt-5 flex flex-wrap items-baseline gap-3">
                <CurrencyPrice
                  value={product.price}
                  className="text-4xl font-black text-slate-900 dark:text-amber-300"
                />
                {product.old_price && product.old_price > product.price ? (
                  <CurrencyPrice
                    value={product.old_price}
                    className="text-base font-semibold text-slate-500 line-through dark:text-slate-400"
                  />
                ) : null}
              </div>
              <p className="mt-1.5 text-xs font-medium text-slate-600 dark:text-slate-300">
                السعر معروض حسب العملة المختارة من الشريط العلوي
              </p>

              <div className="mt-5 space-y-2 border-t border-slate-200 pt-4 text-xs font-bold text-slate-700 dark:border-slate-700 dark:text-slate-200">
                <p className="flex items-center gap-2">
                  <Clock3 className="size-4 shrink-0 text-[#075fa9] dark:text-[#68c4ff]" aria-hidden="true" />
                  تفعيل سريع خلال 15–30 دقيقة أثناء مواعيد العمل
                </p>
                <p className="flex items-center gap-2">
                  <ShieldCheck className="size-4 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                  {showSalesCount
                    ? `ضمان كامل طوال المدة · ${salesCount.toLocaleString("ar-EG")} عملية شراء`
                    : "ضمان كامل طوال المدة الموضحة في الخطة"}
                </p>
              </div>
            </div>
          </div>

          {/* Main Details & Purchase Card: single H1, single PurchasePanel, compact mobile order */}
          <div className="flex min-w-0 flex-col rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-[#0b1f31] sm:p-6 lg:col-start-2 lg:row-start-1 lg:p-8">
            {/* Header + Mobile Price Strip */}
            <div className="flex min-w-0 items-center gap-3.5 lg:block">
              {/* Compact mobile icon */}
              <span className="size-16 shrink-0 overflow-hidden rounded-2xl border border-slate-200 bg-[#07121f] lg:hidden">
                {product.image_url ? (
                  <img
                    src={product.image_url}
                    alt={`صورة اشتراك ${product.name}`}
                    className="size-full object-contain p-1.5"
                  />
                ) : (
                  <span className="grid size-full place-items-center [&>span]:size-full [&>span]:rounded-2xl [&>span]:border-0 [&>span]:shadow-none">
                    <ProductMark category={product.category} name={product.name} />
                  </span>
                )}
              </span>

              <div className="min-w-0 flex-1">
                <h1 className="text-xl font-black leading-snug text-slate-900 dark:text-white sm:text-3xl lg:text-4xl">
                  {product.name}
                </h1>
                <div className="mt-1.5 flex flex-wrap items-center gap-1.5 lg:hidden">
                  <span className="inline-flex items-center rounded-md border border-sky-200 bg-sky-50 px-2 py-0.5 text-[11px] font-extrabold text-sky-900 dark:border-sky-500/30 dark:bg-sky-500/15 dark:text-sky-200">
                    {product.type} • {product.duration_label}
                  </span>
                  <span className="inline-flex items-center rounded-md border border-slate-200 bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
                    {categoryLabels[product.category] ?? product.category}
                  </span>
                  {product.is_vip_membership && (
                    <span className="inline-flex items-center rounded-md border border-amber-300 bg-amber-50 px-2 py-0.5 text-[11px] font-extrabold text-amber-900 dark:border-amber-400/30 dark:bg-amber-400/15 dark:text-amber-200">
                      عضوية VIP
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Mobile high-contrast Price Strip immediately above CTAs */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 tabular-nums dark:border-slate-700 dark:bg-slate-900/70 lg:hidden">
              <div className="flex flex-wrap items-baseline gap-2.5">
                <CurrencyPrice
                  value={product.price}
                  className="text-2xl font-black text-[#075fa9] dark:text-amber-300"
                />
                {product.old_price && product.old_price > product.price ? (
                  <CurrencyPrice
                    value={product.old_price}
                    className="text-sm font-semibold text-slate-500 line-through dark:text-slate-400"
                  />
                ) : null}
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 dark:text-emerald-400">
                <ShieldCheck className="size-3.5 shrink-0" aria-hidden="true" />
                ضمان {product.warranty}
              </span>
            </div>

            {/* Desktop description directly under H1 */}
            <p className="order-5 mt-5 max-w-[65ch] text-sm leading-7 text-slate-700 dark:text-slate-300 sm:text-base lg:order-none lg:mt-4">
              {product.description}
            </p>

            {/* Sibling plan switcher */}
            {siblingPlans.length > 1 && (
              <div className="order-2 mt-4 lg:order-none lg:mt-6">
                <p className="mb-2 flex items-center gap-1.5 text-xs font-extrabold text-slate-700 dark:text-slate-200">
                  <Layers3 className="size-4 shrink-0 text-[#075fa9] dark:text-[#68c4ff]" aria-hidden="true" />
                  اختر الخطة المناسبة ({siblingPlans.length} خيارات متاحة)
                </p>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 sm:gap-2.5">
                  {siblingPlans.map((plan) => {
                    const active = plan.id === product.id;
                    return (
                      <Link
                        key={plan.id}
                        href={`/products/${encodeURIComponent(plan.slug)}`}
                        aria-current={active ? "page" : undefined}
                        className={`flex min-h-12 items-center justify-between gap-3 rounded-xl border p-3 transition sm:p-3.5 ${
                          active
                            ? "border-[#075fa9] bg-sky-50 text-slate-900 ring-1 ring-[#075fa9] dark:border-[#38bdf8] dark:bg-sky-950/60 dark:text-white dark:ring-[#38bdf8]"
                            : "border-slate-200 bg-slate-50 text-slate-800 hover:border-[#075fa9]/60 dark:border-slate-700 dark:bg-slate-900/50 dark:text-slate-200 dark:hover:border-sky-400/50"
                        }`}
                      >
                        <span className="min-w-0">
                          <strong className="block truncate text-sm font-extrabold">{plan.type}</strong>
                          <small className="block truncate text-xs text-slate-600 dark:text-slate-300">
                            {plan.duration_label}
                          </small>
                        </span>
                        <CurrencyPrice
                          value={plan.price}
                          className="shrink-0 whitespace-nowrap text-sm font-black text-[#075fa9] dark:text-[#7dd3fc]"
                        />
                      </Link>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Primary CTAs — high above the fold on mobile, below specs on desktop */}
            <div className="order-3 lg:order-5">
              <PurchasePanel product={product} cashNumber={cashNumber} />
            </div>

            {/* Specs grid */}
            <div className="order-4 mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-3 sm:gap-3 lg:order-4 lg:mt-6">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-700 dark:bg-slate-900/60 sm:p-4">
                <p className="flex items-center gap-1.5 text-xs font-bold text-slate-600 dark:text-slate-300">
                  <CalendarDays className="size-4 shrink-0 text-[#075fa9] dark:text-[#68c4ff]" aria-hidden="true" />
                  مدة الاشتراك
                </p>
                <p className="mt-1 text-sm font-extrabold text-slate-900 dark:text-white">
                  {product.duration_label}
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-700 dark:bg-slate-900/60 sm:p-4">
                <p className="flex items-center gap-1.5 text-xs font-bold text-slate-600 dark:text-slate-300">
                  <UserCheck className="size-4 shrink-0 text-[#075fa9] dark:text-[#68c4ff]" aria-hidden="true" />
                  نوع الحساب
                </p>
                <p className="mt-1 text-sm font-extrabold text-slate-900 dark:text-white">
                  {product.type}
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-700 dark:bg-slate-900/60 sm:p-4">
                <p className="flex items-center gap-1.5 text-xs font-bold text-slate-600 dark:text-slate-300">
                  <ShieldCheck className="size-4 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                  الضمان
                </p>
                <p className="mt-1 text-sm font-extrabold text-slate-900 dark:text-white">
                  {product.warranty}
                </p>
              </div>
            </div>

            <p className="order-6 mt-5 flex items-start gap-2 text-xs font-medium leading-5 text-slate-600 dark:text-slate-300">
              <Headphones className="mt-0.5 size-4 shrink-0 text-[#075fa9] dark:text-[#68c4ff]" aria-hidden="true" />
              <span>
                تفعيل خلال 15–30 دقيقة · دعم مباشر يومياً من 10 صباحاً حتى 2 فجراً بتوقيت القاهرة.
                {showSalesCount ? ` (${salesCount.toLocaleString("ar-EG")} عملية شراء)` : ""}
              </span>
            </p>
          </div>
        </div>

        {/* Below-the-fold trust sections */}
        <div className="mt-6 grid grid-cols-1 gap-4 sm:mt-10 sm:gap-6 lg:grid-cols-3">
          {/* How activation works */}
          <section className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#0b1f31] sm:p-6">
            <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">كيف يتم التفعيل؟</h2>
            <ol className="mt-4 space-y-3 text-sm leading-6 text-slate-700 dark:text-slate-300">
              <li className="flex items-start gap-3">
                <span className="keep-white grid size-6 shrink-0 place-items-center rounded-full bg-[#075fa9] text-xs font-black text-white">
                  1
                </span>
                <span>أضف الاشتراك للسلة أو اطلبه مباشرة عبر فودافون كاش أو المحفظة.</span>
              </li>
              <li className="flex items-start gap-3">
                <span className="keep-white grid size-6 shrink-0 place-items-center rounded-full bg-[#075fa9] text-xs font-black text-white">
                  2
                </span>
                <span>يؤكد فريق المهندس الدفع خلال دقائق ويرسل لك بيانات التفعيل.</span>
              </li>
              <li className="flex items-start gap-3">
                <span className="keep-white grid size-6 shrink-0 place-items-center rounded-full bg-[#075fa9] text-xs font-black text-white">
                  3
                </span>
                <span>تبدأ استخدام الاشتراك فورًا وتبقى بياناته محفوظة في لوحة حسابك.</span>
              </li>
            </ol>
          </section>

          {/* What's included */}
          <section className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#0b1f31] sm:p-6">
            <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">ماذا يشمل الاشتراك؟</h2>
            <ul className="mt-4 space-y-3 text-sm leading-6 text-slate-700 dark:text-slate-300">
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                <span>وصول كامل لمزايا خطة {product.name} ({product.type}).</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                <span>مدة اشتراك واضحة ({product.duration_label}) مع تذكير قبل التجديد.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                <span>متابعة شخصية من فريقنا حتى يعمل الاشتراك بدون أي مشكلة.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                <span>سجل طلب محفوظ داخل حسابك وإمكانية التجديد السريع لاحقًا.</span>
              </li>
            </ul>
          </section>

          {/* Warranty details */}
          <section className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#0b1f31] sm:p-6">
            <h2 className="flex items-center gap-2 text-lg font-extrabold text-slate-900 dark:text-white">
              <BadgeCheck className="size-5 shrink-0 text-[#075fa9] dark:text-[#68c4ff]" aria-hidden="true" />
              تفاصيل الضمان
            </h2>
            <p className="mt-4 text-sm leading-7 text-slate-700 dark:text-slate-300">
              يشمل هذا الاشتراك ضمانًا لمدة <strong className="text-slate-900 dark:text-white">{product.warranty}</strong>{" "}
              ضد أي خلل فني أو انقطاع غير ناتج عن تغيير بيانات الحساب.
            </p>
            <div className="mt-5 flex flex-wrap gap-2.5">
              <Link
                href="/warranty"
                className="inline-flex min-h-11 items-center justify-center rounded-xl border border-slate-300 bg-slate-50 px-4 text-xs font-extrabold text-slate-800 transition hover:border-[#075fa9] hover:text-[#075fa9] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                قراءة سياسة الضمان
              </Link>
              <a
                href={settings.whatsapp_url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-11 items-center justify-center rounded-xl border border-emerald-200 bg-emerald-50 px-4 text-xs font-extrabold text-emerald-800 transition hover:bg-emerald-100 dark:border-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-200"
              >
                استفسر عبر واتساب
              </a>
            </div>
          </section>
        </div>
      </section>

      <SiteFooter />
    </main>
  );
}
