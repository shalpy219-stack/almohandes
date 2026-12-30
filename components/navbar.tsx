import Link from "next/link";
import { ChevronDown, Clock3, Grid2X2, LayoutDashboard, LogIn, Menu, ShieldCheck, UserCircle2, Wallet } from "lucide-react";
import { getProducts, getViewer } from "@/lib/data";
import { getStoreSettings } from "@/lib/store-settings";
import { BrandLogo } from "@/components/brand-logo";
import { LogoutButton } from "@/components/logout-button";
import { NavbarSearch } from "@/components/navbar-search";
import { CurrencyPrice } from "@/components/currency-price";
import type { Product } from "@/types/product";
import { PreferencesControls } from "@/components/preferences-controls";
import { CommerceNavActions } from "@/components/commerce-drawers";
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

  const isAdmin = profile?.role === "admin";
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
    <nav className="site-navbar commerce-header sticky top-0 z-50">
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

            <details className="header-mobile-menu">
              <summary aria-label="فتح قائمة التنقل">
                <Menu aria-hidden="true" />
              </summary>
              <div>
                <Link href="/">الرئيسية</Link>
                <Link href="/subscriptions">الاشتراكات</Link>
                <Link href="/categories">كل الأقسام</Link>
                <Link href="/bundles">الباقات</Link>
                <Link href="/bundle-builder">صمم باقتك</Link>
                <Link href="/why-us">لماذا المهندس؟</Link>
                <div className="mobile-support">{supportLinks}</div>
              </div>
            </details>
          </div>

          <div className="header-utilities">
            <CommerceNavActions products={products} />
            <PreferencesControls />

            {user ? (
              <details className="account-menu">
                <summary aria-label="قائمة الحساب">
                  <UserCircle2 className="size-4" aria-hidden="true" />
                  <span className="max-w-24 truncate">
                    {profile?.full_name?.split(" ")[0] ?? "حسابي"}
                  </span>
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
    </nav>
  );
}
