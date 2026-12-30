import { notFound } from "next/navigation";
import { Navbar } from "@/components/navbar";
import { ProductCatalog } from "@/components/product-catalog";
import { SiteFooter } from "@/components/site-footer";
import { getProducts } from "@/lib/data";
import { categoryLabels } from "@/lib/products";

export const dynamic = "force-dynamic";
export default async function CategoryPage({ params }: { params: { category: string } }) {
  const key = decodeURIComponent(params.category);
  const products = (await getProducts()).filter((product) => product.category === key);
  if (!products.length) notFound();
  return <main className="min-h-screen"><Navbar /><section className="site-container py-14 md:py-20"><p className="text-sm font-bold text-[#1597ff]">فئة الاشتراكات</p><h1 className="mt-2 text-4xl font-black text-white">{categoryLabels[key] ?? key}</h1><p className="mt-3 mb-9 text-[#8fa3bc]">{products.length} خطة متاحة حاليًا داخل هذه الفئة.</p><ProductCatalog products={products} /></section><SiteFooter /></main>;
}
