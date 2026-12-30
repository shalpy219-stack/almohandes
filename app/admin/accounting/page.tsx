import Link from "next/link";
import {
  ArrowRight,
  BadgeDollarSign,
  Building2,
  CircleDollarSign,
  Landmark,
  LockKeyhole,
  MinusCircle,
  PlusCircle,
  TrendingUp,
  WalletCards,
} from "lucide-react";
import { Navbar } from "@/components/navbar";
import { SiteFooter } from "@/components/site-footer";
import { getAccountingData, type AccountingExpense, type AccountingRevenue, type AccountingSupplier } from "@/lib/accounting-data";
import { AccountingPrintButton } from "./print-button";
import { deleteAccountingRecord, saveExpense, saveRevenue, saveSupplier } from "./actions";

export const dynamic = "force-dynamic";

const money = new Intl.NumberFormat("ar-EG", { style: "currency", currency: "EGP", maximumFractionDigits: 2 });
const dateFormat = new Intl.DateTimeFormat("ar-EG", { dateStyle: "medium" });
const fieldClass = "h-11 w-full rounded-xl border border-white/10 bg-[#071626] px-3 text-sm text-white outline-none transition focus:border-[#1597ff] focus:ring-2 focus:ring-[#1597ff]/15";
const areaClass = "min-h-20 w-full rounded-xl border border-white/10 bg-[#071626] px-3 py-2 text-sm text-white outline-none transition focus:border-[#1597ff] focus:ring-2 focus:ring-[#1597ff]/15";
const panelClass = "rounded-[26px] border border-white/8 bg-[#0b1c2d]/85 shadow-[0_18px_60px_rgba(0,0,0,.18)]";

const notices: Record<string, { text: string; tone: string }> = {
  saved: { text: "تم حفظ البيانات المحاسبية بنجاح.", tone: "border-emerald-400/25 bg-emerald-400/10 text-emerald-200" },
  deleted: { text: "تم حذف السجل.", tone: "border-amber-400/25 bg-amber-400/10 text-amber-100" },
  invalid: { text: "راجع البيانات المدخلة ثم حاول مرة أخرى.", tone: "border-rose-400/25 bg-rose-400/10 text-rose-100" },
  "save-error": { text: "تعذر حفظ البيانات الآن. لم يتم تغيير أي سجل.", tone: "border-rose-400/25 bg-rose-400/10 text-rose-100" },
};

