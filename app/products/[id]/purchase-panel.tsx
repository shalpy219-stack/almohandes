"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Boxes, Check, CircleDollarSign, Copy, Heart, ImagePlus, LoaderCircle, Send, ShoppingCart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useCart, useWishlist } from "@/components/commerce-context";
import type { Product } from "@/types/product";
import { createPendingOrder, purchaseWithWallet } from "./actions";

export function PurchasePanel({ product, cashNumber }: { product: Product; cashNumber: string }) {
  const { addItem } = useCart();
  const wishlist = useWishlist();
  const isSaved = wishlist.has(product.id);

  const [added, setAdded] = useState(false);
  const [open, setOpen] = useState(false);
  const [phone, setPhone] = useState("");
  const [amount, setAmount] = useState(String(product.price));
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [proof, setProof] = useState<File | null>(null);
  const draftKey = `al-mohandes:cash-order:${product.slug}`;
  const cashIdempotencyKey = useRef(crypto.randomUUID());
  const walletIdempotencyKey = useRef(crypto.randomUUID());

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(draftKey);
      if (!saved) return;
      const draft = JSON.parse(saved) as { phone?: string; amount?: string; open?: boolean; savedAt?: number };
      if (!draft.savedAt || Date.now() - draft.savedAt > 60 * 60 * 1000) {
        window.localStorage.removeItem(draftKey);
        return;
      }
      if (draft.phone) setPhone(draft.phone);
      if (draft.amount) setAmount(draft.amount);
      if (draft.open) setOpen(true);
    } catch {
      // A corrupted browser draft should never stop checkout.
    }
  }, [draftKey]);

  useEffect(() => {
    try {
      window.localStorage.setItem(draftKey, JSON.stringify({ phone, amount, open, savedAt: Date.now() }));
    } catch {
      // Storage can be unavailable in private browsing; checkout still works.
    }
  }, [amount, draftKey, open, phone]);

  function handleAddToCart() {
    addItem(product);
    setAdded(true);
    window.setTimeout(() => setAdded(false), 1400);
  }

  async function copyCashNumber() {
    await navigator.clipboard.writeText(cashNumber);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!proof) return setNotice("ارفع صورة إثبات التحويل أولًا.");
    setLoading(true);
    setNotice("");
    const compressedProof = await compressPaymentProof(proof);
    const proofData = new FormData();
    proofData.set("proof", compressedProof);
    const result = await createPendingOrder(product.slug, phone, Number(amount), cashIdempotencyKey.current, proofData);
    setLoading(false);
    if (result.needsLogin) {
      window.location.href = `/login?next=/products/${product.slug}`;
      return;
    }
    if (result.error) setNotice(result.error);
    if (result.success) {
      window.localStorage.removeItem(draftKey);
      window.location.href = `/order-success?product=${encodeURIComponent(product.name)}&method=cash`;
    }
  }

  async function payFromWallet() {
    setLoading(true);
    setNotice("");
    const result = await purchaseWithWallet(product.slug, walletIdempotencyKey.current);
    setLoading(false);
    if (result.needsLogin) return void (window.location.href = `/login?next=/products/${product.slug}`);
    if (result.error) return setNotice(result.error);
    window.location.href = `/order-success?product=${encodeURIComponent(product.name)}&method=wallet`;
  }

  return (
    <div className="mt-4 w-full space-y-2.5 lg:mt-7 lg:space-y-3">
      {/* Primary CTA */}
      <button
        type="button"
        onClick={handleAddToCart}
        className="keep-white flex min-h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#075fa9] px-5 text-base font-extrabold text-white shadow-sm transition hover:bg-[#0c79d8]"
      >
        {added ? <Check className="size-5" aria-hidden="true" /> : <ShoppingCart className="size-5" aria-hidden="true" />}
        {added ? "تمت الإضافة إلى السلة ✓" : "أضف إلى السلة"}
      </button>

      {/* Secondary CTA: Vodafone Cash instant buy */}
      {!open ? (
        <>
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="flex min-h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-[#075fa9] bg-sky-50 px-5 text-sm font-extrabold text-[#075fa9] transition hover:bg-sky-100 dark:border-[#38bdf8] dark:bg-sky-950/50 dark:text-[#7dd3fc] dark:hover:bg-sky-900/50"
          >
            <Send className="size-4 shrink-0" aria-hidden="true" />
            شراء عبر فودافون كاش
          </button>

          {/* Compact 2-col row on mobile for Wallet + Bundle, full-width Wishlist below; 3-col on sm+ */}
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            <button
              type="button"
              onClick={payFromWallet}
              disabled={loading}
              className="flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-2.5 text-xs font-extrabold text-slate-800 transition hover:border-[#075fa9] hover:text-[#075fa9] disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:border-sky-400"
            >
              {loading ? <LoaderCircle className="size-4 animate-spin" /> : <CircleDollarSign className="size-4 shrink-0 text-[#075fa9] dark:text-[#68c4ff]" aria-hidden="true" />}
              <span className="truncate">الدفع من المحفظة</span>
            </button>

            <Link
              href="/bundle-builder"
              className="flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-2.5 text-xs font-extrabold text-slate-800 transition hover:border-[#075fa9] hover:text-[#075fa9] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:border-sky-400"
            >
              <Boxes className="size-4 shrink-0 text-[#075fa9] dark:text-[#68c4ff]" aria-hidden="true" />
              <span className="truncate">أضفه إلى باقة</span>
            </Link>

            <button
              type="button"
              onClick={() => wishlist.toggle(product.id)}
              aria-pressed={isSaved}
              className={`col-span-2 flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-extrabold transition sm:col-span-1 ${
                isSaved
                  ? "border-rose-300 bg-rose-50 text-rose-700 dark:border-rose-500/50 dark:bg-rose-500/15 dark:text-rose-200"
                  : "border-slate-300 bg-white text-slate-800 hover:border-rose-300 hover:text-rose-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:border-rose-500/40 dark:hover:text-rose-200"
              }`}
            >
              <Heart className="size-4 shrink-0" fill={isSaved ? "currentColor" : "none"} aria-hidden="true" />
              {isSaved ? "في المفضلة" : "حفظ في المفضلة"}
            </button>
          </div>
        </>
      ) : (
        <form
          onSubmit={submit}
          className="rounded-2xl border border-sky-200 bg-slate-50 p-5 dark:border-sky-500/30 dark:bg-slate-900/80"
        >
          <p className="text-base font-extrabold text-slate-900 dark:text-white">
            تأكيد طلب فودافون كاش
          </p>
          <p className="mt-1 text-sm leading-6 text-slate-600 dark:text-slate-300">
            حوّل قيمة الاشتراك إلى الرقم التالي، ثم اكتب رقم الهاتف الذي دفعت منه وارفع لقطة التحويل.
          </p>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-[#071522]">
            <div>
              <p className="text-xs font-bold text-slate-600 dark:text-slate-300">رقم فودافون كاش للتحويل</p>
              <strong className="mt-1 block text-xl font-black text-slate-900 dark:text-amber-300" dir="ltr">
                {cashNumber}
              </strong>
            </div>
            <Button
              type="button"
              variant="outline"
              onClick={copyCashNumber}
              className="border-slate-300 bg-white text-slate-800 hover:bg-slate-100 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
            >
              {copied ? <Check className="size-4 text-emerald-600 dark:text-emerald-400" /> : <Copy className="size-4" />}
              {copied ? "تم النسخ" : "نسخ"}
            </Button>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <label className="text-sm font-bold text-slate-700 dark:text-slate-200">
              رقم الهاتف الذي حوّلت منه
              <Input
                required
                inputMode="tel"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                placeholder="01xxxxxxxxx"
                className="field-surface mt-2 h-11"
                dir="ltr"
              />
            </label>
            <label className="text-sm font-bold text-slate-700 dark:text-slate-200">
              المبلغ المدفوع (جنيه)
              <Input
                required
                type="number"
                min="1"
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
                className="field-surface mt-2 h-11"
              />
            </label>
          </div>

          <label className="mt-4 block cursor-pointer rounded-xl border-2 border-dashed border-slate-300 bg-white p-4 text-sm text-slate-700 transition hover:border-[#075fa9] dark:border-slate-600 dark:bg-[#071522] dark:text-slate-200">
            <span className="flex items-center gap-2 font-extrabold text-slate-900 dark:text-white">
              <ImagePlus className="size-5 text-[#075fa9] dark:text-[#68c4ff]" aria-hidden="true" />
              صورة إثبات التحويل
            </span>
            <span className="mt-1 block text-xs leading-5 text-slate-600 dark:text-slate-300">
              JPG أو PNG أو WebP — يتم ضغطها تلقائيًا قبل الرفع.
            </span>
            <input
              required
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(event) => setProof(event.target.files?.[0] ?? null)}
              className="mt-3 block w-full text-xs text-slate-700 file:ml-3 file:rounded-lg file:border-0 file:bg-[#075fa9] file:px-3 file:py-2 file:font-bold file:text-white dark:text-slate-200"
            />
            {proof && (
              <span className="mt-2 block text-xs font-bold text-emerald-700 dark:text-emerald-300">
                تم اختيار: {proof.name}
              </span>
            )}
          </label>

          <p className="mt-3 text-xs leading-5 text-slate-600 dark:text-slate-400">
            رقم الهاتف والمبلغ محفوظان مؤقتًا على هذا الجهاز. لا نحفظ صورة التحويل إلا بعد إرسال الطلب.
          </p>

          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="submit"
              disabled={loading}
              className="keep-white inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#075fa9] px-5 text-sm font-extrabold text-white transition hover:bg-[#0c79d8] disabled:opacity-60"
            >
              {loading ? <LoaderCircle className="size-4 animate-spin" /> : <Send className="size-4" />}
              إرسال للتأكيد
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="inline-flex min-h-11 cursor-pointer items-center justify-center rounded-xl border border-slate-300 bg-white px-5 text-sm font-bold text-slate-700 hover:bg-slate-100 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200"
            >
              إلغاء
            </button>
          </div>
        </form>
      )}

      {notice && (
        <p className="rounded-xl border border-sky-200 bg-sky-50 p-3 text-sm font-semibold leading-6 text-sky-900 dark:border-sky-500/30 dark:bg-sky-950/60 dark:text-sky-100">
          {notice}
        </p>
      )}
    </div>
  );
}

async function compressPaymentProof(file: File) {
  if (file.type === "image/webp" && file.size <= 700_000) return file;
  try {
    const bitmap = await createImageBitmap(file);
    const maxSide = 1600;
    const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/webp", 0.82));
    return blob ? new File([blob], `${file.name.replace(/\.[^.]+$/, "")}.webp`, { type: "image/webp" }) : file;
  } catch {
    return file;
  }
}
