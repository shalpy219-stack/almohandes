"use client";

import { useEffect, useRef, useState } from "react";
import { Check, CircleDollarSign, Copy, ImagePlus, LoaderCircle, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { Product } from "@/types/product";
import { createPendingOrder, purchaseWithWallet } from "./actions";
import { AddToCartButton, WishlistButton } from "@/components/product-card";

export function PurchasePanel({ product, cashNumber }: { product: Product; cashNumber: string }) {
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

  async function copyCashNumber() {
    await navigator.clipboard.writeText(cashNumber);
    setCopied(true); window.setTimeout(() => setCopied(false), 1800);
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
    setLoading(true); setNotice("");
    const result = await purchaseWithWallet(product.slug, walletIdempotencyKey.current); setLoading(false);
    if (result.needsLogin) return void (window.location.href = `/login?next=/products/${product.slug}`);
    if (result.error) return setNotice(result.error);
    window.location.href = `/order-success?product=${encodeURIComponent(product.name)}&method=wallet`;
  }

  return <div className="mt-9 w-full">
    <div className="mb-3 flex flex-wrap items-center gap-2"><AddToCartButton product={product} /><WishlistButton productId={product.id} className="purchase-wishlist" /></div>
    {!open ? <div className="flex flex-wrap gap-2"><Button onClick={() => setOpen(true)} className="h-12 rounded-xl bg-[#ffad1f] px-6 font-black text-[#160d00] hover:bg-[#ffc45b]"><Send className="size-4" /> شراء عبر فودافون كاش</Button><Button onClick={payFromWallet} disabled={loading} variant="outline" className="h-12 rounded-xl px-6 font-black"><CircleDollarSign /> الدفع من المحفظة</Button></div> : <form onSubmit={submit} className="rounded-2xl border border-[#ffad1f]/25 bg-[#ffad1f]/[.045] p-5"><p className="font-black text-white">تأكيد طلب فودافون كاش</p><p className="mt-1 text-sm text-[#98aac1]">حوّل قيمة الاشتراك إلى الرقم التالي، ثم اكتب رقم الهاتف الذي دفعت منه وارفع لقطة التحويل.</p><div className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-[#ffad1f]/25 bg-[#071522] p-4"><div><p className="text-xs text-[#8da2bb]">رقم فودافون كاش للتحويل</p><strong className="mt-1 block text-xlr text-[#ffbd49]" dir="ltr">{cashNumber}</strong></div><Button type="button" variant="outline" onClick={copyCashNumber}>{copied ? <Check className="text-emerald-300" /> : <Copy />}{copied ? "تم النسخ" : "نسخ"}</Button></div><div className="mt-4 grid gap-3 sm:grid-cols-2"><label className="text-sm text-[#aebed2]">رقم الهاتف الذي حوّلت منه<Input required inputMode="tel" value={phone} onChange={(event) => setPhone(event.target.value)} placeholder="01xxxxxxxxx" className="mt-2 h-11 bg-[#071522]" dir="ltr" /></label><label className="text-sm text-[#aebed2]">المبلغ المدفوع<Input required type="number" min="1" value={amount} onChange={(event) => setAmount(event.target.value)} className="mt-2 h-11 bg-[#071522]" /></label></div><label className="mt-4 block cursor-pointer rounded-xl border border-dashed border-[#1597ff]/30 bg-[#071522]/80 p-4 text-sm text-[#aebed2] transition hover:border-[#1597ff]/60"><span className="flex items-center gap-2 font-bold text-white"><ImagePlus className="size-5 text-[#1597ff]" /> صورة إثبات التحويل</span><span className="mt-1 block text-xs leading-5 text-[#71869f]">JPG أو PNG أو WebP — يتم ضغطها وتحويلها إلى WebP قبل الرفع.</span><input required type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => setProof(event.target.files?.[0] ?? null)} className="mt-3 block w-full text-xs file:ml-3 file:rounded-lg file:border-0 file:bg-[#1597ff] file:px-3 file:py-2 file:font-bold file:text-[#061722]" />{proof && <span className="mt-2 block text-xs text-emerald-200">تم اختيار: {proof.name}</span>}</label><p className="mt-3 text-xs leading-5 text-[#71869f]">رقم الهاتف والمبلغ محفوظان تلقائيًا على هذا الجهاز إذا خرجت من الصفحة. لأمانك لا نحفظ صورة التحويل إلا بعد إرسال الطلب.</p><div className="mt-4 flex flex-wrap gap-2"><Button type="submit" disabled={loading} className="h-11 font-black">{loading ? <LoaderCircle className="animate-spin" /> : <Send />} إرسال للتأكيد</Button><Button type="button" variant="outline" className="h-11" onClick={() => setOpen(false)}>إلغاء</Button></div></form>}
    {notice && <p className="mt-3 rounded-xl border border-[#1597ff]/20 bg-[#1597ff]/8 p-3 text-sm leading-6 text-[#c8e9ff]">{notice}</p>}
  </div>;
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
