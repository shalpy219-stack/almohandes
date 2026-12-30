import Link from "next/link";
import { redirect } from "next/navigation";
import { CalendarClock, Crown, LayoutDashboard, PackageCheck, RotateCcw } from "lucide-react";
import { Navbar } from "@/components/navbar";
import { SiteFooter } from "@/components/site-footer";
import { getUserSubscriptions, getUserSupportTickets, getViewer, getWalletData } from "@/lib/data";
import { SupportCenter } from "./support-center";
import { WalletPanel } from "./wallet-panel";

export const dynamic = "force-dynamic";

const demoSubscriptions = [
  {
    id: "demo-1",
    productName: "ChatGPT Plus",
    endDate: "2026-10-05T00:00:00.000Z",
    status: "active",
  },
  {
    id: "demo-2",
    productName: "Canva Pro",
    endDate: "2028-09-05T00:00:00.000Z",
    status: "active",
  },
];

function daysRemaining(date: string) {
  return Math.max(
    0,
    Math.ceil((new Date(date).getTime() - Date.now()) / 86_400_000),
  );
}

function getSubscriptionDisplayInfo(endDate: string, status: string) {
  if (status !== "active" || daysRemaining(endDate) === 0) {
    return {
      label: "منتهي",
      badge: "bg-rose-300/10 text-rose-200",
      border: "border-rose-300/25",
      progress: "bg-rose-300",
    };
  }

  const remaining = daysRemaining(endDate);
  if (remaining <= 7) {
    return {
      label: `ينتهي خلال ${remaining} أيام`,
      badge: "bg-amber-300/10 text-amber-200",
      border: "border-amber-300/25",
      progress: "bg-amber-300",
    };
  }

  return {
    label: "نشط",
    badge: "bg-emerald-300/10 text-emerald-200",
    border: "border-white/8",
    progress: "bg-[#1597ff]",
  };
}

export default async function DashboardPage() {
  const viewer = await getViewer();

  if (!viewer.demo && !viewer.user) {
    redirect("/login");
  }

  const [records, tickets, wallet] = viewer.user
    ? await Promise.all([
        getUserSubscriptions(viewer.user.id),
        getUserSupportTickets(viewer.user.id),
        getWalletData(viewer.user.id),
      ])
    : [[], [], { balance: 0, deposits: [] }];

  const subscriptions = viewer.demo
    ? demoSubscriptions
    : records.map((record) => ({
        id: record.id,
        productName: record.products?.name ?? "اشتراك رقمي",
        endDate: record.end_date,
        status: record.status,
      }));

  const phone = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "";

  return (
    <main className="min-h-screen tabular-nums">
      <Navbar viewer={viewer} />
      <section className="site-container py-12">
        {viewer.demo && (
          <div className="mb-6 rounded-xl border border-[#1597ff]/20 bg-[#1597ff]/7 px-4 py-3 text-sm text-[#a7ddcf]">
            هذه بيانات معاينة. اربط مفاتيح Supabase لإظهار حسابات العملاء الفعلية.
          </div>
        )}

        <div className="flex flex-wrap items-end justify-between gap-5">
          <div>
            <p className="flex items-center gap-2 text-sm font-bold text-[#1597ff]">
              <LayoutDashboard className="size-4" /> لوحة المشترك
            </p>
            <h1 className="mt-2 text-4xl font-black text-white">
              أهلًا، {viewer.profile?.full_name ?? "يا هندسة"}
            </h1>
            <p className="mt-3 text-[#8fa4bd]">تابع اشتراكاتك ومواعيد التجديد من مكان واحد.</p>
          </div>
          {viewer.profile?.is_vip && (
            <span className="inline-flex items-center gap-2 rounded-full border border-amber-300/25 bg-amber-300/10 px-4 py-2 text-sm font-bold text-amber-200">
              <Crown className="size-4" /> عضو VIP
            </span>
          )}
        </div>

        <div className="mt-10 grid gap-4 sm:grid-cols-3">
          <div className="surface-card rounded-2xl p-5">
            <p className="text-sm text-[#8095ae]">الاشتراكات النشطة</p>
            <p className="mt-2 text-3xl font-black text-white">{subscriptions.filter((item) => item.status === "active").length}</p>
          </div>
          <div className="surface-card rounded-2xl p-5">
            <p className="text-sm text-[#8095ae]">أقرب تجديد</p>
            <p className="mt-2 text-3xl font-black text-[#1597ff]">
              {subscriptions.length ? Math.min(...subscriptions.map((item) => daysRemaining(item.endDate))) : 0} يوم
            </p>
          </div>
          <div className="surface-card rounded-2xl p-5">
            <p className="text-sm text-[#8095ae]">حالة الحساب</p>
            <p className="mt-2 text-2xl font-black text-white">{viewer.profile?.is_vip ? "VIP" : "عادي"}</p>
          </div>
        </div>
        {!viewer.demo && <WalletPanel balance={wallet.balance} deposits={wallet.deposits} />}

        <div className="mt-10">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="text-2xl font-black text-white">اشتراكاتي</h2>
            <Link href="/#products" className="text-sm font-bold text-[#1597ff]">إضافة اشتراك</Link>
          </div>

          {subscriptions.length ? (
            <div className="grid gap-4 lg:grid-cols-2">
              {subscriptions.map((subscription) => {
                const remaining = daysRemaining(subscription.endDate);
                const display = getSubscriptionDisplayInfo(
                  subscription.endDate,
                  subscription.status,
                );
                const renewText = encodeURIComponent(`مرحبًا، أريد تجديد اشتراك ${subscription.productName}`);
                return (
                  <article key={subscription.id} className={`surface-card interactive-card rounded-[1.4rem] p-6 ${display.border}`}>
                    <div className="flex items-start justify-between gap-4">
                      <span className="grid size-12 place-items-center rounded-xl bg-[#1597ff]/10 text-[#1597ff]"><PackageCheck className="size-6" /></span>
                      <span className={`rounded-full px-3 py-1 text-xs font-bold ${display.badge}`}>{display.label}</span>
                    </div>
                    <h3 className="mt-5 text-xl font-black text-white">{subscription.productName}</h3>
                    <div className="mt-5 flex items-center gap-2 text-sm text-[#91a5bd]">
                      <CalendarClock className="size-4 text-[#1597ff]" />
                      ينتهي في {new Intl.DateTimeFormat("ar-EG", { dateStyle: "long" }).format(new Date(subscription.endDate))}
                    </div>
                    <div className="mt-4 h-2 overflow-hidden rounded-full bg-white/7">
                      <div className={`h-full rounded-full ${display.progress}`} style={{ width: `${Math.min(100, Math.max(8, remaining))}%` }} />
                    </div>
                    <div className="mt-5 flex items-center justify-between">
                      <p className="text-sm text-[#8196af]">متبقي {remaining} يوم</p>
                      <a
                        href={`https://wa.me/${phone}?text=${renewText}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 rounded-xl border border-[#1597ff]/30 px-4 py-2 text-sm font-bold text-[#1597ff] hover:bg-[#1597ff]/8"
                      >
                        <RotateCcw className="size-4" /> تجديد الاشتراك
                      </a>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="rounded-[1.4rem] border border-dashed border-white/12 p-12 text-center">
              <p className="text-[#8da1ba]">لا توجد اشتراكات مفعلة بعد.</p>
              <Link href="/#products" className="mt-4 inline-block font-bold text-[#1597ff]">استكشف المنتجات</Link>
            </div>
          )}
        </div>
        {!viewer.demo && <SupportCenter initialTickets={tickets} />}
      </section>
      <SiteFooter />
    </main>
  );
}
