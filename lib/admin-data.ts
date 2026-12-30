import { isAdminRole } from "@/lib/neon/auth";
import { fallbackProducts } from "@/lib/products";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import type { AdminCategory, AdminData, AdminPendingOrder, AdminSubscription, AdminSupportTicket, AdminUser, AdminWalletDeposit } from "@/types/admin";
import type { Product, UserProfile } from "@/types/product";
import { defaultStoreSettings, normalizeStoreSettings } from "@/lib/store-settings";

const emptyMarketing = { settings: { customer_base: 700, rating_base_count: 250, rating_base_average: 4.8, subscription_base: 1000, featured_mode: "manual" as const, trust_wall_layout: "grid" as const, trust_wall_limit: 9 }, trust_media: [], benefits: [], store_settings: defaultStoreSettings };

const demoUsers: AdminUser[] = [
  { id: "demo-user-1", email: "ahmed@example.com", phone: "+201000000001", full_name: "أحمد محمد", is_vip: true, role: "user" },
  { id: "demo-user-2", email: "sara@example.com", phone: "+201000000002", full_name: "سارة علي", is_vip: false, role: "user" },
  { id: "demo-admin", email: "admin@almohandes.store", phone: null, full_name: "مدير المهندس", is_vip: true, role: "admin" },
];

const demoSubscriptions: AdminSubscription[] = [
  {
    id: "demo-sub-1",
    user_id: "demo-user-1",
    user_name: "أحمد محمد",
    product_id: "chatgpt-plus",
    product_name: "ChatGPT Plus",
    start_date: "2026-09-05T00:00:00.000Z",
    end_date: "2026-10-05T00:00:00.000Z",
    status: "active",
  },
  {
    id: "demo-sub-2",
    user_id: "demo-user-2",
    user_name: "سارة علي",
    product_id: "canva-pro",
    product_name: "Canva Pro",
    start_date: "2026-09-01T00:00:00.000Z",
    end_date: "2029-09-01T00:00:00.000Z",
    status: "active",
  },
];

