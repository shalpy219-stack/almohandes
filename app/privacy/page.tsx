import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Lock } from "lucide-react";
import { Navbar } from "@/components/navbar";
import { SiteFooter } from "@/components/site-footer";

export const metadata: Metadata = {
  title: "سياسة الخصوصية | المهندس",
  description: "كيف نحافظ على بياناتك في منصة المهندس للاشتراكات الرقمية.",
};

export default function PrivacyPage() {
  return (
    <main className="min-h-screen">
      <Navbar />
      <section className="site-container max-w-4xl py-10 md:py-14">
        <Link href="/" className="inline-flex items-center gap-2 text-sm font-bold text-slate-600 hover:text-[#075fa9] dark:text-slate-300 dark:hover:text-[#7dd3fc]">
          <ArrowRight className="size-4" aria-hidden="true" /> العودة للرئيسية
        </Link>

        <header className="mt-5 border-b border-slate-200 pb-6 dark:border-slate-800">
          <p className="inline-flex items-center gap-2 text-sm font-extrabold text-[#075fa9] dark:text-[#68c4ff]">
            <Lock className="size-4" aria-hidden="true" /> حماية البيانات
          </p>
          <h1 className="mt-2 text-3xl font-black text-slate-900 dark:text-white sm:text-4xl">سياسة الخصوصية</h1>
          <p className="mt-3 text-base leading-7 text-slate-600 dark:text-slate-300">
            نلتزم بحماية بيانات حسابك وطلباتك وعدم مشاركتها مع أي جهة خارجية لأغراض تسويقية.
          </p>
        </header>

        <div className="mt-8 space-y-5 text-sm leading-7 text-slate-700 dark:text-slate-200">
          <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#0b1f31]">
            <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">البيانات التي نجمعها</h2>
            <p className="mt-2">
              الاسم، البريد الإلكتروني أو رقم الهاتف لتسجيل الدخول ومتابعة طلباتك، وصور إثبات التحويل التي ترفعها بنفسك لتأكيد عمليات الدفع.
            </p>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#0b1f31]">
            <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">كيف نستخدم بياناتك؟</h2>
            <p className="mt-2">
              تُستخدم البيانات فقط لإدارة حسابك، تفعيل اشتراكاتك، حفظ رصيد المحفظة، وتقديم الدعم الفني والتنبيه بمواعيد التجديد.
            </p>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#0b1f31]">
            <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">الأمان وإدارة الملفات</h2>
            <p className="mt-2">
              تُحفظ كلمات المرور مشفرة بتجزئة آمنة، وتُخزن إثباتات الدفع في مساحة خاصة لا يمكن الوصول إليها إلا بروابط موقعة ومؤقتة لفريق الإدارة فقط.
            </p>
          </section>
        </div>
      </section>
      <SiteFooter />
    </main>
  );
}
