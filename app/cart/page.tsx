import { Navbar } from "@/components/navbar";
import { SiteFooter } from "@/components/site-footer";
import { getProducts } from "@/lib/data";
import { CartPageClient } from "./cart-page-client";

export const dynamic = "force-dynamic";

export default async function CartPage() {
  const products = await getProducts();
  return <main className="min-h-screen"><Navbar products={products} /><CartPageClient /><SiteFooter /></main>;
}
