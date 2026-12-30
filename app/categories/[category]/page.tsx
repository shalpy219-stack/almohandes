import { notFound } from "next/navigation";
import { Navbar } from "@/components/navbar";
import { ProductCatalog } from "@/components/product-catalog";
import { SiteFooter } from "@/components/site-footer";
import { getProducts } from "@/lib/data";
import { categoryLabels } from "@/lib/products";

export const dynamic = "force-dynamic";

export default async function CategoryPage({ params }: { params: { category: string } }) {
  const key = decodeURIComponent(params.category);
  const allProducts = await getProducts();
  const products = allProducts.filter((product) => product.category === key);
  if (!products.length) notFound();

  return (
    <main className="min-h-screen">
      <Navbar products={allProducts} />
      <section className="site-container py-8 md:py-12">
        <p className="text-xs font-extrabold text-[#075fa9] dark:text-[#68c4ff]">فئة الاشتراكات</p>
        <h1 className="mt-1 text-3xl font-black text-slate-900 dark:text-white sm:text-4xl">
          {categoryLabels[key] ?? key}
        </h1>
        <p className="mb-7 mt-2 text-sm text-slate-600 dark:text-slate-300">
          {products.length.toLocaleString("ar-EG")} خطة متاحة حاليًا داخل هذه الفئة.
        </p>
        <ProductCatalog products={products} />
      </section>
      <SiteFooter />
    </main>
  );
}
