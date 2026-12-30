"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { InstantSearch } from "@/components/instant-search";
import type { Product } from "@/types/product";

export function NavbarSearch({ products }: { products: Product[] }) {
  const pathname = usePathname();
  const [scrolledPastHero, setScrolledPastHero] = useState(false);

  useEffect(() => {
    const update = () => {
      const next = window.scrollY > 420;
      setScrolledPastHero(next);
      document.documentElement.classList.toggle("nav-storefront", pathname !== "/" || next);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => {
      window.removeEventListener("scroll", update);
      document.documentElement.classList.remove("nav-storefront");
    };
  }, [pathname]);

  // Hide the header search bar above the fold on "/" so only the hero search bar is visible at a time.
  const hideOnHero = pathname === "/" && !scrolledPastHero;

  return (
    <div
      className={`header-search-slot ${hideOnHero ? "is-hidden-hero" : ""}`}
      aria-hidden={hideOnHero}
    >
      <div>
        <InstantSearch products={products} />
      </div>
    </div>
  );
}
