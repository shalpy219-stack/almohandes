"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Boxes,
  Clock3,
  Coins,
  Grid2X2,
  Heart,
  Home,
  LayoutDashboard,
  LogIn,
  Menu,
  Moon,
  ShieldCheck,
  Sparkles,
  Sun,
  Wallet,
  X,
} from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";
import { useWishlist } from "@/components/commerce-context";
import { useCurrency } from "@/components/currency-context";
import { LogoutButton } from "@/components/logout-button";
import { CurrencyPrice } from "@/components/currency-price";
import { TelegramIcon, WhatsAppIcon } from "@/components/social-icons";
import type { CurrencyCode, StoreSettings } from "@/lib/store-settings";

type MobileNavDrawerProps = {
  settings: StoreSettings;
  viewerSummary: {
    signedIn: boolean;
    firstName?: string | null;
    isAdmin?: boolean;
    walletBalance?: number;
  };
};

const navLinks = [
  { href: "/", label: "الرئيسية", icon: Home },
  { href: "/subscriptions", label: "الاشتراكات", icon: Grid2X2 },
  { href: "/bundles", label: "الباقات", icon: Boxes },
  { href: "/bundle-builder", label: "صمم باقتك", icon: Sparkles },
  { href: "/why-us", label: "لماذا المهندس؟", icon: ShieldCheck },
] as const;

const currencyOptions: { code: CurrencyCode; label: string }[] = [
  { code: "EGP", label: "جنيه مصري (EGP)" },
  { code: "SAR", label: "ريال سعودي (SAR)" },
  { code: "AED", label: "درهم إماراتي (AED)" },
  { code: "KWD", label: "دينار كويتي (KWD)" },
  { code: "USD", label: "دولار أمريكي (USD)" },
];

