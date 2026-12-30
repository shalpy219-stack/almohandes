"use client";

import { useState } from "react";
import { ArrowDown, ArrowUp, GripVertical, LoaderCircle, Plus, Save, Trash2, Upload } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ServiceDirectory } from "@/components/service-directory";
import { ServiceGroupIcon } from "@/components/service-group-icon";
import { serviceIcons, type ServiceDirectory as Directory, type ServiceGroup } from "@/lib/service-groups";
import type { Product } from "@/types/product";
import { saveServiceDirectory, uploadServiceIcon } from "./actions";

const control = "w-full rounded-xl border border-white/15 bg-[#071522] px-3 py-2.5 text-sm text-white";

export function ServiceGroupManager({ initial, products, readError }: { initial: Directory; products: Product[]; readError: boolean }) {
  const [draft, setDraft] = useState(initial);
  const [selected, setSelected] = useState(initial.groups[0]?.id ?? "");
  const [search, setSearch] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [dragged, setDragged] = useState<string | null>(null);
  const active = draft.groups.find((g) => g.id === selected);
  function change(next: Directory) { setDraft(next); setDirty(true); setNotice(""); }
  function updateGroup(patch: Partial<ServiceGroup>) {
    change({ ...draft, groups: draft.groups.map((g) => g.id === selected ? { ...g, ...patch } : g) });
  }
  function move(id: string, targetIndex: number) {
    const from = draft.groups.findIndex((g) => g.id === id);
    if (from < 0 || targetIndex < 0 || targetIndex >= draft.groups.length || from === targetIndex) return;
    const next = [...draft.groups]; const [item] = next.splice(from, 1); next.splice(targetIndex, 0, item);
    change({ ...draft, groups: next });
  }
  function addGroup() {
    const group: ServiceGroup = { id: crypto.randomUUID(), title: "مجموعة جديدة", description: "", icon: "ChatGPT", iconUrl: "", visible: true, sections: [{ id: crypto.randomUUID(), title: "الاشتراكات المتاحة", productIds: [] }] };
    change({ ...draft, groups: [...draft.groups, group] }); setSelected(group.id);
  }
  async function save() {
    setBusy(true); setNotice("");
    try {
      const result = await saveServiceDirectory(draft);
      if (result.error) setNotice(result.error);
      else { setDirty(false); setNotice("تم حفظ المجموعات وظهرت التغييرات في الموقع."); }
    } catch { setNotice("تعذر الاتصال. تعديلاتك ما زالت هنا؛ حاول الحفظ مجددًا."); }
    finally { setBusy(false); }
  }
  async function upload(file?: File) {
    if (!file || !active) return;
    setBusy(true); setNotice("");
    try {
      const form = new FormData(); form.set("icon", file);
      const result = await uploadServiceIcon(form);
      if (result.error) setNotice(result.error);
      else if (result.url) updateGroup({ iconUrl: result.url });
    } catch { setNotice("تعذر رفع الصورة؛ حاول مرة أخرى."); }
    finally { setBusy(false); }
  }

  return <>
    <div className="sticky top-0 z-30 mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#1597ff]/25 bg-[#071522]/95 p-4 backdrop-blur"><span className="text-sm text-[#a2b3ca]">{dirty ? "لديك تعديلات لم تُحفظ" : "إدارة مجموعات الخدمات"}</span><Button onClick={save} disabled={busy || readError || !dirty} className="font-bold">{busy ? <LoaderCircle className="size-4 animate-spin" /> : <Save className="size-4" />} حفظ كل التغييرات</Button></div>
    {notice && <p role="status" className="mb-5 rounded-xl border border-[#1597ff]/30 bg-[#1597ff]/10 p-4 text-sm text-[#c0e5ff]">{notice}</p>}
    <fieldset disabled={busy || readError} className="min-w-0 disabled:opacity-70">
      <div className="mb-6 grid gap-4 rounded-2xl border border-white/10 bg-[#0b1f31] p-5 sm:grid-cols-2"><label className="text-sm">عنوان القسم<Input maxLength={100} value={draft.title} onChange={(e) => change({ ...draft, title: e.target.value })} className="mt-2" /></label><label className="text-sm">الوصف المختصر<Input maxLength={220} value={draft.subtitle} onChange={(e) => change({ ...draft, subtitle: e.target.value })} className="mt-2" /></label></div>
      <div className="grid items-start gap-5 lg:grid-cols-[300px_1fr]">
        <aside className="rounded-2xl border border-white/10 bg-[#0b1f31] p-4"><div className="mb-3 flex items-center justify-between"><h2 className="font-bold">المجموعات ({draft.groups.length})</h2><Button size="sm" onClick={addGroup} disabled={draft.groups.length >= 60}><Plus className="size-4" /> إضافة</Button></div><p className="mb-4 text-sm leading-6 text-[#8fa3bc]">اسحب للترتيب أو استخدم الأسهم.</p><div className="space-y-2">{draft.groups.map((g, index) => <div key={g.id} draggable onDragStart={() => setDragged(g.id)} onDragEnd={() => setDragged(null)} onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); if (dragged) move(dragged, index); setDragged(null); }} className={`flex items-center gap-2 rounded-xl border p-2 ${selected === g.id ? "border-[#1597ff] bg-[#1597ff]/10" : "border-white/10"}`}><GripVertical className="size-4 shrink-0 text-[#7191b1]" aria-hidden="true" /><button onClick={() => setSelected(g.id)} type="button" className="flex min-w-0 flex-1 items-center gap-2 text-right"><span className="size-9 shrink-0 overflow-hidden rounded-lg bg-white p-1"><ServiceGroupIcon title={g.title} icon={g.icon} iconUrl={g.iconUrl} /></span><span className="min-w-0 text-sm"><b className="block truncate">{g.title}</b><small className="text-[#8fa3bc]">{g.visible ? "ظاهر" : "مخفي"}</small></span></button><div className="flex flex-col"><button type="button" disabled={index === 0} onClick={() => move(g.id, index - 1)} aria-label={`تحريك ${g.title} لأعلى`} className="rounded p-1 hover:bg-white/10 disabled:opacity-20"><ArrowUp className="size-4" /></button><button type="button" disabled={index === draft.groups.length - 1} onClick={() => move(g.id, index + 1)} aria-label={`تحريك ${g.title} لأسفل`} className="rounded p-1 hover:bg-white/10 disabled:opacity-20"><ArrowDown className="size-4" /></button></div></div>)}</div></aside>
        {active ? <div className="rounded-2xl border border-white/10 bg-[#0b1f31] p-5 sm:p-6"><div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-xl font-black">تعديل {active.title}</h2><Button variant="destructive" size="sm" onClick={() => { if (!window.confirm(`حذف مجموعة «${active.title}»؟ الاشتراكات نفسها لن تُحذف.`)) return; const next = draft.groups.filter((g) => g.id !== active.id); change({ ...draft, groups: next }); setSelected(next[0]?.id ?? ""); }}><Trash2 className="size-4" /> حذف المجموعة</Button></div><div className="mt-5 grid gap-4 sm:grid-cols-2"><label className="text-sm">اسم المجموعة<Input maxLength={80} value={active.title} onChange={(e) => updateGroup({ title: e.target.value })} className="mt-2" /></label><label className="flex items-end gap-2 pb-2 text-sm"><input type="checkbox" checked={active.visible} onChange={(e) => updateGroup({ visible: e.target.checked })} className="size-4 accent-[#1597ff]" /> إظهار المجموعة في الموقع</label><label className="text-sm sm:col-span-2">وصف المجموعة<textarea value={active.description} maxLength={350} onChange={(e) => updateGroup({ description: e.target.value })} className={`${control} mt-2 min-h-20`} /></label><label className="text-sm">أيقونة جاهزة<select value={serviceIcons.includes(active.icon) ? active.icon : ""} onChange={(e) => updateGroup({ icon: e.target.value, iconUrl: "" })} className={`${control} mt-2`}><option value="">الأيقونة الحالية</option>{serviceIcons.map((name) => <option key={name} value={name}>{name}</option>)}</select></label><label className="text-sm"><span className="inline-flex items-center gap-2"><Upload className="size-4" /> أو رفع أيقونة خاصة</span><input type="file" accept="image/png,image/jpeg,image/webp" onChange={(e) => { void upload(e.target.files?.[0]); e.target.value = ""; }} className="mt-2 w-full text-sm file:ml-2 file:rounded-lg file:border-0 file:bg-[#1597ff] file:p-2 file:text-[#061722]" /><small className="mt-2 block text-[#8fa3bc]">PNG أو JPG أو WebP، حتى 1 ميجابايت</small></label></div>
          <div className="mt-8 flex items-center justify-between gap-2"><h3 className="font-black">العناوين والاشتراكات</h3><Button variant="outline" size="sm" disabled={active.sections.length >= 20} onClick={() => updateGroup({ sections: [...active.sections, { id: crypto.randomUUID(), title: "عنوان جديد", productIds: [] }] })}><Plus className="size-4" /> إضافة عنوان</Button></div>
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="ابحث عن اشتراك لإضافته تحت العناوين..." aria-label="البحث في الاشتراكات" className="mt-4" />
          <div className="mt-4 space-y-4">{active.sections.map((section, sectionIndex) => <div key={section.id} className="rounded-xl border border-white/10 bg-[#071522] p-4"><div className="flex gap-2"><Input aria-label="عنوان القسم" maxLength={100} value={section.title} onChange={(e) => updateGroup({ sections: active.sections.map((s) => s.id === section.id ? { ...s, title: e.target.value } : s) })} /><Button variant="ghost" size="icon" disabled={sectionIndex === 0} aria-label="تحريك العنوان لأعلى" onClick={() => { const sections = [...active.sections]; [sections[sectionIndex - 1], sections[sectionIndex]] = [sections[sectionIndex], sections[sectionIndex - 1]]; updateGroup({ sections }); }}><ArrowUp className="size-4" /></Button><Button variant="ghost" size="icon" aria-label="حذف العنوان" onClick={() => { if (window.confirm("حذف هذا العنوان من المجموعة؟")) updateGroup({ sections: active.sections.filter((s) => s.id !== section.id) }); }}><Trash2 className="size-4" /></Button></div><p className="mt-3 text-sm text-[#8fa3bc]">{section.productIds.length} اشتراك مختار — الأسعار والمدد تتحدث من كتالوج المنتجات.</p><div className="mt-3 max-h-64 space-y-1 overflow-y-auto">{products.filter((p) => `${p.name} ${p.type} ${p.duration_label}`.toLowerCase().includes(search.trim().toLowerCase())).map((p) => <label key={p.id} className={`flex cursor-pointer items-center gap-3 rounded-lg p-3 text-sm ${section.productIds.includes(p.id) ? "bg-[#1597ff]/15" : "hover:bg-white/5"}`}><input type="checkbox" checked={section.productIds.includes(p.id)} onChange={(e) => updateGroup({ sections: active.sections.map((s) => s.id !== section.id ? s : { ...s, productIds: e.target.checked ? [...s.productIds, p.id] : s.productIds.filter((id) => id !== p.id) }) })} className="size-4 shrink-0 accent-[#1597ff]" /><span className="flex-1">{p.name} <span className="text-[#8fa3bc]">· {p.type} · {p.duration_label}</span></span><b className="text-[#ffbd49]">{p.price} ج</b></label>)}</div></div>)}</div>
        </div> : <div className="rounded-2xl border border-dashed border-white/20 p-10 text-center"><p className="mb-4">أضف أول مجموعة واختر أيقونتها واشتراكاتها.</p><Button onClick={addGroup}><Plus className="size-4" /> إضافة مجموعة</Button></div>}
      </div>
    </fieldset>
    <div className="mt-10"><h2 className="text-xl font-black">معاينة مباشرة قبل الحفظ</h2><ServiceDirectory directory={draft} products={products} /></div>
  </>;
}
