import { getAuthorizedAdminSessionClient } from "@/lib/admin-data";

export type AccountingRevenue = {
  id: string;
  description: string;
  amount: number;
  customer_name: string | null;
  service_name: string | null;
  occurred_at: string;
  notes: string | null;
  source: "cash" | "wallet" | "manual";
};

export type AccountingExpense = {
  id: string;
  description: string;
  amount: number;
  category: string;
  supplier_id: string | null;
  supplier_name: string | null;
  occurred_at: string;
  notes: string | null;
};

export type AccountingSupplier = {
  id: string;
  name: string;
  service_type: string;
  phone: string | null;
  email: string | null;
  amount_due: number;
  payment_status: "paid" | "pending" | "partial";
  notes: string | null;
};

export type AccountingMonth = {
  key: string;
  label: string;
  revenue: number;
  expenses: number;
  profit: number;
};

export type AccountingData = {
  authorized: boolean;
  schemaReady: boolean;
  revenues: AccountingRevenue[];
  expenses: AccountingExpense[];
  suppliers: AccountingSupplier[];
  months: AccountingMonth[];
  totals: {
    revenue: number;
    expenses: number;
    profit: number;
    supplierDue: number;
    monthRevenue: number;
    monthExpenses: number;
  };
};

const emptyData: AccountingData = {
  authorized: false,
  schemaReady: false,
  revenues: [],
  expenses: [],
  suppliers: [],
  months: [],
  totals: { revenue: 0, expenses: 0, profit: 0, supplierDue: 0, monthRevenue: 0, monthExpenses: 0 },
};

const numberValue = (value: unknown) => Number(value ?? 0);
const dateOnly = (value: string | null | undefined) => (value ?? new Date().toISOString()).slice(0, 10);
const monthKey = (value: string) => value.slice(0, 7);

function recentMonths(revenues: AccountingRevenue[], expenses: AccountingExpense[]): AccountingMonth[] {
  const formatter = new Intl.DateTimeFormat("ar-EG", { month: "short", year: "2-digit" });
  const now = new Date();
  return Array.from({ length: 6 }, (_, index) => {
    const date = new Date(now.getFullYear(), now.getMonth() - (5 - index), 1);
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
    const revenue = revenues.filter((item) => monthKey(item.occurred_at) === key).reduce((sum, item) => sum + item.amount, 0);
    const monthExpenses = expenses.filter((item) => monthKey(item.occurred_at) === key).reduce((sum, item) => sum + item.amount, 0);
    return { key, label: formatter.format(date), revenue, expenses: monthExpenses, profit: revenue - monthExpenses };
  });
}

export async function getAccountingData(): Promise<AccountingData> {
  const admin = await getAuthorizedAdminSessionClient();
  if (!admin) return emptyData;

  const [manualRevenueResult, expensesResult, suppliersResult, cashResult, walletResult] = await Promise.all([
    admin.from("accounting_revenues").select("id, description, amount, customer_name, service_name, occurred_at, notes").order("occurred_at", { ascending: false }),
    admin.from("accounting_expenses").select("id, description, amount, category, supplier_id, occurred_at, notes, accounting_suppliers(name)").order("occurred_at", { ascending: false }),
    admin.from("accounting_suppliers").select("id, name, service_type, phone, email, amount_due, payment_status, notes").order("created_at", { ascending: false }),
    admin.from("pending_orders").select("id, amount_paid, confirmed_at, created_at, products(name)").eq("status", "confirmed").order("created_at", { ascending: false }),
    admin.from("wallet_transactions").select("id, amount, description, created_at, reference_id").eq("type", "purchase").order("created_at", { ascending: false }),
  ]);

  const schemaReady = !manualRevenueResult.error && !expensesResult.error && !suppliersResult.error;
  const manualRevenues: AccountingRevenue[] = (manualRevenueResult.data ?? []).map((item: any) => ({
    id: item.id,
    description: item.description,
    amount: numberValue(item.amount),
    customer_name: item.customer_name,
    service_name: item.service_name,
    occurred_at: item.occurred_at,
    notes: item.notes,
    source: "manual",
  }));
  const cashRevenues: AccountingRevenue[] = (cashResult.data ?? []).map((item: any) => {
    const product = item.products as unknown as { name?: string } | null;
    return {
      id: `cash-${item.id}`,
      description: "طلب فودافون كاش مؤكد",
      amount: numberValue(item.amount_paid),
      customer_name: null,
      service_name: product?.name ?? "اشتراك",
      occurred_at: dateOnly(item.confirmed_at ?? item.created_at),
      notes: null,
      source: "cash",
    };
  });
  const walletRevenues: AccountingRevenue[] = (walletResult.data ?? []).map((item: any) => ({
    id: `wallet-${item.id}`,
    description: item.description || "شراء من المحفظة",
    amount: Math.abs(numberValue(item.amount)),
    customer_name: null,
    service_name: item.description?.replace(/^شراء\s+/, "") || null,
    occurred_at: dateOnly(item.created_at),
    notes: null,
    source: "wallet",
  }));

  const suppliers: AccountingSupplier[] = (suppliersResult.data ?? []).map((item: any) => ({
    ...item,
    amount_due: numberValue(item.amount_due),
    payment_status: item.payment_status as AccountingSupplier["payment_status"],
  }));
  const expenses: AccountingExpense[] = (expensesResult.data ?? []).map((item: any) => {
    const supplier = item.accounting_suppliers as unknown as { name?: string } | null;
    return {
      id: item.id,
      description: item.description,
      amount: numberValue(item.amount),
      category: item.category,
      supplier_id: item.supplier_id,
      supplier_name: supplier?.name ?? null,
      occurred_at: item.occurred_at,
      notes: item.notes,
    };
  });

  const revenues = [...manualRevenues, ...cashRevenues, ...walletRevenues].sort((a, b) => b.occurred_at.localeCompare(a.occurred_at));
  const revenue = revenues.reduce((sum, item) => sum + item.amount, 0);
  const expenseTotal = expenses.reduce((sum, item) => sum + item.amount, 0);
  const currentMonth = new Date().toISOString().slice(0, 7);
  const months = recentMonths(revenues, expenses);

  return {
    authorized: true,
    schemaReady,
    revenues,
    expenses,
    suppliers,
    months,
    totals: {
      revenue,
      expenses: expenseTotal,
      profit: revenue - expenseTotal,
      supplierDue: suppliers.reduce((sum, item) => sum + item.amount_due, 0),
      monthRevenue: revenues.filter((item) => monthKey(item.occurred_at) === currentMonth).reduce((sum, item) => sum + item.amount, 0),
      monthExpenses: expenses.filter((item) => monthKey(item.occurred_at) === currentMonth).reduce((sum, item) => sum + item.amount, 0),
    },
  };
}
