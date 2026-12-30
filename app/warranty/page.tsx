import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, CheckCircle2, RefreshCw, ShieldCheck } from "lucide-react";
import { Navbar } from "@/components/navbar";
import { SiteFooter } from "@/components/site-footer";
import { getStoreSettings } from "@/lib/store-settings";

export const metadata: Metadata = {
  title: "سياسة الضمان والاستبدال | المهندس",
  description: "تفاصيل الضمان والاستبدال لاشتراكات منصة المهندس الرقمية.",
};

export default async function WarrantyPage() {
  const settings = await getStoreSettings();

  return (
    <main className="min-h-screen">
      <Navbar />
      <section className="site-container max-w-4xl py-10 md:py-14">
        <Link href="/" className="inline-flex items-center gap-2 text-sm font-bold text-slate-600 hover:text-[#075fa9] dark:text-slate-300 dark:hover:text-[#7dd3fc]">
          <ArrowRight className="size-4" aria-hidden="true" /> العودة للرئيسية
        </Link>

        <header className="mt-5 border-b border-slate-200 pb-6 dark:border-slate-800">
          <p className="inline-flex items-center gap-2 text-sm font-extrabold text-[#075fa9] dark:text-[#68c4ff]">
            <ShieldCheck className="size-4" aria-hidden="true" /> التزام واضح
          </p>
          <h1 className="mt-2 text-3xl font-black text-slate-900 dark:text-white sm:text-4xl">
            سياسة الضمان والاستبدال
          </h1>
          <p className="mt-3 text-base leading-7 text-slate-600 dark:text-slate-300">
            كل اشتراك في متجر المهندس موضح معه مدة الاشتراك ومدة الضمان بوضوح قبل إتمام الطلب.
          </p>
        </header>

        <div className="mt-8 space-y-6 text-slate-700 dark:text-slate-200">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#0b1f31]">
            <h2 className="flex items-center gap-2 text-xl font-extrabold text-slate-900 dark:text-white">
              <CheckCircle2 className="size-5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
              ماذا يشمل الضمان؟
            </h2>
            <ul className="mt-4 list-inside list-disc space-y-2.5 text-sm leading-7">
              <li>تفعيل الاشتراك خلال 15–30 دقيقة أثناء مواعيد العمل الرسمية (من 10 صباحاً حتى 2 فجراً بتوقيت القاهرة – يومياً).</li>
              <li>معالجة أي انقطاع أو خلل في الوصول لا يكون سببه مخالفة شروط استخدام الحساب.</li>
              <li>استبدال الحساب أو إعادة التفعيل في حال تعذر إصلاح المشكلة الفنية خلال فترة الضمان المكتوبة في صفحة المنتج.</li>
            </ul>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#0b1f31]">
            <h2 className="flex items-center gap-2 text-xl font-extrabold text-slate-900 dark:text-white">
              <RefreshCw className="size-5 text-[#075fa9] dark:text-[#68c4ff]" aria-hidden="true" />
              حالات الاستثناء
            </h2>
            <ul className="mt-4 list-inside list-disc space-y-2.5 text-sm leading-7">
              <li>تغيير كلمة المرور أو البريد الإلكتروني أو مشاركة بيانات الحسابات المشتركة مع طرف آخر.</li>
              <li>انتهاء مدة الضمان الموضحة في صفحة الاشتراك قبل الإبلاغ عن المشكلة.</li>
              <li>الطلبات التي تم تفعيلها واستخدامها بنجاح لا تُسترد نقدياً بعد التسليم إلا إذا تعذر الاستبدال أو الإصلاح من طرفنا.</li>
            </ul>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-sky-200 bg-sky-50 p-6 dark:border-sky-900 dark:bg-sky-950/40">
            <div>
              <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">تحتاج مساعدة في ضمان اشتراكك؟</h2>
              <p className="mt-1 text-sm text-slate-700 dark:text-slate-300">
                تواصل مع فريق الدعم مباشرة وأرفق رقم الطلب أو بريد حسابك.
              </p>
            </div>
            <a
              href={settings.whatsapp_url}
              target="_blank"
              rel="noreferrer"
              className="keep-white inline-flex min-h-11 items-center justify-center rounded-xl bg-[#075fa9] px-5 text-sm font-extrabold text-white transition hover:bg-[#0c79d8]"
            >
              تواصل عبر واتساب
            </a>
          </div>
        </div>
      </section>
      <SiteFooter />
    </main>
  );
}
