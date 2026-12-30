"use client";

import { useEffect, useRef, useState } from "react";
import { CircleDollarSign, Gift, ImagePlus, LoaderCircle, Plus, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { WalletDeposit } from "@/lib/data";
import { requestMissingSubscription, requestWalletDeposit } from "./actions";

export function WalletPanel({ balance, deposits }: { balance: number; deposits: WalletDeposit[] }) {
  const cashNumber = "01029503746";
  const [depositOpen, setDepositOpen] = useState(false);
  const [requestOpen, setRequestOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState("");
  const [depositAmount, setDepositAmount] = useState("");
  const [last4, setLast4] = useState("");
  const [depositProof, setDepositProof] = useState<File | null>(null);
  const draftKey = "al-mohandes:wallet-deposit";
  const depositIdempotencyKey = useRef(crypto.randomUUID());

  useEffect(() => {
    try {
      const saved = JSON.parse(window.localStorage.getItem(draftKey) ?? "null") as { amount?: string; last4?: string; savedAt?: number } | null;
      if (saved && (!saved.savedAt || Date.now() - saved.savedAt > 60 * 60 * 1000)) {
        window.localStorage.removeItem(draftKey);
        return;
      }
      if (saved?.amount) setDepositAmount(saved.amount);
      if (saved?.last4) setLast4(saved.last4);
    } catch {
      // Ignore invalid local drafts.
    }
  }, []);

  useEffect(() => {
    try { window.localStorage.setItem(draftKey, JSON.stringify({ amount: depositAmount, last4, savedAt: Date.now() })); } catch {}
  }, [depositAmount, last4]);

  async function submitDeposit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!depositProof) return setNotice("ارفع صورة إثبات التحويل أولًا.");
    setLoading(true); setNotice("");
    const proofData = new FormData(); proofData.set("proof", depositProof);
    const result = await requestWalletDeposit(Number(depositAmount), last4, depositIdempotencyKey.current, proofData); setLoading(false);
    if (result.error) return setNotice(result.error);
    window.localStorage.removeItem(draftKey); setNotice("تم إرسال طلب الإيداع للمراجعة."); setDepositOpen(false); window.location.reload();
  }
  async function submitRequest(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setLoading(true); setNotice(""); const form = new FormData(event.currentTarget);
    const result = await requestMissingSubscription(String(form.get("service")), String(form.get("notes"))); setLoading(false);
    if (result.error) return setNotice(result.error); setNotice("وصل طلبك، وسنراجع توفير الخدمة."); setRequestOpen(false);
  }
  const labels = { pending: "قيد المراجعة", confirmed: "تمت الإضافة", rejected: "مرفوض" };
  return <section id="wallet" className="tabular-nums mt-10 scroll-mt-28 grid gap-5 lg:grid-cols-[1.05fr_.95fr]">
    <div className="rounded-[1.5rem] border border-[#1597ff]/25 bg-[linear-gradient(135deg,rgba(21,151,255,.14),rgba(7,21,34,.92))] p-6"><div className="flex items-start justify-between"><span className="grid size-12 place-items-center rounded-xl bg-[#1597ff]/15 text-[#67bcff]"><CircleDollarSign /></span><span className="rounded-full bg-emerald-300/10 px-3 py-1 text-xs font-bold text-emerald-200">رصيد آمن</span></div><p className="mt-6 text-sm text-[#8fa3bc]">رصيد محفظتي</p><p className="mt-1 text-4xl font-black text-white">{balance.toLocaleString("ar-EG")} <small className="text-base text-[#ffbd49]">جنيه</small></p><div className="mt-6 flex flex-wrap gap-2"><Button onClick={() => setDepositOpen(!depositOpen)} className="font-black"><Plus /> إيداع رصيد</Button><Button variant="outline" onClick={() => setRequestOpen(!requestOpen)}><Send /> اطلب اشتراكًا</Button></div>{depositOpen && <form onSubmit={submitDeposit} className="mt-5 grid gap-3 rounded-xl border border-white/8 bg-[#071522]/70 p-4 sm:grid-cols-2"><p className="sm:col-span-2 rounded-lg border border-[#ffad1f]/20 bg-[#ffad1f]/5 p-3 text-sm text-[#cbd8e8]">حوّل إلى <b className="text-[#ffbd49]" dir="ltr">{cashNumber}</b> ثم أرسل بيانات العملية.</p><label className="text-sm text-[#a6b7ca]">المبلغ<Input name="amount" value={depositAmount} onChange={(event) => setDepositAmount(event.target.value)} type="number" min="10" required className="mt-2 bg-[#06111e]" /></label><label className="text-sm text-[#a6b7ca]">آخر 4 أرقام<Input name="last4" value={last4} onChange={(event) => setLast4(event.target.value.replace(/\D/g, "").slice(0, 4))} inputMode="numeric" maxLength={4} required className="mt-2 bg-[#06111e]" dir="ltr" /></label><label className="sm:col-span-2 rounded-xl border border-dashed border-[#1597ff]/30 p-3 text-sm text-[#a6b7ca]"><span className="flex items-center gap-2 font-bold text-white"><ImagePlus className="size-4 text-[#1597ff]" /> صورة إثبات التحويل</span><input required type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => setDepositProof(event.target.files?.[0] ?? null)} className="mt-3 block w-full text-xs file:ml-3 file:rounded-lg file:border-0 file:bg-[#1597ff] file:px-3 file:py-2 file:font-bold file:text-[#061722]" /></label><div className="sm:col-span-2 flex items-center justify-between"><p className="text-xs text-[#8196af]"><Gift className="ml-1 inline size-3.5 text-[#ffad1f]" /> 500ج = +25ج، و1000ج = +75ج بعد التأكيد.</p><Button disabled={loading} type="submit">{loading ? <LoaderCircle className="animate-spin" /> : "إرسال"}</Button></div></form>}{requestOpen && <form onSubmit={submitRequest} className="mt-5 grid gap-3 rounded-xl border border-white/8 bg-[#071522]/70 p-4"><Input name="service" required placeholder="اسم الاشتراك المطلوب" className="bg-[#06111e]" /><textarea name="notes" placeholder="ملاحظات اختيارية" className="min-h-20 rounded-lg border border-white/10 bg-[#06111e] p-3 text-sm text-white" /><Button disabled={loading} type="submit" className="w-fit">إرسال الطلب</Button></form>}{notice && <p className="mt-4 text-sm text-[#bdeee2]">{notice}</p>}</div>
    <div className="rounded-[1.5rem] border border-white/8 bg-[#0c2032]/80 p-6"><h2 className="text-xl font-black text-white">آخر عمليات الإيداع</h2><div className="mt-4 space-y-3">{deposits.length ? deposits.map((deposit) => <div key={deposit.id} className="flex items-center justify-between rounded-xl border border-white/7 p-3"><div><b className="text-white">{deposit.amount} جنيه</b><p className="mt-1 text-xs text-[#71869f]">الهاتف ينتهي بـ {deposit.phone_last4}</p></div><span className="rounded-full bg-white/6 px-2.5 py-1 text-xs text-[#a9bacd]">{labels[deposit.status]}</span></div>) : <p className="rounded-xl border border-dashed border-white/10 p-8 text-center text-sm text-[#71869f]">لا توجد طلبات إيداع بعد.</p>}</div></div>
  </section>;
}
