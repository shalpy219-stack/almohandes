import Link from "next/link";
import { ArrowRight, ShieldCheck } from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { getStoreSettings } from "@/lib/store-settings";
import { LoginForm } from "./login-form";

export const dynamic = "force-dynamic";

export default async function LoginPage({
  searchParams,
}: {
  searchParams?: { next?: string; error?: string };
}) {
  const [configured, settings] = await Promise.all([
    Promise.resolve(isSupabaseConfigured()),
    getStoreSettings(),
  ]);
  const requested = searchParams?.next;
  const redirectTo =
    requested?.startsWith("/") && !requested.startsWith("//") ? requested : "/dashboard";
  const initialMessage =
    searchParams?.error === "google_auth_failed"
      ? "لم يكتمل تسجيل الدخول بحساب Google. حاول مرة أخرى، وتأكد من اختيار الحساب الصحيح."
      : "";

  return (
    <main className="relative flex min-h-dvh flex-col overflow-x-clip bg-slate-50 text-slate-900 dark:bg-[#020814] dark:text-slate-100">
      <header className="site-container relative z-10 flex w-full items-center justify-between py-5">
        <BrandLogo href="/" ariaLabel="المهندس - العودة للرئيسية" />
        <Link
          href="/"
          className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-bold text-slate-800 transition hover:border-[#075fa9] hover:text-[#075fa9] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-sky-400 dark:hover:text-white"
        >
          <ArrowRight className="size-4" aria-hidden="true" />
          العودة للرئيسية
        </Link>
      </header>

      <section className="site-container relative z-10 flex w-full flex-1 items-center justify-center py-6 sm:py-10">
        <div className="w-full max-w-[29rem]">
          <div className="mb-6 text-center">
            <p className="mb-1.5 text-sm font-extrabold text-[#075fa9] dark:text-[#68c4ff]">
              مرحبًا بعودتك
            </p>
            <h1 className="text-3xl font-black text-slate-900 dark:text-white sm:text-4xl">
              تسجيل الدخول
            </h1>
            <p className="mt-2.5 text-sm leading-6 text-slate-600 dark:text-slate-300 sm:text-base">
              ادخل إلى حسابك لإدارة اشتراكاتك ومحفظتك وطلباتك بسهولة.
            </p>
          </div>

          <LoginForm
            configured={configured}
            redirectTo={redirectTo}
            initialMessage={initialMessage}
            whatsappUrl={settings.whatsapp_url}
          />

          <p className="mx-auto mt-5 max-w-sm text-center text-xs leading-6 text-slate-600 dark:text-slate-300 sm:text-sm">
            بمتابعة تسجيل الدخول، أنت توافق على{" "}
            <Link
              href="/terms"
              className="font-bold text-slate-700 underline underline-offset-4 hover:text-[#075fa9] dark:text-slate-200 dark:hover:text-[#7dd3fc]"
            >
              شروط الاستخدام
            </Link>{" "}
            و{" "}
            <Link
              href="/privacy"
              className="font-bold text-slate-700 underline underline-offset-4 hover:text-[#075fa9] dark:text-slate-200 dark:hover:text-[#7dd3fc]"
            >
              سياسة الخصوصية
            </Link>
            .
          </p>
        </div>
      </section>

      <footer className="on-dark relative z-10 border-t border-slate-800 bg-slate-900">
        <div className="site-container flex min-h-14 flex-wrap items-center justify-between gap-3 py-3 text-xs sm:text-sm">
          <span className="flex items-center gap-2 font-bold text-slate-200">
            <ShieldCheck className="size-4 text-[#68c4ff]" aria-hidden="true" />
            تسجيل آمن ومحمي
          </span>
          <span className="text-slate-200">© 2026 المهندس للاشتراكات الرقمية</span>
        </div>
      </footer>
    </main>
  );
}
