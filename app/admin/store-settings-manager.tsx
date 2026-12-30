"use client";
import { useState } from "react";
import { Clock3, MessageCircle, Save, Send, Settings2 } from "lucide-react";
import type { StoreSettings, CurrencyCode } from "@/lib/store-settings";
import { saveStoreSettings } from "./actions";

const rateCodes: CurrencyCode[] = ["USD","SAR","AED","KWD","QAR","OMR","BHD","JOD"];
export function StoreSettingsManager({ initial, demo }: { initial: StoreSettings; demo: boolean }) {
  const [draft, setDraft] = useState(initial); const [status, setStatus] = useState(""); const [saving, setSaving] = useState(false);
  const set = <K extends keyof StoreSettings>(key: K, value: StoreSettings[K]) => setDraft((current) => ({ ...current, [key]: value }));
  async function submit(event: React.FormEvent) { event.preventDefault(); setSaving(true); setStatus(""); try { if (!demo) { const result = await saveStoreSettings(draft); if (result.error) throw new Error(result.error); } setStatus(demo ? "تم تحديث المعاينة محليًا." : "تم حفظ الإعدادات وتحديث المتجر."); } catch (error) { setStatus(error instanceof Error ? error.message : "تعذر الحفظ"); } finally { setSaving(false); } }
  return <form onSubmit={submit} className="admin-store-settings">
    <div className="admin-settings-heading"><div><p><Settings2 /> إعدادات المتجر والتواصل</p><h2>تحكم كامل من داخل المنصة</h2></div><button disabled={saving}><Save /> {saving ? "جارٍ الحفظ..." : "حفظ وتطبيق فورًا"}</button></div>
    {status && <p className="admin-settings-status">{status}</p>}
    <div className="admin-settings-grid">
      <section><h3><Clock3 /> مواعيد العمل</h3><label>السطر الرئيسي<input value={draft.working_hours_primary} onChange={(e)=>set("working_hours_primary",e.target.value)} /></label><label>الملاحظة<input value={draft.working_hours_note} onChange={(e)=>set("working_hours_note",e.target.value)} /></label><Toggle label="عرض المواعيد في Header" checked={draft.show_working_hours} onChange={(v)=>set("show_working_hours",v)} /></section>
      <section><h3><MessageCircle /> قنوات التواصل</h3><label>رابط WhatsApp<input dir="ltr" value={draft.whatsapp_url} onChange={(e)=>set("whatsapp_url",e.target.value)} /></label><Toggle label="تفعيل WhatsApp" checked={draft.whatsapp_enabled} onChange={(v)=>set("whatsapp_enabled",v)} /><label>رابط Telegram<input dir="ltr" value={draft.telegram_url} onChange={(e)=>set("telegram_url",e.target.value)} /></label><Toggle label="تفعيل Telegram" checked={draft.telegram_enabled} onChange={(v)=>set("telegram_enabled",v)} /><Toggle label="إظهار أزرار التواصل العائمة" checked={draft.floating_chat_enabled} onChange={(v)=>set("floating_chat_enabled",v)} /></section>
      <section className="admin-rates"><h3><Send /> العملات</h3><Toggle label="تحديد العملة تلقائيًا حسب الدولة (IP)" checked={draft.auto_currency_enabled} onChange={(v)=>set("auto_currency_enabled",v)} /><label>العملة الافتراضية<select value={draft.default_currency} onChange={(e)=>set("default_currency",e.target.value as CurrencyCode)}>{["EGP","SAR","AED","KWD","USD"].map((c) =><option key={c}>{c}</option>)}</select></label><div className="rate-grid">{rateCodes.map((code) =><label key={code}>1 {code} = EGP<input type="number" min="0.0001" step="0.0001" value={draft.exchange_rates[code]} onChange={(e)=>setDraft((current)=>({...current,exchange_rates:{...current.exchange_rates,[code]:Number(e.target.value)}}))} /></label>)}</div></section>
      <section><h3><Settings2 /> الثيم الافتراضي</h3><label>للزوار الجدد<select value={draft.default_theme} onChange={(e)=>set("default_theme",e.target.value as "light"|"dark")}><option value="light">Light Mode</option><option value="dark">Dark Mode</option></select></label><p className="settings-preview">المعاينة: {draft.default_currency} · {draft.default_theme === "light" ? "خلفية Porcelain فاتحة" : "Obsidian داكنة"}</p></section>
    </div>
  </form>;
}
function Toggle({ label, checked, onChange }: { label:string; checked:boolean; onChange:(value:boolean)=>void }) { return <label className="settings-toggle"><input type="checkbox" checked={checked} onChange={(e)=>onChange(e.target.checked)} /><span>{label}</span></label>; }
