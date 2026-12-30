import Link from "next/link";
import { Boxes, BriefcaseBusiness, Crown, Layers3, Monitor, Palette, Ruler, ShieldCheck, Sparkles } from "lucide-react";
import { Navbar } from "@/components/navbar";
import { SiteFooter } from "@/components/site-footer";
import { getProducts } from "@/lib/data";
import { categoryLabels } from "@/lib/products";
import { ServiceDirectory } from "@/components/service-directory";
import { getPublicServiceDirectory } from "@/lib/service-directory-data";

export const dynamic = "force-dynamic";
const order = ["AI", "Design", "Productivity", "Assets", "Software", "Security", "Career", "Engineering", "Membership", "Bundles"];
const icons = { AI: Sparkles, Design: Palette, Productivity: BriefcaseBusiness, Assets: Layers3, Software: Monitor, Security: ShieldCheck, Career: BriefcaseBusiness, Engineering: Ruler, Membership: Crown, Bundles: Boxes };

export default async function CategoriesPage() {
  const products = await getProducts();
  const directory = await getPublicServiceDirectory(products);
  return <main className="min-h-screen"><Navbar products={products} /><ServiceDirectory directory={directory} products={products} /><section className="site-container py-14 md:py-20"><p className="text-sm font-bold text-[#1597ff]">دليل الخدمات</p><h1 className="mt-2 text-4xl font-black text-white">كل الفئات</h1><p className="mt-3 text-[#8fa3bc]">اختر المجال الذي تحتاجه وشاهد الاشتراكات المتاحة داخله.</p><div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{order.map((key) => ({ key, count: products.filter((product) => product.category === key).length })).filter((item) => item.count).map(({ key, count }) => { const Icon = icons[key as keyof typeof icons] ?? Boxes; return <Link key={key} href={`/categories/${encodeURIComponent(key)}`} className="group rounded-[14px] border border-white/8 bg-[#0b1f31]/80 p-6 transition hover:-translate-y-1 hover:border-[#1597ff]/45"><span className="grid size-14 place-items-center rounded-xl bg-[#1597ff]/10 text-[#1597ff]"><Icon className="size-7" /></span><h2 className="mt-5 text-xl font-black text-white">{categoryLabels[key] ?? key}</h2><p className="mt-2 text-sm text-[#7f94ad]">{count} اشتراك متاح</p><span className="mt-5 block text-sm font-bold text-[#ffbd49]">عرض الخدمات ←</span></Link>; })}</div></section><SiteFooter /></main>;
}
