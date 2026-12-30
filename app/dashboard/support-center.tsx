"use client";

import { useState } from "react";
import { Headphones, LoaderCircle, MessageSquarePlus, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { UserSupportTicket } from "@/lib/data";
import { createSupportTicket } from "./actions";

export function SupportCenter({ initialTickets }: { initialTickets: UserSupportTicket[] }) {
  const [tickets, setTickets] = useState(initialTickets);
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState("");

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setNotice("");
    const result = await createSupportTicket(subject, message);
    if (result.error) setNotice(result.error);
    else if (result.data) {
      setTickets((current) => [result.data as UserSupportTicket, ...current]);
      setSubject("");
      setMessage("");
      setNotice("تم إرسال تذكرتك، وسيرد عليك فريق المهندس هنا.");
    }
    setLoading(false);
  }

  const labels = { open: "مفتوحة", in_progress: "قيد المعالجة", closed: "مغلقة" };
  return <section className="mt-12" id="support">
    <div className="mb-5"><p className="flex items-center gap-2 text-sm font-bold text-[#1597ff]"><Headphones className="size-4" /> مركز الدعم</p><h2 className="mt-2 text-2xl font-black text-white">تذاكر الدعم الفني</h2><p className="mt-2 text-sm text-[#8196af]">أرسل مشكلتك وتابع رد فريقنا من نفس الصفحة.</p></div>
    <div className="grid gap-6 lg:grid-cols-[360px_1fr]">
      <form onSubmit={submit} className="h-fit rounded-2xl border border-white/8 bg-[#0c2032]/80 p-5"><h3 className="flex items-center gap-2 font-black text-white"><MessageSquarePlus className="size-5 text-[#1597ff]" /> تذكرة جديدة</h3><label className="mt-5 block text-sm text-[#a7b7ca]">عنوان المشكلة<Input required minLength={3} maxLength={140} value={subject} onChange={(event) => setSubject(event.target.value)} className="mt-2 h-11 bg-[#071522]" placeholder="مثال: مشكلة في بيانات الدخول" /></label><label className="mt-4 block text-sm text-[#a7b7ca]">التفاصيل<textarea required minLength={5} maxLength={4000} value={message} onChange={(event) => setMessage(event.target.value)} className="mt-2 min-h-32 w-full rounded-lg border border-white/10 bg-[#071522] p-3 text-sm text-white" placeholder="اشرح المشكلة بالتفصيل..." /></label><Button type="submit" disabled={loading} className="mt-4 h-11 w-full font-black">{loading ? <LoaderCircle className="animate-spin" /> : <Send />} إرسال التذكرة</Button>{notice && <p className="mt-3 text-sm leading-6 text-[#bdeee2]">{notice}</p>}</form>
      <div className="space-y-4">{tickets.length ? tickets.map((ticket) => <article key={ticket.id} className="rounded-2xl border border-white/8 bg-[#0c2032]/80 p-5"><div className="flex flex-wrap items-start justify-between gap-3"><div><h3 className="font-black text-white">{ticket.subject}</h3><p className="mt-1 text-xs text-[#71869f]">{new Date(ticket.created_at).toLocaleDateString("ar-EG")}</p></div><span className={`rounded-full px-3 py-1 text-xs font-bold ${ticket.status === "open" ? "bg-amber-300/10 text-amber-200" : ticket.status === "in_progress" ? "bg-[#1597ff]/10 text-[#67bcff]" : "bg-emerald-300/10 text-emerald-200"}`}>{labels[ticket.status]}</span></div><p className="mt-4 text-sm leading-7 text-[#aebdce]">{ticket.message}</p>{ticket.admin_reply && <div className="mt-4 rounded-xl border border-[#1597ff]/15 bg-[#1597ff]/6 p-4"><p className="text-xs font-bold text-[#1597ff]">رد فريق المهندس</p><p className="mt-2 text-sm leading-7 text-[#d4deeb]">{ticket.admin_reply}</p></div>}</article>) : <div className="rounded-2xl border border-dashed border-white/10 p-12 text-center text-[#71869f]">لم تفتح أي تذاكر دعم بعد.</div>}</div>
    </div>
  </section>;
}
