"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { ArrowDown, ArrowUp, ImagePlus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { HeroOffer } from "@/lib/hero-offers";
import { createHeroOffer, deleteHeroOffer, listHeroOffers, updateHeroOffer } from "./actions";

export function HeroOffersManager() {
  const [offers, setOffers] = useState<HeroOffer[]>([]);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  useEffect(() => {
    void listHeroOffers().then((result) => {
      if (result.error) setNotice(result.error);
      else setOffers(result.data as HeroOffer[]);
    });
  }, []);
  const refresh = async () => {
    const result = await listHeroOffers();
    if (result.error) setNotice(result.error);
    else setOffers(result.data as HeroOffer[]);
  };
  const create = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    setBusy(true); setNotice("");
    const result = await createHeroOffer(new FormData(form));
    if (result.error) setNotice(result.error);
    else { form.reset(); setNotice("تم نشر العرض."); await refresh(); }
    setBusy(false);
  };
  const save = async (offer: HeroOffer) => {
    setBusy(true);
    const result = await updateHeroOffer(offer.id, offer);
    setNotice(result.error ?? "تم حفظ العرض.");
    if (!result.error) await refresh();
    setBusy(false);
  };
  const remove = async (offer: HeroOffer) => {
    if (!window.confirm("حذف هذا العرض؟")) return;
    setBusy(true);
    const result = await deleteHeroOffer(offer.id);
    setNotice(result.error ?? "تم حذف العرض.");
    if (!result.error) await refresh();
    setBusy(false);
  };
  const move = async (index: number, direction: -1 | 1) => {
    const other = index + direction;
    if (other < 0 || other >= offers.length) return;
    setBusy(true);
    const a = offers[index], b = offers[other];
    const results = await Promise.all([
      updateHeroOffer(a.id, { ...a, sort_order: b.sort_order === a.sort_order ? other : b.sort_order }),
      updateHeroOffer(b.id, { ...b, sort_order: a.sort_order === b.sort_order ? index : a.sort_order }),
    ]);
    setNotice(results.some((result) => result.error) ? "تعذر تغيير الترتيب." : "تم تغيير الترتيب.");
    await refresh(); setBusy(false);
  };
  const change = (id: string, patch: Partial<HeroOffer>) =>
    setOffers((current) => current.map((offer) => offer.id === id ? { ...offer, ...patch } : offer));

  return <section className="rounded-2xl border border-white/8 bg-[#0c2032]/80 p-6">
    <h2 className="text-xl font-black text-white">صور عروض الواجهة الرئيسية</h2>
    <p className="mt-1 text-sm text-[#9eb0c9]">تظهر العروض النشطة داخل شاشة البداية. يمكن رفع صورة أو إدخال رابط صورة HTTPS.</p>
    {notice && <p role="status" className="mt-4 rounded-lg border border-[#1597ff]/30 p-3 text-sm text-[#bdeee2]">{notice}</p>}
    <form onSubmit={create} className="mt-6 grid gap-3 rounded-xl border border-white/10 p-4 md:grid-cols-2">
      <label className="text-sm text-white">صورة العرض<Input name="file" type="file" accept="image/jpeg,image/png,image/webp" className="mt-2" /></label>
      <label className="text-sm text-white">أو رابط الصورة<Input name="image_url" type="url" placeholder="https://..." className="mt-2" /></label>
      <label className="text-sm text-white">العنوان<Input name="title" maxLength={100} className="mt-2" /></label>
      <label className="text-sm text-white">وصف قصير<Input name="subtitle" maxLength={160} className="mt-2" /></label>
      <label className="text-sm text-white">رابط الانتقال<Input name="target_url" placeholder="/bundles أو https://..." className="mt-2" /></label>
      <label className="text-sm text-white">الترتيب<Input name="sort_order" type="number" defaultValue={offers.length + 1} className="mt-2" /></label>
      <label className="flex items-center gap-2 text-sm text-white"><input name="is_active" type="checkbox" defaultChecked /> نشط</label>
      <Button type="submit" disabled={busy} className="justify-self-start"><ImagePlus /> إضافة العرض</Button>
    </form>
    {offers.length ? <div className="mt-6 grid gap-4 lg:grid-cols-2">{offers.map((offer, index) =>
      <div key={offer.id} className="overflow-hidden rounded-xl border border-white/10 bg-[#071522]">
        <Image unoptimized src={offer.image_url} alt={offer.title || "معاينة العرض"} width={800} height={350} className="aspect-[16/7] w-full object-cover" />
        <div className="grid gap-3 p-4">
          <label className="text-xs text-[#9eb0c9]">العنوان<Input value={offer.title} onChange={(event) => change(offer.id, { title: event.target.value })} className="mt-1" /></label>
          <label className="text-xs text-[#9eb0c9]">وصف قصير<Input value={offer.subtitle} onChange={(event) => change(offer.id, { subtitle: event.target.value })} className="mt-1" /></label>
          <label className="text-xs text-[#9eb0c9]">الرابط<Input value={offer.target_url} onChange={(event) => change(offer.id, { target_url: event.target.value })} className="mt-1" /></label>
          <div className="flex flex-wrap items-center gap-2">
            <label className="flex items-center gap-2 text-sm text-white"><input type="checkbox" checked={offer.is_active} onChange={(event) => change(offer.id, { is_active: event.target.checked })} /> نشط</label>
            <Input type="number" aria-label="ترتيب العرض" value={offer.sort_order} onChange={(event) => change(offer.id, { sort_order: Number(event.target.value) })} className="w-20" />
            <Button type="button" size="icon-sm" variant="outline" disabled={busy || index === 0} onClick={() => move(index, -1)} aria-label="تحريك للأعلى"><ArrowUp /></Button>
            <Button type="button" size="icon-sm" variant="outline" disabled={busy || index === offers.length - 1} onClick={() => move(index, 1)} aria-label="تحريك للأسفل"><ArrowDown /></Button>
            <Button type="button" disabled={busy} onClick={() => save(offer)}>حفظ</Button>
            <Button type="button" size="icon-sm" variant="destructive" disabled={busy} onClick={() => remove(offer)} aria-label="حذف العرض"><Trash2 /></Button>
          </div>
        </div>
      </div>)}</div> : <p className="mt-5 text-sm text-[#9eb0c9]">لا توجد عروض بعد. يعرض الموقع صورة العضوية الافتراضية حتى تضيف أول عرض.</p>}
  </section>;
}