export function MobileNavDrawer({ settings, viewerSummary }: MobileNavDrawerProps) {
  const pathname = usePathname();
  const wishlist = useWishlist();
  const { currency, setCurrency } = useCurrency();
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [theme, setTheme] = useState<"light" | "dark">("light");

  useEffect(() => {
    setMounted(true);
    setTheme(document.documentElement.dataset.theme === "dark" ? "dark" : "light");
  }, []);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    setTheme(document.documentElement.dataset.theme === "dark" ? "dark" : "light");
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  function toggleTheme() {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    document.documentElement.classList.toggle("dark", next === "dark");
    document.documentElement.classList.toggle("light", next === "light");
    document.documentElement.dataset.theme = next;
    document.documentElement.style.colorScheme = next;
    try {
      localStorage.setItem("al-mohandes-theme", next);
    } catch {
      // ignore storage errors
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="فتح قائمة التنقل"
        aria-expanded={open}
        className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-xl border border-slate-300 bg-white text-slate-900 transition hover:border-[#075fa9] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
      >
        <Menu className="size-5" aria-hidden="true" />
      </button>

      {mounted &&
        open &&
        createPortal(
          <div
            className="fixed inset-0 z-[160] flex bg-slate-950/55 backdrop-blur-[2px] lg:hidden"
            role="presentation"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) setOpen(false);
            }}
          >
            <aside
              role="dialog"
              aria-modal="true"
              aria-label="قائمة التنقل"
              className="flex h-full w-[min(86vw,21rem)] max-w-full flex-col border-e border-slate-200 bg-white text-slate-900 shadow-2xl dark:border-slate-800 dark:bg-[#0b1220] dark:text-slate-100"
            >
              {/* Drawer Header */}
              <div className="flex min-h-14 items-center justify-between gap-2 border-b border-slate-200 px-3.5 py-2 dark:border-slate-800">
                <BrandLogo href="/" hideSubtitleOnMobile ariaLabel="المهندس - الرئيسية" />
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="إغلاق القائمة"
                  className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-xl border border-slate-200 bg-slate-50 text-slate-800 hover:border-[#075fa9] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                >
                  <X className="size-5" aria-hidden="true" />
                </button>
              </div>

              {/* Scrollable Body */}
              <div className="flex-1 overflow-y-auto overscroll-contain px-3.5 py-3">
                <nav aria-label="روابط المتجر" className="space-y-1">
                  {navLinks.map(({ href, label, icon: Icon }) => {
                    const active = pathname === href;
                    return (
                      <Link
                        key={href}
                        href={href}
                        onClick={() => setOpen(false)}
                        className={`flex min-h-11 items-center gap-3 rounded-xl px-3.5 text-sm font-bold transition ${
                          active
                            ? "bg-sky-50 text-[#075fa9] dark:bg-sky-500/15 dark:text-[#7dd3fc]"
                            : "text-slate-800 hover:bg-slate-100 dark:text-slate-100 dark:hover:bg-slate-800/80"
                        }`}
                      >
                        <Icon className="size-4 shrink-0" aria-hidden="true" />
                        <span>{label}</span>
                      </Link>
                    );
                  })}

                  <button
                    type="button"
                    onClick={() => {
                      setOpen(false);
                      wishlist.openWishlist();
                    }}
                    className="flex min-h-11 w-full cursor-pointer items-center justify-between gap-3 rounded-xl px-3.5 text-sm font-bold text-slate-800 transition hover:bg-slate-100 dark:text-slate-100 dark:hover:bg-slate-800/80"
                  >
                    <span className="flex items-center gap-3">
                      <Heart className="size-4 shrink-0 text-rose-500" aria-hidden="true" />
                      <span>المفضلة</span>
                    </span>
                    {wishlist.ids.length > 0 && (
                      <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-full bg-rose-600 px-2 text-xs font-extrabold text-white">
                        {wishlist.ids.length}
                      </span>
                    )}
                  </button>
                </nav>

                {/* Account Section */}
                <div className="mt-4 border-t border-slate-200 pt-4 dark:border-slate-800">
                  {viewerSummary.signedIn ? (
                    <div className="space-y-1.5">
                      <div className="flex min-h-11 items-center justify-between rounded-xl bg-slate-100 px-3.5 text-xs font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                        <span className="inline-flex items-center gap-2">
                          <Wallet className="size-4 text-[#075fa9] dark:text-[#68c4ff]" aria-hidden="true" />
                          رصيد المحفظة
                        </span>
                        <CurrencyPrice
                          value={Number(viewerSummary.walletBalance ?? 0)}
                          className="text-sm font-black text-[#075fa9] dark:text-[#7dd3fc]"
                        />
                      </div>
                      <Link
                        href="/dashboard"
                        onClick={() => setOpen(false)}
                        className="flex min-h-11 items-center gap-3 rounded-xl px-3.5 text-sm font-bold text-slate-800 hover:bg-slate-100 dark:text-slate-100 dark:hover:bg-slate-800"
                      >
                        <LayoutDashboard className="size-4 shrink-0" aria-hidden="true" />
                        <span>لوحة حسابي</span>
                      </Link>
                      {viewerSummary.isAdmin && (
                        <Link
                          href="/admin"
                          onClick={() => setOpen(false)}
                          className="flex min-h-11 items-center gap-3 rounded-xl px-3.5 text-sm font-bold text-slate-800 hover:bg-slate-100 dark:text-slate-100 dark:hover:bg-slate-800"
                        >
                          <ShieldCheck className="size-4 shrink-0" aria-hidden="true" />
                          <span>لوحة الإدارة</span>
                        </Link>
                      )}
                      <div className="pt-1 [&>button]:min-h-11">
                        <LogoutButton fullWidth />
                      </div>
                    </div>
                  ) : (
                    <Link
                      href="/login"
                      onClick={() => setOpen(false)}
                      className="keep-white flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#075fa9] px-4 text-sm font-extrabold text-white transition hover:bg-[#0c79d8]"
                    >
                      <LogIn className="size-4" aria-hidden="true" />
                      <span>تسجيل الدخول / حساب جديد</span>
                    </Link>
                  )}
                </div>

                {/* Preferences: Currency & Theme */}
                <div className="mt-4 space-y-2.5 border-t border-slate-200 pt-4 dark:border-slate-800">
                  <label className="block">
                    <span className="mb-1.5 flex items-center gap-1.5 text-xs font-extrabold text-slate-600 dark:text-slate-300">
                      <Coins className="size-3.5 text-[#075fa9] dark:text-[#68c4ff]" aria-hidden="true" />
                      العملة المعروضة
                    </span>
                    <select
                      aria-label="اختيار العملة"
                      value={currency}
                      onChange={(event) => setCurrency(event.target.value as CurrencyCode)}
                      className="field-surface h-11 min-h-11 w-full rounded-xl border px-3 text-sm font-bold"
                    >
                      {currencyOptions.map((item) => (
                        <option key={item.code} value={item.code}>
                          {item.label}
                        </option>
                      ))}
                    </select>
                  </label>

                  <button
                    type="button"
                    onClick={toggleTheme}
                    className="flex min-h-11 w-full cursor-pointer items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm font-bold text-slate-800 transition hover:border-[#075fa9] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  >
                    <span className="flex items-center gap-2.5">
                      {theme === "dark" ? (
                        <Sun className="size-4 text-amber-400" aria-hidden="true" />
                      ) : (
                        <Moon className="size-4 text-[#075fa9]" aria-hidden="true" />
                      )}
                      <span>{theme === "dark" ? "الوضع الفاتح" : "الوضع الداكن"}</span>
                    </span>
                    <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                      {theme === "dark" ? "داكن" : "فاتح"}
                    </span>
                  </button>
                </div>

                {/* Working Hours & Direct Support */}
                <div className="mt-4 space-y-2.5 border-t border-slate-200 pt-4 dark:border-slate-800">
                  <div className="flex items-start gap-2.5 rounded-xl bg-slate-50 p-3 dark:bg-slate-900/70">
                    <Clock3 className="mt-0.5 size-4 shrink-0 text-[#075fa9] dark:text-[#68c4ff]" aria-hidden="true" />
                    <div className="min-w-0 text-xs leading-5">
                      <strong className="block font-extrabold text-slate-900 dark:text-white">
                        {settings.working_hours_primary || "10 صباحاً – 2 فجراً"}
                      </strong>
                      <span className="text-slate-600 dark:text-slate-300">
                        {settings.working_hours_note || "بتوقيت القاهرة — يومياً"}
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    {settings.whatsapp_enabled && settings.whatsapp_url && (
                      <a
                        href={settings.whatsapp_url}
                        target="_blank"
                        rel="noreferrer"
                        className="keep-white flex min-h-11 items-center justify-center gap-1.5 rounded-xl bg-[#16a34a] px-3 text-xs font-extrabold text-white transition hover:bg-[#15803d]"
                      >
                        <WhatsAppIcon className="size-4" />
                        <span>واتساب</span>
                      </a>
                    )}
                    {settings.telegram_enabled && settings.telegram_url && (
                      <a
                        href={settings.telegram_url}
                        target="_blank"
                        rel="noreferrer"
                        className="keep-white flex min-h-11 items-center justify-center gap-1.5 rounded-xl bg-[#0284c7] px-3 text-xs font-extrabold text-white transition hover:bg-[#0369a1]"
                      >
                        <TelegramIcon className="size-4" />
                        <span>تليجرام</span>
                      </a>
                    )}
                  </div>
                </div>
              </div>
            </aside>
          </div>,
          document.body,
        )}
    </>
  );
}
