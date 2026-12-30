import Link from "next/link";
import { ArrowLeft, ChevronDown, Clock3, CreditCard, ShieldCheck, Wallet } from "lucide-react";
import { Navbar } from "@/components/navbar";
import { SiteFooter } from "@/components/site-footer";
import { TrustMetrics } from "@/components/trust-metrics";
import { getHomeMarketingData, getProducts } from "@/lib/data";

export const dynamic = "force-dynamic";

const steps = [
  {
    step: "1",
    title: "اختر اشتراكك أو صمم باقتك",
    description: "استعرض الخطط والمدد بوضوح، أو اجمع عدة خدمات في باقة مخصصة ووفر حتى 15٪.",
  },
  {
    step: "2",
    title: "أكّد الدفع بالطريقة المناسبة",
    description: "ادفع عبر فودافون كاش أو إنستاباي أو محفظة المهندس مع رفع لقطة التحويل لتسريع المراجعة.",
  },
  {
    step: "3",
    title: "استلم التفعيل خلال دقائق",
    description: "يؤكد فريقنا الطلب ويرسل لك بيانات الدخول خلال 15–30 دقيقة من 10 صباحاً حتى 2 فجراً.",
  },
];

const faqs = [
  {
    q: "كم يستغرق تفعيل الاشتراك بعد الدفع؟",
    a: "يتم التفعيل خلال 15 إلى 30 دقيقة أثناء مواعيد العمل الرسمية (من 10 صباحاً حتى 2 فجراً بتوقيت القاهرة – يومياً).",
  },
  {
    q: "ما الفرق بين الحساب المشترك والحساب الخاص؟",
    a: "الحساب الخاص مخصص لك وحدك بسعر أعلى وخصوصية كاملة، بينما الحساب المشترك اقتصادي مع قواعد استخدام واضحة لضمان استقرار الخدمة للجميع.",
  },
  {
    q: "كيف أجدد اشتراكي عند انتهاء المدة؟",
    a: "يمكنك متابعة تواريخ انتهاء اشتراكاتك من لوحة حسابك (/dashboard) والضغط على زر التجديد المباشر عبر واتساب.",
  },
  {
    q: "ماذا أفعل إذا واجهت مشكلة فنية في الحساب؟",
    a: "تواصل فورًا مع فريق الدعم عبر واتساب أو تليجرام أو نظام التذاكر داخل حسابك، وسنقوم بالإصلاح أو الاستبدال طوال فترة الضمان.",
  },
];

