"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Heart, Minus, Plus, ShoppingCart, Trash2, X } from "lucide-react";
import { ProductMark } from "@/components/product-mark";
import { cartCheckoutUrl, useCart, useWishlist } from "@/components/commerce-context";
import { useCurrency } from "@/components/currency-context";
import type { Product } from "@/types/product";

function Quantity({ id, value }: { id: string; value: number }) {
  const { setQuantity } = useCart();
  return (
    <div className="quantity-stepper" aria-label="تحديد الكمية">
      <button type="button" onClick={() => setQuantity(id, value - 1)} aria-label="تقليل الكمية">
        <Minus />
      </button>
      <b>{value.toLocaleString("ar-EG")}</b>
      <button type="button" onClick={() => setQuantity(id, value + 1)} aria-label="زيادة الكمية">
        <Plus />
      </button>
    </div>
  );
}

export function MobileCartButton() {
  const cart = useCart();
  return (
    <button
      type="button"
      onClick={cart.openCart}
      aria-label={`فتح سلة التسوق (${cart.itemCount})`}
      title="سلة التسوق"
      className="keep-white relative grid size-11 shrink-0 cursor-pointer place-items-center rounded-xl border border-[#075fa9] bg-[#075fa9] text-white transition hover:bg-[#0c79d8]"
    >
      <ShoppingCart className="size-5" aria-hidden="true" />
      {cart.itemCount > 0 && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -top-1.5 -end-1.5 z-[2] grid h-5 min-w-5 place-items-center rounded-full border-2 border-white bg-amber-400 px-1 text-[10px] font-black leading-none text-slate-950 dark:border-[#0b1220]"
        >
          {cart.itemCount > 99 ? "99+" : cart.itemCount}
        </span>
      )}
    </button>
  );
}

export function CommerceDrawersPortal({ products }: { products: Product[] }) {
  const cart = useCart();
  const wishlist = useWishlist();
  const { formatPrice } = useCurrency();
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  const saved = products.filter((product) => wishlist.ids.includes(product.id));

  if (!mounted) return null;

  return createPortal(
    <>
      <div
        className={`commerce-scrim ${cart.isCartOpen ? "is-open" : ""}`}
        onMouseDown={(event) => {
          if (event.target === event.currentTarget) cart.closeCart();
        }}
        aria-hidden={!cart.isCartOpen}
      >
        <aside className="commerce-drawer" role="dialog" aria-modal="true" aria-label="سلة التسوق">
          <header>
            <div>
              <small>سلتك الآن</small>
              <h2>سلة التسوق</h2>
            </div>
            <button type="button" onClick={cart.closeCart} aria-label="إغلاق السلة">
              <X className="size-5" />
            </button>
          </header>

          <div className="commerce-drawer-list">
            {cart.items.length ? (
              cart.items.map(({ product, quantity }) => (
                <article key={product.id} className="cart-line">
                  <span className="cart-line-icon">
                    {product.image_url ? (
                      <img src={product.image_url} alt="" />
                    ) : (
                      <ProductMark category={product.category} name={product.name} />
                    )}
                  </span>
                  <div className="min-w-0">
                    <Link href={`/products/${product.slug}`} onClick={cart.closeCart} className="truncate">
                      {product.name}
                    </Link>
                    <small>
                      {product.type} • {product.duration_label}
                    </small>
                    <b data-price>{formatPrice(product.price)}</b>
                  </div>
                  <button
                    type="button"
                    onClick={() => cart.removeItem(product.id)}
                    aria-label={`حذف ${product.name}`}
                    className="cart-remove"
                  >
                    <X />
                  </button>
                  <Quantity id={product.id} value={quantity} />
                </article>
              ))
            ) : (
              <div className="commerce-empty">
                <ShoppingCart aria-hidden="true" />
                <h3>سلتك فارغة حاليًا</h3>
                <p>أضف أي اشتراك وسيظهر هنا فورًا مع إمكانية تعديل الكمية.</p>
              </div>
            )}
          </div>

          {cart.items.length ? (
            <footer>
              <div>
                <span>الإجمالي</span>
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
              <Link href="/cart" onClick={cart.closeCart} className="commerce-full-cart">
                عرض السلة الكاملة
              </Link>
            </footer>
          ) : (
            <footer>
              <Link href="/subscriptions" onClick={cart.closeCart} className="commerce-checkout keep-white">
                تصفح الاشتراكات
              </Link>
            </footer>
          )}
        </aside>
      </div>

      <div
        className={`commerce-scrim ${wishlist.isWishlistOpen ? "is-open" : ""}`}
        onMouseDown={(event) => {
          if (event.target === event.currentTarget) wishlist.closeWishlist();
        }}
        aria-hidden={!wishlist.isWishlistOpen}
      >
        <aside className="commerce-drawer" role="dialog" aria-modal="true" aria-label="المفضلة">
          <header>
            <div>
              <small>قائمتك المختارة</small>
              <h2>المفضلة</h2>
            </div>
            <button type="button" onClick={wishlist.closeWishlist} aria-label="إغلاق المفضلة">
              <X className="size-5" />
            </button>
          </header>

          <div className="commerce-drawer-list">
            {saved.length ? (
              saved.map((product) => (
                <article key={product.id} className="favorite-line">
                  <span className="cart-line-icon">
                    {product.image_url ? (
                      <img src={product.image_url} alt="" />
                    ) : (
                      <ProductMark category={product.category} name={product.name} />
                    )}
                  </span>
                  <div className="min-w-0">
                    <Link href={`/products/${product.slug}`} onClick={wishlist.closeWishlist} className="truncate">
                      {product.name}
                    </Link>
                    <small>
                      {product.type} • {product.duration_label}
                    </small>
                    <b data-price>{formatPrice(product.price)}</b>
                  </div>
                  <button
                    type="button"
                    className="favorite-add keep-white"
                    onClick={() => cart.addItem(product)}
                  >
                    <ShoppingCart /> إضافة
                  </button>
                  <button
                    type="button"
                    className="cart-remove"
                    onClick={() => wishlist.toggle(product.id)}
                    aria-label={`إزالة ${product.name} من المفضلة`}
                  >
                    <Trash2 />
                  </button>
                </article>
              ))
            ) : (
              <div className="commerce-empty">
                <Heart aria-hidden="true" />
                <h3>لا توجد عناصر محفوظة</h3>
                <p>اضغط رمز القلب على أي اشتراك للرجوع إليه بسهولة لاحقًا.</p>
              </div>
            )}
          </div>

          <footer>
            <Link href="/subscriptions" onClick={wishlist.closeWishlist} className="commerce-full-cart">
              استكشف الاشتراكات
            </Link>
          </footer>
        </aside>
      </div>
    </>,
    document.body,
  );
}

