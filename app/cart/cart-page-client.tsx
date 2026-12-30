"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, ShoppingCart, Trash2, X } from "lucide-react";
import { ProductMark } from "@/components/product-mark";
import { Quantity } from "@/components/commerce-drawers";
import { cartCheckoutUrl, useCart } from "@/components/commerce-context";
import { useCurrency } from "@/components/currency-context";

export function CartPageClient() {
  const cart = useCart();
  const { formatPrice } = useCurrency();
  const [code, setCode] = useState(cart.coupon);

  return (
    <section className="site-container cart-page py-8 md:py-12">
      {cart.lastAdded && (
        <div className="cart-confirmation">
          <CheckCircle2 aria-hidden="true" />
          <span>تمت إضافة “{cart.lastAdded}” إلى سلتك</span>
          <Link href="/subscriptions">
            متابعة التسوق <ArrowLeft className="size-4" aria-hidden="true" />
          </Link>
        </div>
      )}

      <div className="mb-7">
        <p className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#075fa9] dark:text-[#68c4ff]">
          <ShoppingCart className="size-4" aria-hidden="true" /> مشترياتك
        </p>
        <h1 className="mt-1 text-3xl font-black text-slate-900 dark:text-white sm:text-4xl">
          سلة التسوق
        </h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
          راجع الاشتراكات والكميات ثم أرسل الطلب كاملًا إلى فريق المهندس.
        </p>
      </div>

      {!cart.hydrated ? (
        <div className="cart-empty-page" aria-busy="true">
          <ShoppingCart aria-hidden="true" className="opacity-60" />
          <p className="text-sm font-bold text-slate-600 dark:text-slate-300">جارٍ تحميل السلة...</p>
        </div>
      ) : !cart.items.length ? (
        <div className="cart-empty-page">
          <ShoppingCart aria-hidden="true" />
          <h2>سلتك فارغة الآن</h2>
          <p>ابدأ بإضافة الاشتراكات التي تناسبك وستظهر هنا فورًا.</p>
          <Link
            href="/subscriptions"
            className="keep-white inline-flex min-h-12 items-center gap-2 rounded-xl bg-[#075fa9] px-6 text-sm font-extrabold text-white transition hover:bg-[#0c79d8]"
          >
            تصفح الاشتراكات <ArrowLeft className="size-4" aria-hidden="true" />
          </Link>
        </div>
      ) : (
        <div className="cart-layout">
          <div className="cart-table-card">
            <div className="cart-table-head">
              <span>الاشتراك</span>
              <span>السعر</span>
              <span>الكمية</span>
              <span>الإجمالي</span>
            </div>

            {cart.items.map(({ product, quantity }) => (
              <article key={product.id} className="cart-table-row">
                <button
                  type="button"
                  onClick={() => cart.removeItem(product.id)}
                  aria-label={`حذف ${product.name}`}
                  className="grid size-11 cursor-pointer place-items-center rounded-xl text-slate-500 hover:bg-rose-50 hover:text-rose-700 dark:text-slate-300 dark:hover:bg-rose-500/15 lg:size-8 lg:rounded-md"
                >
                  <X className="size-4" />
                </button>
                <div className="cart-product">
                  <span>
                    {product.image_url ? (
                      <img src={product.image_url} alt="" />
                    ) : (
                      <ProductMark category={product.category} name={product.name} />
                    )}
                  </span>
                  <div className="min-w-0">
                    <Link href={`/products/${product.slug}`} className="truncate">
                      {product.name}
                    </Link>
                    <small>
                      {product.type} • {product.duration_label}
                    </small>
                  </div>
                </div>
                <b data-price>{formatPrice(product.price)}</b>
                <Quantity id={product.id} value={quantity} />
                <strong data-price>{formatPrice(product.price * quantity)}</strong>
              </article>
            ))}

            <div className="coupon-row">
              <label>
                <span>كود الخصم</span>
                <input
                  value={code}
                  onChange={(event) => setCode(event.target.value)}
                  placeholder="اكتب الكوبون"
                  dir="ltr"
                />
              </label>
              <button
                type="button"
                onClick={() => cart.applyCoupon(code)}
                className="keep-white cursor-pointer"
              >
                تطبيق الكوبون
              </button>
              {cart.couponMessage && (
                <p className={cart.coupon ? "is-valid" : ""}>{cart.couponMessage}</p>
              )}
              <button type="button" onClick={cart.clearCart} className="clear-cart cursor-pointer">
                <Trash2 aria-hidden="true" /> تفريغ السلة
              </button>
            </div>
          </div>

          <aside className="cart-summary">
            <h2>ملخص السلة</h2>
            <div>
              <span>الإجمالي الفرعي</span>
              <b className="text-slate-900 dark:text-white">{formatPrice(cart.subtotal)}</b>
            </div>
            {cart.coupon && (
              <div>
                <span>خصم الكوبون</span>
                <b className="text-emerald-700 dark:text-emerald-400">
                  − {formatPrice(cart.subtotal - cart.total)}
                </b>
              </div>
            )}
            <div className="cart-total">
              <span className="font-bold text-slate-900 dark:text-white">الإجمالي</span>
              <strong data-price>{formatPrice(cart.total)}</strong>
            </div>
            <a
              href={cartCheckoutUrl(cart.items, cart.total)}
              target="_blank"
              rel="noreferrer"
              className="commerce-checkout keep-white"
            >
              إتمام الطلب عبر واتساب
            </a>
            <p>
              سيُفتح طلب مرتب بكل المنتجات والكميات لفريق المهندس عبر واتساب لإتمام التفعيل بسرعة.
            </p>
          </aside>
        </div>
      )}
    </section>
  );
}
