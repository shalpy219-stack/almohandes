import Link from "next/link";
import { LockKeyhole } from "lucide-react";
import { Navbar } from "@/components/navbar";
import { SiteFooter } from "@/components/site-footer";
import { getAdminData } from "@/lib/admin-data";
import { AdminConsole } from "./admin-console";
import { SecurityStatus } from "./security-status";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const data = await getAdminData();

  if (!data.authorized) {
    return (
      <main className="min-h-screen">
        <Navbar />
        <section className="site-container flex min-h-[70vh] max-w-xl flex-col items-center justify-center text-center">
          <span className="grid size-16 place-items-center rounded-2xl bg-rose-300/10 text-rose-200">
            <LockKeyhole className="size-8" />
          </span>
          <h1 className="mt-6 text-3xl font-black text-white">صفحة خاصة بالإدارة</h1>
          <p className="mt-3 leading-7 text-[#8fa3bc]">سجل الدخول بحساب يحمل صلاحية admin للوصول إلى هذه الصفحة.</p>
          <Link href="/login" className="primary-action mt-7">
            تسجيل الدخول
          </Link>
        </section>
        <SiteFooter />
      </main>
    );
  }

  return (
    <main className="min-h-screen">
      <Navbar />
      <div className="site-container flex flex-wrap gap-3 pt-8">
        <Link href="/admin/accounting" className="primary-action">المحاسبة والأرباح ←</Link>
        <Link href="/admin/service-groups" className="secondary-action">إدارة أيقونات الخدمات والمجموعات ←</Link>
      </div>
      <SecurityStatus />
      <AdminConsole initialData={data} />
      <SiteFooter />
    </main>
  );
}