export default async function WhyUsPage() {
  const products = await getProducts();
  const marketing = await getHomeMarketingData(products);

  return (
    <main className="min-h-screen overflow-x-clip">
      <Navbar products={products} />

      <section className="border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-[#061222]">
        <div className="site-container py-8 md:py-10">
          <p className="text-xs font-extrabold text-[#075fa9] dark:text-[#68c4ff]">دليل الثقة</p>
          <h1 className="mt-1 text-3xl font-black text-slate-900 dark:text-white sm:text-4xl">
            لماذا المهندس؟
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-7 text-slate-600 dark:text-slate-300 sm:text-base">
            تفعيل سريع خلال دقائق، طرق دفع مصرية محلية، وضمان ودعم مباشر باللغة العربية قبل الشراء وبعده.
          </p>
        </div>
      </section>

      <TrustMetrics {...marketing.metrics} />

      {/* 3 steps */}
      <section className="site-container py-10 md:py-12">
        <h2 className="text-2xl font-black text-slate-900 dark:text-white">
          كيف تطلب وتستلم اشتراكك؟
        </h2>
        <div className="mt-6 grid gap-4 md:grid-cols-3">
          {steps.map((item) => (
            <div
              key={item.step}
              className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#0b1f31]"
            >
              <span className="keep-white grid size-9 place-items-center rounded-xl bg-[#075fa9] text-sm font-black text-white">
                {item.step}
              </span>
              <h3 className="mt-4 text-base font-extrabold text-slate-900 dark:text-white">
                {item.title}
              </h3>
              <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">
                {item.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Payments & Warranty */}
      <section className="site-container grid gap-6 pb-10 md:grid-cols-2 md:pb-12">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#0b1f31]">
          <h2 className="flex items-center gap-2 text-xl font-black text-slate-900 dark:text-white">
            <CreditCard className="size-5 text-[#075fa9] dark:text-[#68c4ff]" aria-hidden="true" />
            طرق الدفع المتاحة
          </h2>
          <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">
            اختر طريقة الدفع الأسهل لك بدون الحاجة لبطاقات دولية:
          </p>
          <div className="mt-4 space-y-2.5">
            <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm dark:border-slate-700 dark:bg-slate-900/60">
              <strong className="text-slate-900 dark:text-white">فودافون كاش</strong>
              <span className="text-xs font-bold text-slate-600 dark:text-slate-300">تحويل فوري + لقطة إثبات</span>
            </div>
            <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm dark:border-slate-700 dark:bg-slate-900/60">
              <strong className="text-slate-900 dark:text-white">إنستاباي (InstaPay)</strong>
              <span className="text-xs font-bold text-slate-600 dark:text-slate-300">عبر الدعم المباشر</span>
            </div>
            <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm dark:border-slate-700 dark:bg-slate-900/60">
              <strong className="inline-flex items-center gap-1.5 text-slate-900 dark:text-white">
                <Wallet className="size-4 text-[#075fa9] dark:text-[#68c4ff]" aria-hidden="true" /> محفظة المهندس
              </strong>
              <span className="text-xs font-bold text-slate-600 dark:text-slate-300">شراء فوري من الرصيد</span>
            </div>
          </div>
        </div>

        <div className="flex flex-col rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#0b1f31]">
          <h2 className="flex items-center gap-2 text-xl font-black text-slate-900 dark:text-white">
            <ShieldCheck className="size-5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
            سياسة الضمان والاستبدال
          </h2>
          <p className="mt-3 text-sm leading-7 text-slate-700 dark:text-slate-300">
            كل اشتراك يحمل مدة ضمان محددة وواضحة قبل إتمام الطلب. عند حدوث أي انقطاع أو خلل فني غير ناتج عن مخالفة شروط الحساب، نلتزم بالإصلاح أو الاستبدال خلال فترة الضمان.
          </p>
          <p className="mt-3 flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-200">
            <Clock3 className="size-4 text-[#075fa9] dark:text-[#68c4ff]" aria-hidden="true" />
            مواعيد الدعم: من 10 صباحاً حتى 2 فجراً بتوقيت القاهرة – يومياً
          </p>
          <Link
            href="/warranty"
            className="mt-auto inline-flex min-h-11 w-fit items-center gap-1.5 pt-4 text-sm font-extrabold text-[#075fa9] hover:underline dark:text-[#7dd3fc]"
          >
            اطلع على تفاصيل سياسة الضمان <ArrowLeft className="size-4" aria-hidden="true" />
          </Link>
        </div>
      </section>

      {/* FAQ Accordion */}
      <section className="site-container pb-14">
        <h2 className="text-2xl font-black text-slate-900 dark:text-white">الأسئلة الشائعة</h2>
        <div className="mt-5 space-y-3">
          {faqs.map((item) => (
            <details
              key={item.q}
              className="group rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#0b1f31]"
            >
              <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 text-sm font-extrabold text-slate-900 dark:text-white sm:text-base">
                <span>{item.q}</span>
                <ChevronDown
                  className="size-4 shrink-0 text-slate-500 transition group-open:rotate-180 dark:text-slate-300"
                  aria-hidden="true"
                />
              </summary>
              <div className="border-t border-slate-100 px-5 py-4 text-sm leading-7 text-slate-700 dark:border-slate-800 dark:text-slate-300">
                {item.a}
              </div>
            </details>
          ))}
        </div>
      </section>

      <SiteFooter />
    </main>
  );
}
