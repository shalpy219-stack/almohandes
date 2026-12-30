import Link from "next/link";
import { Clock3, ShieldCheck, Wallet } from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";
import { TelegramIcon, WhatsAppIcon } from "@/components/social-icons";
import { getStoreSettings } from "@/lib/store-settings";

export async function SiteFooter() {
  const settings = await getStoreSettings();

  return (
    <footer className="site-footer border-t border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-800 dark:bg-[#071120] dark:text-slate-300">
      <div className="site-container grid gap-8 py-10 sm:grid-cols-2 lg:grid-cols-[1.3fr_0.9fr_1.2fr_0.9fr]">
        {/* Brand column */}
        <div>
          <BrandLogo href="/" ariaLabel="المهندس - الرئيسية" />
          <p className="mt-3 max-w-xs text-sm leading-6 text-slate-600 dark:text-slate-300">
            منصة عربية لشراء وإدارة اشتراكات الذكاء الاصطناعي والتصميم والإنتاجية بضمان واضح ودعم يومي.
          </p>
          <p className="mt-3 inline-flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-200">
            <ShieldCheck className="size-4 text-[#075fa9] dark:text-[#68c4ff]" aria-hidden="true" />
            تفعيل سريع خلال 15–30 دقيقة وضمان كامل طوال المدة
          </p>
        </div>

        {/* Store links */}
        <div>
          <strong className="block text-sm font-extrabold text-slate-900 dark:text-white">المتجر</strong>
          <ul className="mt-3 space-y-2 text-sm">
            <li>
              <Link href="/subscriptions" className="inline-flex min-h-11 items-center text-slate-700 transition hover:text-[#075fa9] dark:text-slate-300 dark:hover:text-[#7dd3fc] sm:min-h-0">
                الاشتراكات
              </Link>
            </li>
            <li>
              <Link href="/bundles" className="inline-flex min-h-11 min-w-11 items-center text-slate-700 transition hover:text-[#075fa9] dark:text-slate-300 dark:hover:text-[#7dd3fc] sm:min-h-0 sm:min-w-0">
                الباقات
              </Link>
            </li>
            <li>
              <Link href="/bundle-builder" className="inline-flex min-h-11 items-center text-slate-700 transition hover:text-[#075fa9] dark:text-slate-300 dark:hover:text-[#7dd3fc] sm:min-h-0">
                صمم باقتك
              </Link>
            </li>
            <li>
              <Link href="/why-us" className="inline-flex min-h-11 items-center text-slate-700 transition hover:text-[#075fa9] dark:text-slate-300 dark:hover:text-[#7dd3fc] sm:min-h-0">
                لماذا المهندس؟
              </Link>
            </li>
          </ul>
        </div>

        {/* Support & Trust */}
        <div>
          <strong className="block text-sm font-extrabold text-slate-900 dark:text-white">الدعم وطرق الدفع</strong>
          <p className="mt-3 flex items-start gap-2 text-sm leading-6 text-slate-700 dark:text-slate-300">
            <Clock3 className="mt-1 size-4 shrink-0 text-[#075fa9] dark:text-[#68c4ff]" aria-hidden="true" />
            <span>من 10 صباحاً حتى 2 فجراً بتوقيت القاهرة – يومياً</span>
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {settings.whatsapp_enabled && settings.whatsapp_url && (
              <a
                href={settings.whatsapp_url}
                target="_blank"
                rel="noreferrer"
                className="keep-white inline-flex min-h-11 items-center gap-1.5 rounded-lg bg-[#16a34a] px-3.5 text-xs font-extrabold text-white transition hover:bg-[#15803d]"
              >
                <WhatsAppIcon className="size-4" /> واتساب
              </a>
            )}
            {settings.telegram_enabled && settings.telegram_url && (
              <a
                href={settings.telegram_url}
                target="_blank"
                rel="noreferrer"
                className="keep-white inline-flex min-h-11 items-center gap-1.5 rounded-lg bg-[#0284c7] px-3.5 text-xs font-extrabold text-white transition hover:bg-[#0369a1]"
              >
                <TelegramIcon className="size-4" /> تليجرام
              </a>
            )}
          </div>
          <div className="mt-4 flex flex-wrap gap-1.5" aria-label="طرق الدفع المتاحة">
            <span className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-bold text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100">
              فودافون كاش
            </span>
            <span className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-bold text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100">
              إنستاباي
            </span>
            <span className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-bold text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100">
              <Wallet className="size-3.5 text-[#075fa9] dark:text-[#68c4ff]" aria-hidden="true" />
              محفظة المهندس
            </span>
          </div>
        </div>

        {/* Legal links */}
        <div>
          <strong className="block text-sm font-extrabold text-slate-900 dark:text-white">السياسات</strong>
          <ul className="mt-3 space-y-2 text-sm">
            <li>
              <Link href="/warranty" className="inline-flex min-h-11 items-center text-slate-700 transition hover:text-[#075fa9] dark:text-slate-300 dark:hover:text-[#7dd3fc] sm:min-h-0">
                سياسة الضمان والاستبدال
              </Link>
            </li>
            <li>
              <Link href="/terms" className="inline-flex min-h-11 items-center text-slate-700 transition hover:text-[#075fa9] dark:text-slate-300 dark:hover:text-[#7dd3fc] sm:min-h-0">
                الشروط والأحكام
              </Link>
            </li>
            <li>
              <Link href="/privacy" className="inline-flex min-h-11 items-center text-slate-700 transition hover:text-[#075fa9] dark:text-slate-300 dark:hover:text-[#7dd3fc] sm:min-h-0">
                سياسة الخصوصية
              </Link>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-slate-200 pb-20 dark:border-slate-800 md:pb-0">
        <div className="site-container flex flex-wrap items-center justify-between gap-2 py-4 text-xs text-slate-600 dark:text-slate-400">
          <p>© 2026 المهندس للاشتراكات الرقمية. جميع الحقوق محفوظة.</p>
          <p>متجر رقمي موثوق · دعم مباشر باللغة العربية</p>
        </div>
      </div>
    </footer>
  );
}
