import Link from "next/link";
import { ChevronDown, Clock3, Grid2X2, LayoutDashboard, LogIn, ShieldCheck, UserCircle2, Wallet } from "lucide-react";
import { isAdminRole } from "@/lib/neon/auth";
import { getProducts, getViewer } from "@/lib/data";
import { getStoreSettings } from "@/lib/store-settings";
import { BrandLogo } from "@/components/brand-logo";
import { LogoutButton } from "@/components/logout-button";
import { MobileNavbarSearch, NavbarSearch } from "@/components/navbar-search";
import { CurrencyPrice } from "@/components/currency-price";
import type { Product } from "@/types/product";
import { PreferencesControls } from "@/components/preferences-controls";
import { CommerceDrawersPortal, CommerceNavActions, MobileCartButton } from "@/components/commerce-drawers";
import { MobileNavDrawer } from "@/components/mobile-nav-drawer";
import { TelegramIcon, WhatsAppIcon } from "@/components/social-icons";

type Viewer = Awaited<ReturnType<typeof getViewer>>;
const categories = [
  ["AI", "ذكاء اصطناعي"],
  ["Design", "تصميم"],
  ["Productivity", "إنتاجية"],
  ["Assets", "أصول رقمية"],
  ["Software", "برامج"],
  ["Security", "حماية"],
  ["Engineering", "هندسة"],
] as const;

export async function Navbar({
  products: suppliedProducts,
  viewer: suppliedViewer,
}: {
  products?: Product[];
  viewer?: Viewer;
} = {}) {
  const [{ user, profile }, products, settings] = await Promise.all([
    suppliedViewer ? Promise.resolve(suppliedViewer) : getViewer(),
    suppliedProducts ? Promise.resolve(suppliedProducts) : getProducts(),
    getStoreSettings(),
  ]);

  const isAdmin = isAdminRole(profile?.role);
  const firstName = profile?.full_name?.split(" ")[0] ?? null;
  const supportLinks = (
    <div className="header-support-links">
      {settings.whatsapp_enabled && settings.whatsapp_url && (
        <a
          className="support-whatsapp"
          href={settings.whatsapp_url}
          target="_blank"
          rel="noreferrer"
          title="تواصل عبر واتساب"
          aria-label="تواصل عبر واتساب"
        >
          <WhatsAppIcon />
        </a>
      )}
      {settings.telegram_enabled && settings.telegram_url && (
        <a
          className="support-telegram"
          href={settings.telegram_url}
          target="_blank"
          rel="noreferrer"
          title="تواصل عبر تليجرام"
          aria-label="تواصل عبر تليجرام"
        >
          <TelegramIcon />
        </a>
      )}
    </div>
  );

  return (
    <nav className="site-navbar commerce-header sticky top-0 z-50 w-full max-w-full">
      {/* Mobile Header (< lg): compact single Row 1 + full-width Row 2 search on inner pages only */}
      <div className="lg:hidden">
        <div className="flex h-14 w-full items-center justify-between gap-2 px-3">
          <BrandLogo href="/" hideSubtitleOnMobile ariaLabel="المهندس - الرئيسية" />

          <div className="flex shrink-0 items-center gap-1.5">
            <MobileCartButton />
            {user ? (
              <Link
                href="/dashboard"
                aria-label="لوحة حسابي"
                title={firstName ?? "حسابي"}
                className="grid size-11 shrink-0 place-items-center rounded-xl border border-slate-300 bg-white text-slate-900 transition hover:border-[#075fa9] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                <UserCircle2 className="size-5" aria-hidden="true" />
              </Link>
            ) : (
              <Link
                href="/login"
                className="inline-flex min-h-11 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-slate-300 bg-white px-3 text-xs font-extrabold text-slate-900 transition hover:border-[#075fa9] hover:text-[#075fa9] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                aria-label="دخول"
              >
                <LogIn className="size-4 shrink-0" aria-hidden="true" />
                <span>دخول</span>
              </Link>
            )}
            <MobileNavDrawer
              settings={settings}
              viewerSummary={{
                signedIn: Boolean(user),
                firstName,
                isAdmin,
                walletBalance: Number(profile?.wallet_balance ?? 0),
              }}
            />
          </div>
        </div>

        <MobileNavbarSearch products={products} />
      </div>

      {/* Desktop Header (>= lg): preserved approved two-tier layout */}
      <div className="hidden lg:block">
        <div className="header-primary site-container">
          <BrandLogo href="/" compactMobile ariaLabel="المهندس - الرئيسية" />
          <NavbarSearch products={products} />
          <div className="header-service-meta">
            {supportLinks}
            {settings.show_working_hours && (
              <div className="working-hours">
                <Clock3 aria-hidden="true" />
                <span>
                  <b>{settings.working_hours_primary}</b>
                  <small>{settings.working_hours_note}</small>
                </span>
              </div>
            )}
          </div>
        </div>

        <div className="header-secondary">
          <div className="site-container header-secondary-inner">
            <div className="header-navigation">
              <details className="category-menu">
                <summary>
                  <Grid2X2 aria-hidden="true" /> كل الأقسام
                </summary>
                <div>
                  {categories.map(([key, label]) => (
                    <Link key={key} href={`/categories/${key}`}>
                      {label}
                    </Link>
                  ))}
                </div>
              </details>

              <div className="header-links">
                <Link href="/">الرئيسية</Link>
                <Link href="/subscriptions">الاشتراكات</Link>
                <Link href="/bundles">الباقات</Link>
                <Link href="/bundle-builder">صمم باقتك</Link>
                <Link href="/why-us">لماذا المهندس؟</Link>
              </div>
            </div>

            <div className="header-utilities">
              <CommerceNavActions products={products} showPortals={false} />
              <PreferencesControls />

              {user ? (
                <details className="account-menu">
                  <summary aria-label="قائمة الحساب">
                    <UserCircle2 className="size-4" aria-hidden="true" />
                    <span className="max-w-24 truncate">{firstName ?? "حسابي"}</span>
                    <ChevronDown className="hidden size-3.5 sm:inline" aria-hidden="true" />
                  </summary>
                  <div>
                    <div className="account-wallet-row">
                      <span className="inline-flex items-center gap-1.5 font-semibold">
                        <Wallet className="size-3.5" aria-hidden="true" /> رصيد المحفظة
                      </span>
                      <CurrencyPrice value={Number(profile?.wallet_balance ?? 0)} />
                    </div>
                    <Link href="/dashboard">
                      <LayoutDashboard className="size-4" aria-hidden="true" /> لوحة حسابي
                    </Link>
                    {isAdmin && (
                      <Link href="/admin">
                        <ShieldCheck className="size-4" aria-hidden="true" /> لوحة الإدارة
                      </Link>
                    )}
                    <div className="mt-1 border-t border-slate-200 pt-1.5 dark:border-slate-700">
                      <LogoutButton fullWidth />
                    </div>
                  </div>
                </details>
              ) : (
                <Link href="/login" className="header-account header-login keep-white" aria-label="دخول">
                  <LogIn aria-hidden="true" />
                  <span>دخول</span>
                </Link>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Single shared Cart & Wishlist drawers portal */}
      <CommerceDrawersPortal products={products} />
    </nav>
  );
}
