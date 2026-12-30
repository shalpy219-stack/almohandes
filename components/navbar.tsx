import Link from "next/link";
import { Clock3, Grid2X2, LayoutDashboard, LogIn, Menu } from "lucide-react";
import { getProducts, getViewer } from "@/lib/data";
import { getStoreSettings } from "@/lib/store-settings";
import { LogoutButton } from "@/components/logout-button";
import { NavbarSearch } from "@/components/navbar-search";
import type { Product } from "@/types/product";
import { PreferencesControls } from "@/components/preferences-controls";
import { CommerceNavActions } from "@/components/commerce-drawers";
import { TelegramIcon, WhatsAppIcon } from "@/components/social-icons";

type Viewer = Awaited<ReturnType<typeof getViewer>>;
const categories = [["AI","ذكاء اصطناعي"],["Design","تصميم"],["Productivity","إنتاجية"],["Assets","أصول رقمية"],["Software","برامج"],["Security","حماية"],["Engineering","هندسة"]] as const;

export async function Navbar({ products: suppliedProducts, viewer: suppliedViewer }: { products?: Product[]; viewer?: Viewer } = {}) {
  const [{ user, profile }, products, settings] = await Promise.all([
    suppliedViewer ? Promise.resolve(suppliedViewer) : getViewer(),
    suppliedProducts ? Promise.resolve(suppliedProducts) : getProducts(),
    getStoreSettings(),
  ]);
  const support = <div className="header-support-links">
    {settings.whatsapp_enabled && settings.whatsapp_url && <a className="support-whatsapp" href={settings.whatsapp_url} target="_blank" rel="noreferrer" title="تواصل عبر واتساب" aria-label="تواصل عبر واتساب"><WhatsAppIcon /></a>}
    {settings.telegram_enabled && settings.telegram_url && <a className="support-telegram" href={settings.telegram_url} target="_blank" rel="noreferrer" title="تواصل عبر تليجرام" aria-label="تواصل عبر تليجرام"><TelegramIcon /></a>}
  </div>;

  return <>
    <nav className="site-navbar commerce-header sticky top-0 z-50">
      <div className="header-primary site-container">
        <Link href="/" className="header-brand" aria-label="المهندس - الرئيسية"><span><img src="/brand-logo.png" alt="" width="48" height="48" /></span><b>المهندس<small>للاشتراكات</small></b></Link>
        <NavbarSearch products={products} />
        <div className="header-service-meta">{support}{settings.show_working_hours && <div className="working-hours"><Clock3 /><span><b>{settings.working_hours_primary}</b><small>{settings.working_hours_note}</small></span></div>}</div>
      </div>
      <div className="header-secondary">
        <div className="site-container header-secondary-inner">
          <div className="header-navigation">
            <details className="category-menu"><summary><Grid2X2 /> كل الأقسام</summary><div>{categories.map(([key,label]) => <Link key={key} href={`/categories/${key}`}>{label}</Link>)}</div></details>
            <div className="header-links"><Link href="/">الرئيسية</Link><Link href="/subscriptions">الاشتراكات</Link><Link href="/bundles">الباقات</Link><Link href="/bundle-builder">صمّم باقتك</Link><Link href="/why-us">لماذا المهندس؟</Link></div>
            <details className="header-mobile-menu"><summary aria-label="فتح قائمة التنقل"><Menu /></summary><div><Link href="/">الرئيسية</Link><Link href="/subscriptions">الاشتراكات</Link><Link href="/categories">كل الأقسام</Link><Link href="/bundles">الباقات</Link><Link href="/bundle-builder">صمّم باقتك</Link><div className="mobile-support">{support}</div></div></details>
          </div>
          <div className="header-utilities"><CommerceNavActions products={products} /><PreferencesControls />{user ? <><Link href="/dashboard" className="header-account" aria-label="لوحة حسابي"><LayoutDashboard /></Link><span className="header-logout"><LogoutButton /></span></> : <><Link href="/login" className="header-account header-login" aria-label="دخول"><LogIn /><span>دخول</span></Link><Link href="/login" className="header-start">ابدأ الآن</Link></>}</div>
        </div>
      </div>
    </nav>
  </>;
}
