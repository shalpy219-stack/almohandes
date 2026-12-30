"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { Product } from "@/types/product";

export type CommerceProduct = Pick<Product, "id" | "slug" | "name" | "price" | "duration_label" | "type" | "category" | "image_url">;
export type CartItem = { product: CommerceProduct; quantity: number };

type CartContextValue = {
  items: CartItem[];
  itemCount: number;
  subtotal: number;
  total: number;
  coupon: string;
  couponMessage: string;
  lastAdded: string | null;
  hydrated: boolean;
  isCartOpen: boolean;
  addItem: (product: CommerceProduct, openDrawer?: boolean) => void;
  removeItem: (productId: string) => void;
  setQuantity: (productId: string, quantity: number) => void;
  clearCart: () => void;
  applyCoupon: (code: string) => boolean;
  openCart: () => void;
  closeCart: () => void;
};

type WishlistContextValue = {
  ids: string[];
  isWishlistOpen: boolean;
  toggle: (productId: string) => void;
  has: (productId: string) => boolean;
  openWishlist: () => void;
  closeWishlist: () => void;
};

const CartContext = createContext<CartContextValue | null>(null);
const WishlistContext = createContext<WishlistContextValue | null>(null);
const CART_KEY = "al-mohandes-cart-v1";
const WISHLIST_KEY = "al-mohandes-wishlist-v1";

function safeCart(value: string | null): CartItem[] {
  try {
    const parsed = JSON.parse(value ?? "[]") as CartItem[];
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item) => item?.product?.id && Number.isFinite(item.product.price) && item.quantity > 0).map((item) => ({ ...item, quantity: Math.min(20, Math.max(1, Math.floor(item.quantity))) }));
  } catch { return []; }
}

function safeIds(value: string | null) {
  try {
    const parsed = JSON.parse(value ?? "[]") as unknown[];
    return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === "string") : [];
  } catch { return []; }
}

export function CommerceProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [wishlistIds, setWishlistIds] = useState<string[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [isCartOpen, setCartOpen] = useState(false);
  const [isWishlistOpen, setWishlistOpen] = useState(false);
  const [coupon, setCoupon] = useState("");
  const [couponMessage, setCouponMessage] = useState("");
  const [lastAdded, setLastAdded] = useState<string | null>(null);

  useEffect(() => {
    setItems(safeCart(localStorage.getItem(CART_KEY)));
    setWishlistIds(safeIds(localStorage.getItem(WISHLIST_KEY)));
    setLastAdded(sessionStorage.getItem("al-mohandes-last-added"));
    setHydrated(true);
  }, []);
  useEffect(() => { if (hydrated) localStorage.setItem(CART_KEY, JSON.stringify(items)); }, [hydrated, items]);
  useEffect(() => { if (hydrated) localStorage.setItem(WISHLIST_KEY, JSON.stringify(wishlistIds)); }, [hydrated, wishlistIds]);
  useEffect(() => {
    if (!isCartOpen && !isWishlistOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const escape = (event: KeyboardEvent) => { if (event.key === "Escape") { setCartOpen(false); setWishlistOpen(false); } };
    document.addEventListener("keydown", escape);
    return () => { document.body.style.overflow = previous; document.removeEventListener("keydown", escape); };
  }, [isCartOpen, isWishlistOpen]);

  const addItem = useCallback((product: CommerceProduct, openDrawer = true) => {
    setItems((current) => {
      const match = current.find((item) => item.product.id === product.id);
      return match ? current.map((item) => item.product.id === product.id ? { ...item, quantity: Math.min(20, item.quantity + 1) } : item) : [...current, { product, quantity: 1 }];
    });
    setLastAdded(product.name);
    try { sessionStorage.setItem("al-mohandes-last-added", product.name); } catch {}
    if (openDrawer) { setWishlistOpen(false); setCartOpen(true); }
  }, []);
  const removeItem = useCallback((productId: string) => setItems((current) => current.filter((item) => item.product.id !== productId)), []);
  const setQuantity = useCallback((productId: string, quantity: number) => setItems((current) => quantity <= 0 ? current.filter((item) => item.product.id !== productId) : current.map((item) => item.product.id === productId ? { ...item, quantity: Math.min(20, Math.floor(quantity)) } : item)), []);
  const clearCart = useCallback(() => { setItems([]); setCoupon(""); setCouponMessage(""); }, []);
  const applyCoupon = useCallback((rawCode: string) => {
    const normalized = rawCode.trim().toUpperCase();
    const valid = normalized === "MOHANDES10" || normalized === "VIP10";
    setCoupon(valid ? normalized : "");
    setCouponMessage(valid ? "تم تطبيق خصم 10٪." : "الكوبون غير صالح حاليًا.");
    return valid;
  }, []);
  const subtotal = useMemo(() => items.reduce((sum, item) => sum + item.product.price * item.quantity, 0), [items]);
  const total = coupon ? Math.max(0, subtotal * .9) : subtotal;
  const itemCount = useMemo(() => items.reduce((sum, item) => sum + item.quantity, 0), [items]);
  const cartValue = useMemo<CartContextValue>(() => ({ items, itemCount, subtotal, total, coupon, couponMessage, lastAdded, hydrated, isCartOpen, addItem, removeItem, setQuantity, clearCart, applyCoupon, openCart: () => { setWishlistOpen(false); setCartOpen(true); }, closeCart: () => setCartOpen(false) }), [items, itemCount, subtotal, total, coupon, couponMessage, lastAdded, hydrated, isCartOpen, addItem, removeItem, setQuantity, clearCart, applyCoupon]);
  const toggle = useCallback((productId: string) => setWishlistIds((current) => current.includes(productId) ? current.filter((id) => id !== productId) : [...current, productId]), []);
  const wishlistValue = useMemo<WishlistContextValue>(() => ({ ids: wishlistIds, isWishlistOpen, toggle, has: (productId) => wishlistIds.includes(productId), openWishlist: () => { setCartOpen(false); setWishlistOpen(true); }, closeWishlist: () => setWishlistOpen(false) }), [wishlistIds, isWishlistOpen, toggle]);

  return <CartContext.Provider value={cartValue}><WishlistContext.Provider value={wishlistValue}>{children}</WishlistContext.Provider></CartContext.Provider>;
}

export function useCart() {
  const value = useContext(CartContext);
  if (!value) throw new Error("useCart must be used inside CommerceProvider");
  return value;
}

export function useWishlist() {
  const value = useContext(WishlistContext);
  if (!value) throw new Error("useWishlist must be used inside CommerceProvider");
  return value;
}

export function cartCheckoutUrl(items: CartItem[], total: number) {
  const phone = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "201029503746";
  const lines = items.map((item) => `• ${item.product.name} (${item.product.type} • ${item.product.duration_label}) × ${item.quantity} = ${(item.product.price * item.quantity).toLocaleString("ar-EG")} جنيه`);
  const message = [`مرحبًا، أريد إتمام طلب السلة:`, ...lines, ``, `الإجمالي: ${total.toLocaleString("ar-EG", { maximumFractionDigits: 0 })} جنيه`].join("\n");
  return `https://wa.me/${phone.replace(/\D/g, "")}?text=${encodeURIComponent(message)}`;
}
