"use client";

import { useState } from "react";
import Link from "next/link";
import { BadgeCheck, Check, Heart, ShoppingCart, Sparkles } from "lucide-react";
import { ProductMark } from "@/components/product-mark";
import { useCart, useWishlist } from "@/components/commerce-context";
import { useCurrency } from "@/components/currency-context";
import type { Product } from "@/types/product";

export function WishlistButton({ productId, className = "" }: { productId: string; className?: string }) {
  const wishlist = useWishlist();
  const active = wishlist.has(productId);
  return <button type="button" onClick={() => wishlist.toggle(productId)} aria-pressed={active} aria-label={active ? "إزالة من المفضلة" : "إضافة إلى المفضلة"} className={`wishlist-button ${active ? "is-active" : ""} ${className}`}><Heart className="size-4" fill={active ? "currentColor" : "none"} /></button>;
}

export function AddToCartButton({ product, compact = false }: { product: Product; compact?: boolean }) {
  const { addItem } = useCart();
  const [added, setAdded] = useState(false);
  return <button type="button" onClick={() => { addItem(product); setAdded(true); window.setTimeout(() => setAdded(false), 1400); }} className={`add-cart-button ${compact ? "is-compact" : ""}`}><span>{added ? <Check className="size-4" /> : <ShoppingCart className="size-4" />}</span>{added ? "تمت الإضافة ✓" : "أضف إلى السلة"}</button>;
}

export function ProductCard({ product, featured = false }: { product: Product; featured?: boolean }) {
  const { formatPrice } = useCurrency();
  return <article className={`product-card ${product.is_vip_membership ? "is-vip" : ""}`}>
    <WishlistButton productId={product.id} className="product-card-heart" />
    <Link href={`/products/${product.slug}`} className="product-card-header">
      <span className="product-card-icon">{product.image_url ? <img src={product.image_url} alt="" loading="lazy" /> : <ProductMark category={product.category} name={product.name} />}</span>
      <span className="min-w-0"><strong>{product.name}</strong><small>{product.type} • {product.duration_label}</small></span>
    </Link>
    <div className="product-card-body">
      <div className="product-card-tags"><span>{product.activation_label ?? "تفعيل سريع"}</span>{(featured || product.is_featured) && <span className="is-featured"><Sparkles className="size-3" /> الأكثر مبيعًا</span>}</div>
      <div className="product-card-price"><strong data-price>{formatPrice(product.price)}</strong>{product.old_price && product.old_price > product.price ? <del>{formatPrice(product.old_price)}</del> : null}</div>
      <div className="product-card-actions"><AddToCartButton product={product} compact /><Link href={`/products/${product.slug}`}>التفاصيل</Link></div>
      <p className="product-card-warranty"><BadgeCheck className="size-3.5" /> بضمان المهندس</p>
    </div>
  </article>;
}
