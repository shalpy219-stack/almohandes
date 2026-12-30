"use client";

import Link from "next/link";
import { ArrowLeft, CheckCircle2, ShoppingCart, Trash2, X } from "lucide-react";
import { ProductMark } from "@/components/product-mark";
import { Quantity } from "@/components/commerce-drawers";
import { cartCheckoutUrl, useCart } from "@/components/commerce-context";
import { useState } from "react";
import { useCurrency } from "@/components/currency-context";

export function CartPageClient() {
  const cart = useCart();
  const { formatPrice } = useCurrency();
  const [code, setCode] = useState(cart.coupon);
  return <section className="site-container cart-page py-10 md:py-16">
    {cart.lastAdded && <div className="cart-confirmation"><CheckCircle2 /><span>تمت إضافة “{cart.lastAdded}” إلى سلتك</span><Link href="/subscriptions">متابعة التسوق <ArrowLeft /></Link></div>}
    <div className="mb-8"><p className="section-kicker"><ShoppingCart /> مشترياتك</p><h1 className="section-title">سلة التسوق</h1><p className="section-copy">راجع الاشتراكات والكميات ثم أرسل الطلب كاملًا إلى فريق المهندس.</p></div>
    {!cart.items.length ? <div className="cart-empty-page"><ShoppingCart /><h2>سلتك فارغة الآن</h2><p>ابدأ بإضافة الاشتراكات التي تناسبك.</p><Link href="/subscriptions" className="primary-action">تصفح الاشتراكات <ArrowLeft /></Link></div> : <div className="cart-layout">
      <div className="cart-table-card">
        <div className="cart-table-head"><span>الاشتراك</span><span>السعر</span><span>الكمية</span><span>الإجمالي</span></div>
        {cart.items.map(({ product, quantity }) => <article key={product.id} className="cart-table-row">
          <button type="button" onClick={() => cart.removeItem(product.id)} aria-label={`حذف ${product.name}`}><X /></button>
          <div className="cart-product"><span>{product.image_url ? <img src={product.image_url} alt="" /> : <ProductMark category={product.category} name={product.name} />}</span><div><Link href={`/products/${product.slug}`}>{product.name}</Link><small>{product.type} • {product.duration_label}</small></div></div>
          <b data-price>{formatPrice(product.price)}</b><Quantity id={product.id} value={quantity} /><strong data-price>{formatPrice(product.price * quantity)}</strong>
        </article>)}
        <div className="coupon-row"><label><span>كود الخصم</span><input value={code} onChange={(event) => setCode(event.target.value)} placeholder="اكتب الكوبون" dir="ltr" /></label><button type="button" onClick={() => cart.applyCoupon(code)}>تطبيق الكوبون</button>{cart.couponMessage && <p className={cart.coupon ? "is-valid" : ""}>{cart.couponMessage}</p>}<button type="button" onClick={cart.clearCart} className="clear-cart"><Trash2 /> تفريغ السلة</button></div>
      </div>
      <aside className="cart-summary"><h2>ملخص السلة</h2><div><span>الإجمالي الفرعي</span><b>{formatPrice(cart.subtotal)}</b></div>{cart.coupon && <div><span>خصم الكوبون</span><b className="text-emerald-600">− {formatPrice(cart.subtotal - cart.total)}</b></div>}<div className="cart-total"><span>الإجمالي</span><strong data-price>{formatPrice(cart.total)}</strong></div><a href={cartCheckoutUrl(cart.items, cart.total)} target="_blank" rel="noreferrer" className="commerce-checkout">إتمام الطلب عبر WhatsApp</a><p>سيُفتح طلب مرتب بكل المنتجات والكميات لفريق المهندس دون التأثير على شراء المنتج الواحد.</p></aside>
    </div>}
  </section>;
}
