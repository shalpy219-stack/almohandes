import Link from "next/link";
import { redirect } from "next/navigation";
import { getAuthorizedAdminClient } from "@/lib/admin-data";
import { getProducts } from "@/lib/data";
import { readServiceDirectory } from "@/lib/service-directory-data";
import { ServiceGroupManager } from "./service-group-manager";

export const dynamic = "force-dynamic";

export default async function ServiceGroupsPage() {
  if (!(await getAuthorizedAdminClient())) redirect("/login?next=/admin/service-groups");
  const products = await getProducts();
  const { directory, error } = await readServiceDirectory(products);
  return <main className="mx-auto min-h-screen max-w-7xl px-4 py-8 sm:px-8">
    <div className="mb-8 flex flex-wrap items-center justify-between gap-4"><div><Link href="/admin" className="text-sm text-[#67bcff]">← لوحة الإدارة</Link><h1 className="mt-3 text-3xl font-black text-white">أيقونات الخدمات والمجموعات</h1><p className="mt-3 text-sm leading-7 text-[#a2b3ca]">رتّب الأيقونات، أضف العناوين، واختر الاشتراكات داخل كل مجموعة.</p></div><Link href="/categories" className="rounded-xl border border-white/15 px-5 py-3 text-sm font-bold">مشاهدة القسم في الموقع</Link></div>
    {error && <p role="alert" className="mb-5 rounded-xl border border-amber-300/30 bg-amber-300/10 p-4 text-amber-200">{error}</p>}
    <ServiceGroupManager initial={directory} products={products} readError={Boolean(error)} />
  </main>;
}
