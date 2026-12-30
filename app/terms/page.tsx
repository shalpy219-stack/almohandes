import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, FileText } from "lucide-react";
import { Navbar } from "@/components/navbar";
import { SiteFooter } from "@/components/site-footer";

export const metadata: Metadata = {
  title: "الشروط والأحكام | المهندس",
  description: "شروط استخدام منصة المهندس للاشتراكات الرقمية.",
};

export default function TermsPage() {
  return (
    <main className="min-h-screen">
      <Navbar />
      <section className="site-container max-w-4xl py-10 md:py-14">
        <Link href="/" className="inline-flex items-center gap-2 text-sm font-bold text-slate-600 hover:text-[#075fa9] dark:text-slate-300 dark:hover:text-[#7dd3fc]">
          <ArrowRight className="size-4" aria-hidden="true" /> العودة للرئيسية
        </Link>

        <header className="mt-5 border-b border-slate-200 pb-6 dark:border-slate-800">
          <p className="inline-flex items-center gap-2 text-sm font-extrabold text-[#075fa9] dark:text-[#68c4ff]">
            <FileText className="size-4" aria-hidden="true" /> اتفاقية الاستخدام
          </p>
          <h1 className="mt-2 text-3xl font-black text-slate-900 dark:text-white sm:text-4xl">الشروط والأحكام</h1>
          <p className="mt-3 text-base leading-7 text-slate-600 dark:text-slate-300">
            باستخدامك لمنصة المهندس وإتمام أي طلب، فإنك توافق على الشروط المبسطة التالية.
          </p>
        </header>

        <div className="mt-8 space-y-5 text-sm leading-7 text-slate-700 dark:text-slate-200">
          <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#0b1f31]">
            <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">1. الطلب والتفعيل</h2>
            <p className="mt-2">
              يتم مراجعة الطلبات بعد تأكيد الدفع عبر فودافون كاش أو إنستاباي أو محفظة المهندس. وقت التفعيل المتوقع هو 15–30 دقيقة يومياً من 10 صباحاً حتى 2 فجراً بتوقيت القاهرة.
            </p>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#0b1f31]">
            <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">2. نوع الحساب وقواعد الاستخدام</h2>
            <p className="mt-2">
              يلتزم المستخدم بقواعد نوع الاشتراك الموضح في صفحة المنتج (حساب مشترك أو خاص أو مفتاح أصلي). يُمنع تعديل بيانات الحسابات المشتركة أو إعادة بيعها أو مشاركتها خارج الاستخدام الشخصي.
            </p>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#0b1f31]">
            <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">3. الأسعار والعملات</h2>
            <p className="mt-2">
              الأسعار الأساسية للمتجر بالجنيه المصري. عند التبديل لعملة أخرى يتم عرض السعر التقديري حسب سعر الصرف المعتمد في المتجر.
            </p>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#0b1f31]">
            <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">4. الضمان والدعم</h2>
            <p className="mt-2">
              تخضع جميع عمليات الإصلاح والاستبدال لما هو موضح في{" "}
              <Link href="/warranty" className="font-bold text-[#075fa9] underline dark:text-[#7dd3fc]">
                سياسة الضمان والاستبدال
              </Link>
              .
            </p>
          </section>
        </div>
      </section>
      <SiteFooter />
    </main>
  );
}