function MetricCard({ title, value, detail, icon: Icon, tone }: { title: string; value: number; detail: string; icon: typeof Landmark; tone: string }) {
  return (
    <article className={panelClass + " p-5"}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-bold text-[#8fa3bc]">{title}</p>
          <p className="mt-2 text-2xl font-black text-white">{money.format(value)}</p>
          <p className="mt-1 text-xs text-[#6f849d]">{detail}</p>
        </div>
        <span className={`grid size-11 place-items-center rounded-2xl ${tone}`}><Icon className="size-5" /></span>
      </div>
    </article>
  );
}

function FormLabel({ children }: { children: React.ReactNode }) {
  return <label className="grid gap-2 text-sm font-bold text-[#c5d2e2]">{children}</label>;
}

function DeleteButton({ id, table }: { id: string; table: string }) {
  return (
    <form action={deleteAccountingRecord}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="table" value={table} />
      <button type="submit" className="rounded-lg border border-rose-300/20 px-3 py-1.5 text-xs font-bold text-rose-200 transition hover:bg-rose-300/10">حذف</button>
    </form>
  );
}

function RevenueEditor({ item }: { item?: AccountingRevenue }) {
  const today = new Date().toISOString().slice(0, 10);
  return (
    <form action={saveRevenue} className="grid gap-3">
      {item && <input type="hidden" name="id" value={item.id} />}
      <div className="grid gap-3 sm:grid-cols-2">
        <FormLabel>البيان<input required minLength={2} maxLength={240} name="description" defaultValue={item?.description} className={fieldClass} placeholder="مثال: بيع خدمة خارج الموقع" /></FormLabel>
        <FormLabel>المبلغ بالجنيه<input required min="0.01" max="10000000" step="0.01" type="number" name="amount" defaultValue={item?.amount} className={fieldClass} /></FormLabel>
        <FormLabel>العميل<input maxLength={120} name="customer_name" defaultValue={item?.customer_name ?? ""} className={fieldClass} placeholder="اختياري" /></FormLabel>
        <FormLabel>الخدمة<input maxLength={120} name="service_name" defaultValue={item?.service_name ?? ""} className={fieldClass} placeholder="اختياري" /></FormLabel>
      </div>
      <FormLabel>التاريخ<input required type="date" max={today} name="occurred_at" defaultValue={item?.occurred_at ?? today} className={fieldClass} /></FormLabel>
      <FormLabel>ملاحظات<textarea maxLength={1000} name="notes" defaultValue={item?.notes ?? ""} className={areaClass} placeholder="اختياري" /></FormLabel>
      <button type="submit" className="primary-action justify-center">{item ? "حفظ التعديل" : "إضافة الإيراد"}</button>
    </form>
  );
}

function ExpenseEditor({ suppliers, item }: { suppliers: AccountingSupplier[]; item?: AccountingExpense }) {
  const today = new Date().toISOString().slice(0, 10);
  return (
    <form action={saveExpense} className="grid gap-3">
      {item && <input type="hidden" name="id" value={item.id} />}
      <div className="grid gap-3 sm:grid-cols-2">
        <FormLabel>البيان<input required minLength={2} maxLength={240} name="description" defaultValue={item?.description} className={fieldClass} placeholder="مثال: تكلفة حساب مشترك" /></FormLabel>
        <FormLabel>المبلغ بالجنيه<input required min="0.01" max="10000000" step="0.01" type="number" name="amount" defaultValue={item?.amount} className={fieldClass} /></FormLabel>
        <FormLabel>التصنيف<input required minLength={2} maxLength={120} name="category" defaultValue={item?.category ?? "تشغيل"} className={fieldClass} placeholder="تشغيل، تسويق، اشتراكات..." /></FormLabel>
        <FormLabel>المورد<select name="supplier_id" defaultValue={item?.supplier_id ?? ""} className={fieldClass}><option value="">بدون مورد</option>{suppliers.map((supplier) => <option key={supplier.id} value={supplier.id}>{supplier.name}</option>)}</select></FormLabel>
      </div>
      <FormLabel>التاريخ<input required type="date" max={today} name="occurred_at" defaultValue={item?.occurred_at ?? today} className={fieldClass} /></FormLabel>
      <FormLabel>ملاحظات<textarea maxLength={1000} name="notes" defaultValue={item?.notes ?? ""} className={areaClass} placeholder="اختياري" /></FormLabel>
      <button type="submit" className="primary-action justify-center">{item ? "حفظ التعديل" : "إضافة المصروف"}</button>
    </form>
  );
}

function SupplierEditor({ item }: { item?: AccountingSupplier }) {
  return (
    <form action={saveSupplier} className="grid gap-3">
      {item && <input type="hidden" name="id" value={item.id} />}
      <div className="grid gap-3 sm:grid-cols-2">
        <FormLabel>اسم المورد<input required minLength={2} maxLength={120} name="name" defaultValue={item?.name} className={fieldClass} /></FormLabel>
        <FormLabel>نوع الخدمة<input required minLength={2} maxLength={120} name="service_type" defaultValue={item?.service_type ?? "اشتراكات رقمية"} className={fieldClass} /></FormLabel>
        <FormLabel>المبلغ المستحق<input required min="0" max="10000000" step="0.01" type="number" name="amount_due" defaultValue={item?.amount_due ?? 0} className={fieldClass} /></FormLabel>
        <FormLabel>حالة الدفع<select required name="payment_status" defaultValue={item?.payment_status ?? "pending"} className={fieldClass}><option value="pending">معلق</option><option value="partial">مدفوع جزئيًا</option><option value="paid">مدفوع</option></select></FormLabel>
        <FormLabel>رقم الهاتف<input dir="ltr" maxLength={20} name="phone" defaultValue={item?.phone ?? ""} className={fieldClass} placeholder="+2010..." /></FormLabel>
        <FormLabel>البريد<input dir="ltr" type="email" maxLength={254} name="email" defaultValue={item?.email ?? ""} className={fieldClass} placeholder="اختياري" /></FormLabel>
      </div>
      <FormLabel>ملاحظات<textarea maxLength={1000} name="notes" defaultValue={item?.notes ?? ""} className={areaClass} /></FormLabel>
      <button type="submit" className="primary-action justify-center">{item ? "حفظ التعديل" : "إضافة المورد"}</button>
    </form>
  );
}

export default async function AccountingPage({ searchParams }: { searchParams: { notice?: string } }) {
  const data = await getAccountingData();
  const notice = searchParams.notice ? notices[searchParams.notice] : null;

  if (!data.authorized) {
    return (
      <main className="tabular-nums min-h-screen">
        <Navbar />
        <section className="site-container flex min-h-[70vh] max-w-xl flex-col items-center justify-center text-center">
          <span className="grid size-16 place-items-center rounded-2xl bg-rose-300/10 text-rose-200"><LockKeyhole className="size-8" /></span>
          <h1 className="mt-6 text-3xl font-black text-white">المحاسبة خاصة بالإدارة</h1>
          <p className="mt-3 leading-7 text-[#8fa3bc]">سجل الدخول بحساب أدمن للوصول إلى البيانات المالية.</p>
          <Link href="/login?next=/admin/accounting" className="primary-action mt-7">تسجيل الدخول</Link>
        </section>
        <SiteFooter />
      </main>
    );
  }

  const chartMax = Math.max(1, ...data.months.flatMap((month) => [month.revenue, month.expenses]));

  return (
    <main className="tabular-nums min-h-screen bg-[radial-gradient(circle_at_top_right,rgba(21,151,255,.08),transparent_34%)]">
      <Navbar />
      <div className="site-container py-8 print:max-w-none">
        <header className="flex flex-wrap items-end justify-between gap-5">
          <div>
            <Link href="/admin" className="inline-flex items-center gap-2 text-sm font-bold text-[#8fa3bc] transition hover:text-white print:hidden"><ArrowRight className="size-4" />العودة إلى لوحة الإدارة</Link>
            <p className="mt-5 text-sm font-black text-[#ffb21c]">مركز الإدارة المالية</p>
            <h1 className="mt-2 text-3xl font-black text-white sm:text-4xl">المحاسبة والأرباح</h1>
            <p className="mt-3 max-w-2xl leading-7 text-[#8fa3bc]">المبيعات المؤكدة من فودافون كاش والمحفظة تُسجل تلقائيًا، ويمكنك إضافة الإيرادات الخارجية والمصروفات والموردين يدويًا.</p>
          </div>
          <AccountingPrintButton />
        </header>

        {notice && <div className={`mt-6 rounded-2xl border px-4 py-3 text-sm font-bold ${notice.tone}`}>{notice.text}</div>}
        {!data.schemaReady && (
          <div className="mt-6 rounded-2xl border border-amber-300/25 bg-amber-300/10 px-5 py-4 text-sm leading-7 text-amber-100">
            <strong>يلزم تفعيل جداول المحاسبة مرة واحدة.</strong> شغّل ملف <code dir="ltr">0014_accounting.sql</code> في Supabase؛ ستظل الإيرادات التلقائية ظاهرة لكن الحفظ اليدوي لن يعمل قبل ذلك.
          </div>
        )}

        <section className="mt-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <MetricCard title="إجمالي الإيرادات" value={data.totals.revenue} detail={`هذا الشهر: ${money.format(data.totals.monthRevenue)}`} icon={TrendingUp} tone="bg-emerald-400/10 text-emerald-300" />
          <MetricCard title="إجمالي المصروفات" value={data.totals.expenses} detail={`هذا الشهر: ${money.format(data.totals.monthExpenses)}`} icon={MinusCircle} tone="bg-rose-400/10 text-rose-300" />
          <MetricCard title="صافي الربح" value={data.totals.profit} detail="الإيرادات ناقص المصروفات" icon={BadgeDollarSign} tone="bg-[#1597ff]/10 text-[#4eb1ff]" />
          <MetricCard title="مستحقات الموردين" value={data.totals.supplierDue} detail="المبالغ المطلوب سدادها" icon={Building2} tone="bg-[#ffb21c]/10 text-[#ffbd3c]" />
        </section>

        <section className={panelClass + " mt-6 p-5 sm:p-6"}>
          <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-sm font-bold text-[#1597ff]">آخر 6 أشهر</p><h2 className="mt-1 text-xl font-black text-white">اتجاه الإيرادات والمصروفات</h2></div><div className="flex gap-4 text-xs font-bold text-[#8fa3bc]"><span className="before:ml-2 before:inline-block before:size-2 before:rounded-full before:bg-emerald-400">إيرادات</span><span className="before:ml-2 before:inline-block before:size-2 before:rounded-full before:bg-rose-400">مصروفات</span></div></div>
          <div className="mt-8 grid h-52 grid-cols-6 items-end gap-3 sm:gap-6">
            {data.months.map((month) => (
              <div key={month.key} className="flex h-full flex-col justify-end gap-2">
                <div className="flex flex-1 items-end justify-center gap-1">
                  <span title={money.format(month.revenue)} className="w-3 rounded-t-full bg-emerald-400/80 transition-all sm:w-5" style={{ height: `${Math.max(3, (month.revenue / chartMax) * 100)}%` }} />
                  <span title={money.format(month.expenses)} className="w-3 rounded-t-full bg-rose-400/75 transition-all sm:w-5" style={{ height: `${Math.max(3, (month.expenses / chartMax) * 100)}%` }} />
                </div>
                <span className="text-center text-[10px] font-bold text-[#6f849d] sm:text-xs">{month.label}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="mt-6 grid gap-6 xl:grid-cols-3">
          <details className={panelClass + " p-5 print:hidden"} open><summary className="cursor-pointer list-none font-black text-white"><span className="inline-flex items-center gap-2"><PlusCircle className="size-5 text-emerald-300" />إضافة إيراد خارجي</span></summary><div className="mt-5"><RevenueEditor /></div></details>
          <details className={panelClass + " p-5 print:hidden"}><summary className="cursor-pointer list-none font-black text-white"><span className="inline-flex items-center gap-2"><MinusCircle className="size-5 text-rose-300" />إضافة مصروف</span></summary><div className="mt-5"><ExpenseEditor suppliers={data.suppliers} /></div></details>
          <details className={panelClass + " p-5 print:hidden"}><summary className="cursor-pointer list-none font-black text-white"><span className="inline-flex items-center gap-2"><Building2 className="size-5 text-[#ffbd3c]" />إضافة مورد</span></summary><div className="mt-5"><SupplierEditor /></div></details>
        </section>

        <section className={panelClass + " mt-6 overflow-hidden"}>
          <div className="flex items-center gap-3 border-b border-white/8 p-5"><CircleDollarSign className="size-5 text-emerald-300" /><div><h2 className="font-black text-white">سجل الإيرادات</h2><p className="text-xs text-[#6f849d]">تلقائي من الدفع، ويدوي للإيرادات الخارجية</p></div></div>
          <div className="overflow-x-auto"><table className="w-full min-w-[760px] text-sm"><thead className="bg-white/[.025] text-[#8fa3bc]"><tr><th className="p-4 text-right">التاريخ</th><th className="p-4 text-right">البيان</th><th className="p-4 text-right">الخدمة/العميل</th><th className="p-4 text-right">المصدر</th><th className="p-4 text-right">المبلغ</th><th className="p-4 text-right print:hidden">إجراء</th></tr></thead><tbody className="divide-y divide-white/6">{data.revenues.slice(0, 100).map((item) => <tr key={item.id} className="text-[#c5d2e2]"><td className="p-4 whitespace-nowrap">{dateFormat.format(new Date(item.occurred_at))}</td><td className="p-4 font-bold text-white">{item.description}</td><td className="p-4">{item.service_name ?? item.customer_name ?? "—"}</td><td className="p-4"><span className="rounded-full bg-white/5 px-2.5 py-1 text-xs">{item.source === "cash" ? "فودافون كاش" : item.source === "wallet" ? "المحفظة" : "يدوي"}</span></td><td className="p-4 font-black text-emerald-300">{money.format(item.amount)}</td><td className="p-4 print:hidden">{item.source === "manual" ? <div className="flex items-center gap-2"><details><summary className="cursor-pointer rounded-lg border border-white/10 px-3 py-1.5 text-xs font-bold">تعديل</summary><div className="absolute left-4 right-4 z-20 mt-2 rounded-2xl border border-white/10 bg-[#0b1c2d] p-5 shadow-2xl xl:left-auto xl:w-[520px]"><RevenueEditor item={item} /></div></details><DeleteButton id={item.id} table="accounting_revenues" /></div> : <span className="text-xs text-[#6f849d]">تلقائي</span>}</td></tr>)}</tbody></table>{data.revenues.length === 0 && <p className="p-8 text-center text-[#8fa3bc]">لا توجد إيرادات مسجلة بعد.</p>}</div>
        </section>

        <section className={panelClass + " mt-6 overflow-hidden"}>
          <div className="flex items-center gap-3 border-b border-white/8 p-5"><WalletCards className="size-5 text-rose-300" /><div><h2 className="font-black text-white">المصروفات</h2><p className="text-xs text-[#6f849d]">تكاليف التشغيل والموردين والتسويق</p></div></div>
          <div className="overflow-x-auto"><table className="w-full min-w-[720px] text-sm"><thead className="bg-white/[.025] text-[#8fa3bc]"><tr><th className="p-4 text-right">التاريخ</th><th className="p-4 text-right">البيان</th><th className="p-4 text-right">التصنيف</th><th className="p-4 text-right">المورد</th><th className="p-4 text-right">المبلغ</th><th className="p-4 text-right print:hidden">إجراء</th></tr></thead><tbody className="divide-y divide-white/6">{data.expenses.slice(0, 100).map((item) => <tr key={item.id} className="text-[#c5d2e2]"><td className="p-4 whitespace-nowrap">{dateFormat.format(new Date(item.occurred_at))}</td><td className="p-4 font-bold text-white">{item.description}</td><td className="p-4">{item.category}</td><td className="p-4">{item.supplier_name ?? "—"}</td><td className="p-4 font-black text-rose-300">{money.format(item.amount)}</td><td className="p-4 print:hidden"><div className="flex items-center gap-2"><details><summary className="cursor-pointer rounded-lg border border-white/10 px-3 py-1.5 text-xs font-bold">تعديل</summary><div className="absolute left-4 right-4 z-20 mt-2 rounded-2xl border border-white/10 bg-[#0b1c2d] p-5 shadow-2xl xl:left-auto xl:w-[520px]"><ExpenseEditor suppliers={data.suppliers} item={item} /></div></details><DeleteButton id={item.id} table="accounting_expenses" /></div></td></tr>)}</tbody></table>{data.expenses.length === 0 && <p className="p-8 text-center text-[#8fa3bc]">لا توجد مصروفات مسجلة بعد.</p>}</div>
        </section>

        <section className={panelClass + " mt-6 overflow-hidden"}>
          <div className="flex items-center gap-3 border-b border-white/8 p-5"><Building2 className="size-5 text-[#ffbd3c]" /><div><h2 className="font-black text-white">الموردون</h2><p className="text-xs text-[#6f849d]">المستحقات وحالة السداد وبيانات التواصل</p></div></div>
          <div className="grid gap-4 p-5 md:grid-cols-2 xl:grid-cols-3">{data.suppliers.map((item) => <article key={item.id} className="rounded-2xl border border-white/8 bg-[#071626] p-4"><div className="flex items-start justify-between gap-3"><div><h3 className="font-black text-white">{item.name}</h3><p className="mt-1 text-xs text-[#8fa3bc]">{item.service_type}</p></div><span className={`rounded-full px-2.5 py-1 text-xs font-bold ${item.payment_status === "paid" ? "bg-emerald-400/10 text-emerald-300" : item.payment_status === "partial" ? "bg-amber-400/10 text-amber-200" : "bg-rose-400/10 text-rose-200"}`}>{item.payment_status === "paid" ? "مدفوع" : item.payment_status === "partial" ? "جزئي" : "معلق"}</span></div><p className="mt-4 text-lg font-black text-[#ffbd3c]">{money.format(item.amount_due)}</p><p dir="ltr" className="mt-2 text-left text-xs text-[#6f849d]">{item.phone ?? item.email ?? "لا توجد بيانات تواصل"}</p><div className="mt-4 flex items-center gap-2 print:hidden"><details><summary className="cursor-pointer rounded-lg border border-white/10 px-3 py-1.5 text-xs font-bold text-[#c5d2e2]">تعديل</summary><div className="absolute left-4 right-4 z-20 mt-2 rounded-2xl border border-white/10 bg-[#0b1c2d] p-5 shadow-2xl xl:left-auto xl:w-[520px]"><SupplierEditor item={item} /></div></details><DeleteButton id={item.id} table="accounting_suppliers" /></div></article>)}{data.suppliers.length === 0 && <p className="col-span-full py-8 text-center text-[#8fa3bc]">لم تتم إضافة موردين بعد.</p>}</div>
        </section>

        <aside className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#1597ff]/15 bg-[#1597ff]/[.06] p-5 print:hidden">
          <div><h2 className="font-black text-white">إدارة عمليات الدفع</h2><p className="mt-1 text-sm text-[#8fa3bc]">تأكيد طلبات فودافون كاش والإيداعات يظل في لوحة الإدارة الرئيسية.</p></div>
          <Link href="/admin" className="secondary-action gap-2"><Landmark className="size-4" />فتح عمليات الدفع</Link>
        </aside>
      </div>
      <SiteFooter />
    </main>
  );
}