export function CommerceNavActions({ products, showPortals = true }: { products: Product[]; showPortals?: boolean }) {
  const cart = useCart();
  const wishlist = useWishlist();
  const { currency, setCurrency, formatPrice } = useCurrency();

  return (
    <>
      <div className="commerce-nav-cluster">
        <label className="currency-switcher">
          <span>العملة:</span>
          <select
            aria-label="اختيار العملة"
            value={currency}
            onChange={(event) => setCurrency(event.target.value as typeof currency)}
          >
            {["EGP", "SAR", "AED", "KWD", "USD"].map((code) => (
              <option key={code} value={code}>
                {code}
              </option>
            ))}
          </select>
        </label>

        <div className="commerce-nav-actions">
          <button
            type="button"
            onClick={wishlist.openWishlist}
            aria-label={`فتح المفضلة (${wishlist.ids.length})`}
            title="المفضلة"
          >
            <Heart aria-hidden="true" />
            {wishlist.ids.length > 0 && (
              <span className="nav-badge nav-badge-wishlist" aria-hidden="true">
                {wishlist.ids.length > 99 ? "99+" : wishlist.ids.length}
              </span>
            )}
          </button>

          <button
            type="button"
            className="cart-nav-button keep-white"
            onClick={cart.openCart}
            aria-label={`فتح سلة التسوق (${cart.itemCount})`}
            title="سلة التسوق"
          >
            <ShoppingCart aria-hidden="true" />
            {cart.itemCount > 0 && (
              <span className="nav-badge" aria-hidden="true">
                {cart.itemCount > 99 ? "99+" : cart.itemCount}
              </span>
            )}
          </button>
        </div>

        {cart.itemCount > 0 && (
          <button type="button" onClick={cart.openCart} className="header-cart-total" title="إجمالي السلة">
            {formatPrice(cart.total)}
          </button>
        )}
      </div>

      {showPortals && <CommerceDrawersPortal products={products} />}
    </>
  );
}

export { Quantity };
