"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { InstantSearch } from "@/components/instant-search";
import type { Product } from "@/types/product";

export function NavbarSearch({ products }: { products: Product[] }) {
  const pathname = usePathname();

  useEffect(() => {
    const update = () => {
      const next = window.scrollY > 420;
      document.documentElement.classList.toggle("nav-storefront", pathname !== "/" || next);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => {
      window.removeEventListener("scroll", update);
      document.documentElement.classList.remove("nav-storefront");
    };
  }, [pathname]);

  return <div className="header-search-slot opacity-100 transition-all duration-200 ease-out">
    <div><InstantSearch products={products} /></div>
  </div>;
}
