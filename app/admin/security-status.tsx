import Link from "next/link";
import { Activity, FileClock, ShieldCheck, TriangleAlert } from "lucide-react";
import { getAuthorizedAdminSessionClient } from "@/lib/admin-data";

export async function SecurityStatus() {
  const admin = await getAuthorizedAdminSessionClient();
  if (!admin) return null;
  const [auditResult, errorResult] = await Promise.all([
    admin.from("admin_audit_logs").select("id, action, entity_type, created_at").order("created_at", { ascending: false }).limit(5),
    admin.from("system_error_events").select("id, context, created_at").order("created_at", { ascending: false }).limit(5),
  ]);
  const migrationReady = !auditResult.error && !errorResult.error;
  const serverKeyReady = Boolean(process.env.DATABASE_URL || process.env.DATABASE_URL);
  const ready = migrationReady && serverKeyReady;
  return <section className="mx-auto mt-5 max-w-7xl px-5 lg:px-8">
    <div className={`rounded-2xl border p-5 ${ready ? "border-emerald-300/20 bg-emerald-300/[.045]" : "border-amber-300/25 bg-amber-300/[.055]"}`}>
      <div className="flex flex-wrap items-start justify-between gap-4"><div><p className={`flex items-center gap-2 text-sm font-bold ${ready ? "text-emerald-200" : "text-amber-200"}`}>{ready ? <ShieldCheck className="size-4" /> : <TriangleAlert className="size-4" />}{ready ? "الحماية والمراقبة تعمل" : "إعداد الحماية لم يكتمل بعد"}</p><p className="mt-2 text-sm leading-6 text-[#91a5bd]">{!migrationReady ? "شغّل ملف تحديث قاعدة البيانات 0013_security_reliability.sql في Supabase." : !serverKeyReady ? "أضف DATABASE_URL إلى متغيرات بيئة الاستضافة لتفعيل العمليات الآمنة وحدود الطلبات." : "سجل عمليات الأدمن والأخطاء التشغيلية متاح للمراجعة، مع فحص صحة للخدمة."}</p></div><Link href="/api/health" target="_blank" className="inline-flex items-center gap-2 rounded-xl border border-white/10 px-4 py-2 text-sm font-bold text-[#9dd5ff]"><Activity className="size-4" /> فحص حالة الموقع</Link></div>
      {migrationReady && <div className="mt-5 grid gap-4 md:grid-cols-2"><div className="rounded-xl border border-white/8 bg-[#071522]/60 p-4"><h3 className="flex items-center gap-2 font-bold text-white"><FileClock className="size-4 text-[#67bcff]" /> آخر عمليات الإدارة</h3><div className="mt-3 space-y-2">{(auditResult.data ?? []).map((item: any) => <p key={item.id} className="flex justify-between gap-3 text-xs text-[#91a5bd]"><span>{item.action} · {item.entity_type}</span><time>{new Date(item.created_at).toLocaleString("ar-EG")}</time></p>)}{!auditResult.data?.length && <p className="text-xs text-[#71869f]">لا توجد عمليات مسجلة بعد.</p>}</div></div><div className="rounded-xl border border-white/8 bg-[#071522]/60 p-4"><h3 className="flex items-center gap-2 font-bold text-white"><TriangleAlert className="size-4 text-amber-200" /> آخر الأخطاء</h3><div className="mt-3 space-y-2">{(errorResult.data ?? []).map((item: any) => <p key={item.id} className="flex justify-between gap-3 text-xs text-[#91a5bd]"><span>{item.context}</span><time>{new Date(item.created_at).toLocaleString("ar-EG")}</time></p>)}{!errorResult.data?.length && <p className="text-xs text-emerald-200">لا توجد أخطاء مسجلة.</p>}</div></div></div>}
    </div>
  </section>;
}
