"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getAuthorizedAdminSessionClient } from "@/lib/admin-data";
import { recordAdminAudit, reportServerError } from "@/lib/observability";
import { cleanText, isUuid } from "@/lib/security";

type AccountingTable = "accounting_revenues" | "accounting_expenses" | "accounting_suppliers";

function toAmount(value: FormDataEntryValue | null, allowZero = false) {
  const amount = Number(value);
  if (!Number.isFinite(amount) || amount < 0 || (!allowZero && amount === 0) || amount > 10_000_000) return null;
  return Math.round(amount * 100) / 100;
}

function toDate(value: FormDataEntryValue | null) {
  const date = String(value ?? "");
  return /^\d{4}-\d{2}-\d{2}$/.test(date) && !Number.isNaN(Date.parse(`${date}T00:00:00Z`)) ? date : null;
}

function optionalText(value: FormDataEntryValue | null, maxLength: number) {
  const text = cleanText(value, maxLength);
  return text || null;
}

async function accountingAdmin() {
  const client = await getAuthorizedAdminSessionClient();
  if (!client) redirect("/login?next=/admin/accounting");
  const { data: { user } } = await client.auth.getUser();
  if (!user) redirect("/login?next=/admin/accounting");
  return { client, user };
}

function finish(code: string) {
  revalidatePath("/admin/accounting");
  redirect(`/admin/accounting?notice=${encodeURIComponent(code)}`);
}

async function fail(context: string, error: unknown) {
  await reportServerError(context, error);
  finish("save-error");
}

export async function saveRevenue(formData: FormData) {
  const { client, user } = await accountingAdmin();
  const id = cleanText(formData.get("id"), 50);
  const description = cleanText(formData.get("description"), 240);
  const amount = toAmount(formData.get("amount"));
  const occurred_at = toDate(formData.get("occurred_at"));
  if (description.length < 2 || amount === null || !occurred_at) finish("invalid");

  const payload = {
    description,
    amount,
    occurred_at,
    customer_name: optionalText(formData.get("customer_name"), 120),
    service_name: optionalText(formData.get("service_name"), 120),
    notes: optionalText(formData.get("notes"), 1000),
    created_by: user.id,
  };
  const query = id && isUuid(id)
    ? client.from("accounting_revenues").update(payload).eq("id", id)
    : client.from("accounting_revenues").insert(payload);
  const { error } = await query;
  if (error) return fail("accounting_revenue_save", error);
  await recordAdminAudit(id ? "accounting.revenue.update" : "accounting.revenue.create", "accounting_revenue", id || null, { amount });
  finish("saved");
}

export async function saveExpense(formData: FormData) {
  const { client, user } = await accountingAdmin();
  const id = cleanText(formData.get("id"), 50);
  const description = cleanText(formData.get("description"), 240);
  const category = cleanText(formData.get("category"), 120);
  const amount = toAmount(formData.get("amount"));
  const occurred_at = toDate(formData.get("occurred_at"));
  const supplierValue = cleanText(formData.get("supplier_id"), 50);
  const supplier_id = supplierValue && isUuid(supplierValue) ? supplierValue : null;
  if (description.length < 2 || category.length < 2 || amount === null || !occurred_at) finish("invalid");

  const payload = {
    description,
    category,
    amount,
    occurred_at,
    supplier_id,
    notes: optionalText(formData.get("notes"), 1000),
    created_by: user.id,
  };
  const query = id && isUuid(id)
    ? client.from("accounting_expenses").update(payload).eq("id", id)
    : client.from("accounting_expenses").insert(payload);
  const { error } = await query;
  if (error) return fail("accounting_expense_save", error);
  await recordAdminAudit(id ? "accounting.expense.update" : "accounting.expense.create", "accounting_expense", id || null, { amount });
  finish("saved");
}

export async function saveSupplier(formData: FormData) {
  const { client, user } = await accountingAdmin();
  const id = cleanText(formData.get("id"), 50);
  const name = cleanText(formData.get("name"), 120);
  const service_type = cleanText(formData.get("service_type"), 120);
  const amount_due = toAmount(formData.get("amount_due"), true);
  const payment_status = cleanText(formData.get("payment_status"), 20);
  if (name.length < 2 || service_type.length < 2 || amount_due === null || !["paid", "pending", "partial"].includes(payment_status)) finish("invalid");

  const email = optionalText(formData.get("email"), 254);
  const phone = optionalText(formData.get("phone"), 20);
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) finish("invalid");
  if (phone && !/^\+?[0-9]{8,15}$/.test(phone.replace(/[\s-]/g, ""))) finish("invalid");

  const payload = {
    name,
    service_type,
    amount_due,
    payment_status,
    email,
    phone,
    notes: optionalText(formData.get("notes"), 1000),
    created_by: user.id,
  };
  const query = id && isUuid(id)
    ? client.from("accounting_suppliers").update(payload).eq("id", id)
    : client.from("accounting_suppliers").insert(payload);
  const { error } = await query;
  if (error) return fail("accounting_supplier_save", error);
  await recordAdminAudit(id ? "accounting.supplier.update" : "accounting.supplier.create", "accounting_supplier", id || null, { amount_due });
  finish("saved");
}

export async function deleteAccountingRecord(formData: FormData) {
  const { client } = await accountingAdmin();
  const id = cleanText(formData.get("id"), 50);
  const table = cleanText(formData.get("table"), 40) as AccountingTable;
  const allowed: AccountingTable[] = ["accounting_revenues", "accounting_expenses", "accounting_suppliers"];
  if (!isUuid(id) || !allowed.includes(table)) finish("invalid");

  const { error } = await client.from(table).delete().eq("id", id);
  if (error) return fail("accounting_record_delete", error);
  await recordAdminAudit("accounting.record.delete", table, id);
  finish("deleted");
}