export async function getAdminData(): Promise<AdminData> {
  if (!isSupabaseConfigured()) {
    if (process.env.NODE_ENV === "production") {
      return {
        authorized: false,
        demo: false,
        users: [],
        products: [],
        subscriptions: [],
        tickets: [],
        orders: [],
        deposits: [],
        categories: [],
        search_terms: [],
        last_seen_by_user: {},
        ...emptyMarketing,
      };
    }

    return {
      authorized: true,
      demo: true,
      users: demoUsers,
      products: fallbackProducts,
      subscriptions: demoSubscriptions,
      tickets: [],
      orders: [],
      deposits: [],
      categories: [],
      search_terms: [],
      last_seen_by_user: {},
      ...emptyMarketing,
    };
  }

  try {
    const viewerClient = await createClient();
    const {
      data: { user },
    } = await viewerClient.auth.getUser();

    if (!user) {
      return { authorized: false, demo: false, users: [], products: [], subscriptions: [], tickets: [], orders: [], deposits: [], categories: [], search_terms: [], last_seen_by_user: {}, ...emptyMarketing };
    }

    const { data: viewerProfile } = await viewerClient
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .maybeSingle();

    if (!isAdminRole(viewerProfile?.role)) {
      return { authorized: false, demo: false, users: [], products: [], subscriptions: [], tickets: [], orders: [], deposits: [], categories: [], search_terms: [], last_seen_by_user: {}, ...emptyMarketing };
    }

    const admin = viewerClient;
    // Keep the main console compatible while optional analytics/order migrations
    // are being rolled out. A missing optional column/table must not hide users,
    // subscriptions, or the product catalogue from the administrator.
    const [profilesResult, productsResult, subscriptionsResult, ticketsResult, ordersResult, depositsResult, categoriesResult, searchResult, settingsResult, mediaResult, benefitsResult, storeSettingsResult] =
      await Promise.all([
        admin.from("profiles").select("id, email, phone, full_name, is_vip, role").order("created_at", { ascending: false }),
        admin.from("products").select("*").order("created_at", { ascending: false }),
        admin
          .from("subscriptions")
          .select("id, user_id, product_id, start_date, end_date, status, products(name)")
          .order("created_at", { ascending: false }),
        admin
          .from("support_tickets")
          .select("id, user_id, subject, message, status, admin_reply, created_at, updated_at")
          .order("created_at", { ascending: false }),
        admin
          .from("pending_orders")
          .select("id, user_id, product_id, payer_phone, amount_paid, status, created_at, products(name)")
          .order("created_at", { ascending: false }),
        admin
          .from("wallet_deposits")
          .select("id, user_id, amount, phone_last4, bonus_amount, status, created_at")
          .order("created_at", { ascending: false }),
        admin.from("categories").select("id, slug, name_ar, description, icon_key, sort_order, is_featured").order("sort_order"),
        admin.from("search_events").select("query, results_count").order("created_at", { ascending: false }).limit(1000),
        admin.from("site_settings").select("customer_base, rating_base_count, rating_base_average, subscription_base, featured_mode, trust_wall_layout, trust_wall_limit").eq("id", "main").maybeSingle(),
        admin.from("trust_media").select("id, image_url, storage_path, category, alt_text, sort_order, is_visible").order("sort_order"),
        admin.from("site_benefits").select("id, title, description, icon_key, sort_order, is_visible").order("sort_order"),
        admin.from("store_settings").select("*").eq("id", "main").maybeSingle(),
      ]);

    if (profilesResult.error || productsResult.error || subscriptionsResult.error) {
      return { authorized: true, demo: false, users: [], products: [], subscriptions: [], tickets: [], orders: [], deposits: [], categories: [], search_terms: [], last_seen_by_user: {}, ...emptyMarketing };
    }

    const profiles = (profilesResult.data ?? []) as (UserProfile & { email?: string | null; phone?: string | null })[];

    const users: AdminUser[] = profiles.map((profile) => ({
      id: profile.id,
      email: profile.email ?? "—",
      phone: profile.phone ?? null,
      full_name: profile.full_name,
      is_vip: profile.is_vip,
      role: profile.role,
    }));
    const lastSeenResult = await admin.from("profiles").select("id, last_seen_at");
    const last_seen_by_user = lastSeenResult.error
      ? Object.fromEntries(profiles.map((profile) => [profile.id, null]))
      : Object.fromEntries((lastSeenResult.data ?? []).map((profile: any) => [profile.id, profile.last_seen_at ?? null]));

    const nameById = new Map(users.map((item) => [item.id, item.full_name ?? item.email]));
    const subscriptions: AdminSubscription[] = (subscriptionsResult.data ?? []).map((item: any) => {
      const relation = item.products as unknown as { name?: string } | null;
      return {
        id: item.id,
        user_id: item.user_id,
        user_name: nameById.get(item.user_id) ?? "مستخدم",
        product_id: item.product_id,
        product_name: relation?.name ?? "اشتراك",
        start_date: item.start_date,
        end_date: item.end_date,
        status: item.status,
      };
    });

    const userById = new Map(users.map((item) => [item.id, item]));
    const tickets: AdminSupportTicket[] = (ticketsResult.data ?? []).map((item: any) => {
      const owner = userById.get(item.user_id);
      return {
        id: item.id,
        user_id: item.user_id,
        user_name: owner?.full_name ?? owner?.email ?? "مستخدم",
        user_email: owner?.email ?? "—",
        subject: item.subject,
        message: item.message,
        status: item.status,
        admin_reply: item.admin_reply,
        created_at: item.created_at,
        updated_at: item.updated_at,
      };
    });
    const [{ data: proofRows }, { data: depositProofRows }] = await Promise.all([
      admin.from("pending_orders").select("id, payment_proof_path"),
      admin.from("wallet_deposits").select("id, payment_proof_path"),
    ]);
    const proofPathByOrder = new Map((proofRows ?? []).map((item: any) => [item.id, item.payment_proof_path as string | null]));
    const proofPathByDeposit = new Map((depositProofRows ?? []).map((item: any) => [item.id, item.payment_proof_path as string | null]));
    const proofPaths = [...new Set([...proofPathByOrder.values(), ...proofPathByDeposit.values()].filter((path): path is string => Boolean(path)))];
    const signedProofs = proofPaths.length
      ? await admin.storage.from("payment-proofs").createSignedUrls(proofPaths, 60 * 60)
      : { data: [] as { path: string; signedUrl: string }[] };
    const proofUrlByPath = new Map((signedProofs.data ?? []).map((item: any) => [item.path, item.signedUrl]));
    const orders: AdminPendingOrder[] = (ordersResult.data ?? []).map((item: any) => {
      const owner = userById.get(item.user_id);
      const relation = item.products as unknown as { name?: string } | null;
      const paymentProofPath = proofPathByOrder.get(item.id) ?? null;
      return {
        id: item.id,
        user_id: item.user_id,
        user_name: owner?.full_name ?? owner?.email ?? "مستخدم",
        user_email: owner?.email ?? "—",
        product_id: item.product_id,
        product_name: relation?.name ?? "اشتراك",
        payer_phone: item.payer_phone,
        amount_paid: Number(item.amount_paid),
        payment_proof_path: paymentProofPath,
        payment_proof_url: paymentProofPath ? proofUrlByPath.get(paymentProofPath) ?? null : null,
        status: item.status,
        created_at: item.created_at,
      };
    });
    const deposits: AdminWalletDeposit[] = (depositsResult.data ?? []).map((item: any) => {
      const owner = userById.get(item.user_id);
      const paymentProofPath = proofPathByDeposit.get(item.id) ?? null;
      return { id: item.id, user_id: item.user_id, user_name: owner?.full_name ?? owner?.email ?? "مستخدم", user_email: owner?.email ?? "—", amount: Number(item.amount), phone_last4: item.phone_last4, bonus_amount: Number(item.bonus_amount ?? 0), payment_proof_path: paymentProofPath, payment_proof_url: paymentProofPath ? proofUrlByPath.get(paymentProofPath) ?? null : null, status: item.status, created_at: item.created_at };
    });
    const categories = (categoriesResult.data ?? []) as AdminCategory[];
    const searchMap = new Map<string, { count: number; results_count: number }>();
    for (const item of searchResult.data ?? []) { const current = searchMap.get(item.query) ?? { count: 0, results_count: 0 }; searchMap.set(item.query, { count: current.count + 1, results_count: current.results_count + Number(item.results_count) }); }
    const search_terms = [...searchMap.entries()].map(([query, value]) => ({ query, ...value })).sort((a, b) => b.count - a.count).slice(0, 10);

    return {
      authorized: true,
      demo: false,
      users,
      products: (productsResult.data ?? []) as Product[],
      subscriptions,
      tickets,
      orders,
      deposits,
      categories,
      search_terms,
      last_seen_by_user,
      settings: settingsResult.data ? { ...emptyMarketing.settings, ...settingsResult.data } : emptyMarketing.settings,
      trust_media: (mediaResult.data ?? []) as AdminData["trust_media"],
      benefits: (benefitsResult.data ?? []) as AdminData["benefits"],
      store_settings: storeSettingsResult.data ? normalizeStoreSettings({ ...storeSettingsResult.data, exchange_rates: { EGP: 1, USD: Number(storeSettingsResult.data.usd_egp), SAR: Number(storeSettingsResult.data.sar_egp), AED: Number(storeSettingsResult.data.aed_egp), KWD: Number(storeSettingsResult.data.kwd_egp), QAR: Number(storeSettingsResult.data.qar_egp), OMR: Number(storeSettingsResult.data.omr_egp), BHD: Number(storeSettingsResult.data.bhd_egp), JOD: Number(storeSettingsResult.data.jod_egp) } }) : defaultStoreSettings,
    };
  } catch {
    return { authorized: false, demo: false, users: [], products: [], subscriptions: [], tickets: [], orders: [], deposits: [], categories: [], search_terms: [], last_seen_by_user: {}, ...emptyMarketing };
  }
}

export async function getAuthorizedAdminClient() {
  const viewerClient = await getAuthorizedAdminSessionClient();
  if (!viewerClient) return null;

  // Authorization is checked with the visitor's RLS-bound session first. Only
  // then do server actions receive the server-only client needed for privileged
  // writes after customer role/VIP columns are revoked.
  try {
    return createAdminClient();
  } catch {
    return null;
  }
}

export async function getAuthorizedAdminSessionClient() {
  if (!isSupabaseConfigured()) {
    return null;
  }

  const viewerClient = await createClient();
  const {
    data: { user },
  } = await viewerClient.auth.getUser();

  if (!user) {
    return null;
  }

  const { data: profile } = await viewerClient
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();

  if (!isAdminRole(profile?.role)) {
    return null;
  }

  return viewerClient;
}
