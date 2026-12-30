"use client";

import { useState } from "react";
import { ImagePlus, LoaderCircle, Save, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { SiteBenefit, SiteSettings, TrustMedia } from "@/types/product";
import { deleteSiteBenefit, deleteTrustMedia, updateSiteSettings, updateTrustMedia, uploadTrustMedia, upsertSiteBenefit } from "./actions";
import { HeroOffersManager } from "./hero-offers-manager";

export function MarketingManager({ initialSettings, initialMedia, initialBenefits }: { initialSettings: SiteSettings; initialMedia: TrustMedia[]; initialBenefits: SiteBenefit[] }) {
  const [settings, setSettings] = useState(initialSettings);
  const [media, setMedia] = useState(initialMedia);
  const [benefits, setBenefits] = useState(initialBenefits);
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState("");
  const [draggedId, setDraggedId] = useState<string | null>(null);

  async function saveSettings(event: React.FormEvent) {
    event.preventDefault(); setLoading(true); setNotice("");
    const result = await updateSiteSettings(settings);
    setNotice(result.error ?? "تم حفظ إعدادات الصفحة الرئيسية."); setLoading(false);
  }
  async function upload(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setLoading(true); setNotice("");
    const result = await uploadTrustMedia(new FormData(event.currentTarget));
    if (result.error) { setNotice(result.error); setLoading(false); return; }
    window.location.reload();
  }
  async function toggleMedia(item: TrustMedia) {
    setLoading(true); const result = await updateTrustMedia(item.id, { category: item.category, alt_text: item.alt_text, sort_order: item.sort_order, is_visible: !item.is_visible });
    if (result.error) setNotice(result.error); else setMedia((current) => current.map((entry) => entry.id === item.id ? { ...entry, is_visible: !entry.is_visible } : entry)); setLoading(false);
  }
  async function removeMedia(item: TrustMedia) {
    if (!window.confirm("حذف هذه الصورة نهائيًا؟")) return;
    setLoading(true); const result = await deleteTrustMedia(item.id); if (result.error) setNotice(result.error); else setMedia((current) => current.filter((entry) => entry.id !== item.id)); setLoading(false);
  }
  async function reorderMedia(targetId: string) {
    if (!draggedId || draggedId === targetId) return;
    const from = media.findIndex((item) => item.id === draggedId);
    const to = media.findIndex((item) => item.id === targetId);
    if (from < 0 || to < 0) return;
    const next = [...media]; const [moved] = next.splice(from, 1); next.splice(to, 0, moved);
    const ordered = next.map((item, index) => ({ ...item, sort_order: index + 1 }));
    setMedia(ordered); setDraggedId(null); setLoading(true);
    const results = await Promise.all(ordered.map((item) => updateTrustMedia(item.id, { category: item.category, alt_text: item.alt_text, sort_order: item.sort_order, is_visible: item.is_visible })));
    setNotice(results.some((result) => result.error) ? "تعذر حفظ ترتيب بعض الصور." : "تم حفظ ترتيب جدار الثقة."); setLoading(false);
  }
  async function addBenefit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setLoading(true); const form = new FormData(event.currentTarget);
    const result = await upsertSiteBenefit({ title: String(form.get("title")), description: String(form.get("description")), icon_key: String(form.get("icon_key")), sort_order: Number(form.get("sort_order")), is_visible: true });
    if (result.error) { setNotice(result.error); setLoading(false); return; } window.location.reload();
  }
  async function removeBenefit(id: string) {
    if (!window.confirm("حذف نقطة القوة؟")) return; setLoading(true); const result = await deleteSiteBenefit(id); if (result.error) setNotice(result.error); else setBenefits((current) => current.filter((item) => item.id !== id)); setLoading(false);
  }

  return <div className="mt-8 space-y-6">
    <HeroOffersManager />
    {notice && <div className="rounded-xl border border-[#1597ff]/20 bg-[#1597ff]/8 px-4 py-3 text-sm text-[#bdeee2]">{notice}</div>}
    <form onSubmit={saveSettings} className="rounded-2xl border border-white/8 bg-[#0c2032]/80 p-6">
      <div className="flex items-center justify-between"><div><h2 className="text-xl font-black text-white">إعدادات الثقة والعرض</h2><p className="mt-1 text-sm text-[#71869f]">تحكم في الأرقام الأساسية وطريقة عرض الصفحة.</p></div>{loading && <LoaderCircle className="animate-spin text-[#1597ff]" />}</div>
      <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Label text="الرقم الأساسي للعملاء"><Input type="number" min="0" value={settings.customer_base} onChange={(e) => setSettings({ ...settings, customer_base: Number(e.target.value) })} /></Label>
        <Label text="الرقم الأساسي للاشتراكات المكتملة"><Input type="number" min="0" value={settings.subscription_base} onChange={(e) => setSettings({ ...settings, subscription_base: Number(e.target.value) })} /></Label>
        <Label text="عدد التقييمات الأساسي"><Input type="number" min="0" value={settings.rating_base_count} onChange={(e) => setSettings({ ...settings, rating_base_count: Number(e.target.value) })} /></Label>
        <Label text="متوسط التقييم الأساسي"><Input type="number" min="0" max="5" step="0.1" value={settings.rating_base_average} onChange={(e) => setSettings({ ...settings, rating_base_average: Number(e.target.value) })} /></Label>
        <Label text="الاشتراكات المميزة"><select value={settings.featured_mode} onChange={(e) => setSettings({ ...settings, featured_mode: e.target.value as "auto" | "manual" })} className="h-9 w-full rounded-lg border border-white/10 bg-[#071522] px-3 text-sm text-white"><option value="manual">يدوي</option><option value="auto">تلقائي — الأكثر مبيعًا</option></select></Label>
        <Label text="تخطيط جدار الثقة"><select value={settings.trust_wall_layout} onChange={(e) => setSettings({ ...settings, trust_wall_layout: e.target.value as "grid" | "slider" })} className="h-9 w-full rounded-lg border border-white/10 bg-[#071522] px-3 text-sm text-white"><option value="grid">شبكة</option><option value="slider">سلايدر</option></select></Label>
        <Label text="أقصى عدد للصور"><Input type="number" min="1" max="30" value={settings.trust_wall_limit} onChange={(e) => setSettings({ ...settings, trust_wall_limit: Number(e.target.value) })} /></Label>
      </div><Button type="submit" className="mt-5 font-black" disabled={loading}><Save /> حفظ الإعدادات</Button>
    </form>

    <div className="grid gap-6 xl:grid-cols-[340px_1fr]">
      <form onSubmit={upload} className="h-fit rounded-2xl border border-white/8 bg-[#0c2032]/80 p-6"><h2 className="text-xl font-black text-white">إضافة صورة ثقة</h2><div className="mt-5 space-y-4"><Label text="الصورة"><Input name="file" type="file" accept="image/jpeg,image/png,image/webp" required /></Label><Label text="التصنيف"><select name="category" className="h-9 w-full rounded-lg border border-white/10 bg-[#071522] px-3 text-sm text-white"><option value="testimonial">شهادة عميل</option><option value="payment">إثبات دفع</option></select></Label><Label text="وصف الصورة"><Input name="alt_text" placeholder="رسالة شكر من عميل" /></Label><Label text="الترتيب"><Input name="sort_order" type="number" defaultValue="0" /></Label><Button type="submit" disabled={loading} className="w-full font-black"><ImagePlus /> رفع ونشر</Button></div></form>
      <div className="rounded-2xl border border-white/8 bg-[#0c2032]/80 p-6"><h2 className="text-xl font-black text-white">جدار الثقة ({media.length})</h2><p className="mt-1 text-xs text-[#71869f]">اسحب أي صورة وضعها في مكانها الجديد لحفظ الترتيب.</p>{media.length ? <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{media.map((item) => <div key={item.id} draggable onDragStart={() => setDraggedId(item.id)} onDragOver={(event) => event.preventDefault()} onDrop={() => reorderMedia(item.id)} className={`cursor-move overflow-hidden rounded-xl border bg-[#071522] transition ${draggedId === item.id ? "border-[#1597ff] opacity-60" : "border-white/8"}`}><img src={item.image_url} alt={item.alt_text} className="aspect-[4/3] w-full object-cover" draggable={false} /><div className="p-3"><p className="truncate text-sm font-bold text-white">{item.alt_text}</p><p className="mt-1 text-xs text-[#71869f]">{item.category === "payment" ? "إثبات دفع" : "شهادة عميل"}</p><div className="mt-3 flex gap-2"><Button size="sm" variant="outline" onClick={() => toggleMedia(item)}>{item.is_visible ? "إخفاء" : "إظهار"}</Button><Button size="icon-sm" variant="destructive" onClick={() => removeMedia(item)}><Trash2 /></Button></div></div></div>)}</div> : <p className="mt-8 text-sm text-[#71869f]">ارفع أول شهادة عميل أو إثبات دفع ليظهر القسم في الموقع.</p>}</div>
    </div>

    <div className="grid gap-6 xl:grid-cols-[340px_1fr]"><form onSubmit={addBenefit} className="h-fit rounded-2xl border border-white/8 bg-[#0c2032]/80 p-6"><h2 className="text-xl font-black text-white">إضافة نقطة قوة</h2><div className="mt-5 space-y-4"><Label text="العنوان"><Input name="title" required /></Label><Label text="الوصف"><Input name="description" required /></Label><Label text="الأيقونة"><select name="icon_key" className="h-9 w-full rounded-lg border border-white/10 bg-[#071522] px-3 text-sm text-white"><option value="zap">تفعيل سريع</option><option value="headphones">دعم</option><option value="shield">ضمان</option><option value="boxes">باقات</option><option value="sparkles">تميز</option></select></Label><Label text="الترتيب"><Input name="sort_order" type="number" defaultValue={benefits.length + 1} /></Label><Button type="submit" disabled={loading} className="w-full font-black"><Save /> إضافة</Button></div></form><div className="rounded-2xl border border-white/8 bg-[#0c2032]/80 p-6"><h2 className="text-xl font-black text-white">لماذا تختار المهندس؟</h2><div className="mt-5 grid gap-3 sm:grid-cols-2">{benefits.map((item) => <div key={item.id} className="flex items-start justify-between gap-3 rounded-xl border border-white/8 p-4"><div><p className="font-black text-white">{item.title}</p><p className="mt-1 text-sm text-[#8196af]">{item.description}</p></div><Button size="icon-sm" variant="destructive" onClick={() => removeBenefit(item.id)}><Trash2 /></Button></div>)}</div></div></div>
  </div>;
}

function Label({ text, children }: { text: string; children: React.ReactNode }) { return <label className="block text-sm text-[#a7b7ca]">{text}<span className="mt-2 block">{children}</span></label>; }
