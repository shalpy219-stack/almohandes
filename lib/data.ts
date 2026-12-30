import { fallbackProducts, getFallbackProduct } from "@/lib/products";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { isUuid } from "@/lib/security";
import type {
  Product,
  SubscriptionRecord,
  UserProfile,
  HomeMarketingData,
  SiteBenefit,
  SiteSettings,
  TrustMedia,
} from "@/types/product";

type ProductRow = Partial<Product> & {
  id: string;
  name: string;
  price: number;
  duration_days: number;
  type: string;
  category: string;
  is_vip_membership: boolean;
  image_url: string | null;
};

function normalizeProduct(row: ProductRow): Product {
  return {
    id: row.id,
    slug: row.slug ?? row.id,
    name: row.name,
    description: row.description ?? "اشتراك رقمي بضمان ودعم من فريق المهندس.",
    price: Number(row.price),
    duration_days: row.duration_days,
    duration_label: row.duration_label ?? `${row.duration_days} يوم`,
    warranty: row.warranty ?? "حسب شروط الباقة",
    type: row.type,
    category: row.category,
    is_vip_membership: row.is_vip_membership,
    image_url: row.image_url,
    image_storage_path: row.image_storage_path ?? null,
    old_price: row.old_price ? Number(row.old_price) : undefined,
    sales_count: Number(row.sales_count ?? 0),
    activation_label: row.activation_label ?? "تفعيل سريع",
    is_featured: Boolean(row.is_featured),
    featured_rank: Number(row.featured_rank ?? 0),
  };
}

const defaultSettings: SiteSettings = {
  customer_base: 700,
  rating_base_count: 250,
  rating_base_average: 4.8,
  subscription_base: 1000,
  featured_mode: "manual",
  trust_wall_layout: "grid",
  trust_wall_limit: 9,
};

const defaultBenefits: SiteBenefit[] = [
  { id: "speed", title: "تفعيل سريع", description: "متابعة شخصية حتى استلام وتفعيل اشتراكك.", icon_key: "zap", sort_order: 1, is_visible: true },
  { id: "support", title: "دعم فني متواصل", description: "نحن معك قبل الشراء وبعده لحل أي مشكلة.", icon_key: "headphones", sort_order: 2, is_visible: true },
  { id: "warranty", title: "ضمان واضح", description: "مدة الضمان مكتوبة قبل الشراء بدون أي مفاجآت.", icon_key: "shield", sort_order: 3, is_visible: true },
  { id: "bundles", title: "باقات موفرة", description: "اجمع خدماتك المفضلة ووفر حتى 15٪ فورًا.", icon_key: "boxes", sort_order: 4, is_visible: true },
];

export async function getHomeMarketingData(products: Product[]): Promise<HomeMarketingData> {
  const fallbackFeatured = products.filter((item) => item.category !== "Bundles").slice(0, 6);
  if (!isSupabaseConfigured()) return { metrics: { customers: 700, completedSubscriptions: 1000, rating: 4.8, reviewCount: 250 }, featuredProducts: fallbackFeatured, trustMedia: [], benefits: defaultBenefits, settings: defaultSettings };

  try {
    const supabase = await createClient();
    const [settingsResult, metricsResult, mediaResult, benefitsResult] = await Promise.all([
      supabase.from("site_settings").select("customer_base, rating_base_count, rating_base_average, subscription_base, featured_mode, trust_wall_layout, trust_wall_limit").eq("id", "main").maybeSingle(),
      supabase.rpc("get_public_trust_metrics"),
      supabase.from("trust_media").select("id, image_url, storage_path, category, alt_text, sort_order, is_visible").eq("is_visible", true).order("sort_order"),
      supabase.from("site_benefits").select("id, title, description, icon_key, sort_order, is_visible").eq("is_visible", true).order("sort_order"),
    ]);
    const settings = settingsResult.data ? { ...defaultSettings, ...settingsResult.data } as SiteSettings : defaultSettings;
    const metricRow = Array.isArray(metricsResult.data) ? metricsResult.data[0] : metricsResult.data;
    let featuredProducts = products.filter((item) => item.is_featured).sort((a, b) => (a.featured_rank ?? 0) - (b.featured_rank ?? 0)).slice(0, 6);
    if (!featuredProducts.length) featuredProducts = fallbackFeatured;
    return {
      settings,
      metrics: {
        customers: Number(metricRow?.customers ?? settings.customer_base),
        completedSubscriptions: Number(metricRow?.monthly_activations ?? settings.subscription_base),
        rating: Number(metricRow?.rating ?? settings.rating_base_average),
        reviewCount: Number(metricRow?.review_count ?? settings.rating_base_count),
      },
      featuredProducts,
      trustMedia: (mediaResult.data ?? []).slice(0, settings.trust_wall_limit) as TrustMedia[],
      benefits: benefitsResult.data?.length ? benefitsResult.data as SiteBenefit[] : defaultBenefits,
    };
  } catch {
    return { metrics: { customers: 700, completedSubscriptions: 1000, rating: 4.8, reviewCount: 250 }, featuredProducts: fallbackFeatured, trustMedia: [], benefits: defaultBenefits, settings: defaultSettings };
  }
}

export async function getProducts(): Promise<Product[]> {
  if (!isSupabaseConfigured()) {
    return fallbackProducts;
  }

  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("products")
      .select("*")
      .order("created_at", { ascending: false });

    if (error || !data?.length) {
      return fallbackProducts;
    }

    return (data as ProductRow[]).map(normalizeProduct);
  } catch {
    return fallbackProducts;
  }
}

export async function getProduct(slugOrId: string): Promise<Product | null> {
  if (!isSupabaseConfigured()) {
    return getFallbackProduct(slugOrId) ?? null;
  }

  try {
    const identifier = slugOrId.trim();
    if (!isUuid(identifier) && !/^[\p{L}\p{N}-]{1,200}$/u.test(identifier)) {
      return getFallbackProduct(identifier) ?? null;
    }
    const supabase = await createClient();
    const { data } = isUuid(identifier)
      ? await supabase.from("products").select("*").eq("id", identifier).maybeSingle()
      : await supabase.from("products").select("*").eq("slug", identifier).maybeSingle();

    return data ? normalizeProduct(data as ProductRow) : getFallbackProduct(identifier) ?? null;
  } catch {
    return getFallbackProduct(slugOrId) ?? null;
  }
}

export async function getViewer() {
  if (!isSupabaseConfigured()) {
    return {
      user: null,
      profile: null as UserProfile | null,
      demo: process.env.NODE_ENV === "development",
    };
  }

  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return { user: null, profile: null, demo: false };
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("id, full_name, is_vip, role, phone, contact_email, wallet_balance")
      .eq("id", user.id)
      .maybeSingle();

    return {
      user,
      profile: profile ? { ...profile, wallet_balance: Number(profile.wallet_balance ?? 0) } as UserProfile : null,
      demo: false,
    };
  } catch {
    return { user: null, profile: null, demo: false };
  }
}

export async function getUserSubscriptions(
  userId: string,
): Promise<SubscriptionRecord[]> {
  if (!isSupabaseConfigured()) {
    return [];
  }

  try {
    const supabase = await createClient();
    const { data } = await supabase
      .from("subscriptions")
      .select(
        "id, user_id, product_id, start_date, end_date, status, products(name, slug)",
      )
      .eq("user_id", userId)
      .order("end_date", { ascending: true });

    return (data ?? []) as unknown as SubscriptionRecord[];
  } catch {
    return [];
  }
}

export type UserSupportTicket = {
  id: string;
  subject: string;
  message: string;
  status: "open" | "in_progress" | "closed";
  admin_reply: string | null;
  created_at: string;
  updated_at: string;
};

export async function getUserSupportTickets(userId: string): Promise<UserSupportTicket[]> {
  if (!isSupabaseConfigured()) return [];

  try {
    const supabase = await createClient();
    const { data } = await supabase
      .from("support_tickets")
      .select("id, subject, message, status, admin_reply, created_at, updated_at")
      .eq("user_id", userId)
      .order("created_at", { ascending: false });
    return (data ?? []) as UserSupportTicket[];
  } catch {
    return [];
  }
}

export type WalletDeposit = { id: string; amount: number; bonus_amount: number; phone_last4: string; status: "pending" | "confirmed" | "rejected"; created_at: string };
export async function getWalletData(userId: string) {
  if (!isSupabaseConfigured()) return { balance: 0, deposits: [] as WalletDeposit[] };
  try {
    const supabase = await createClient();
    const [profileResult, depositsResult] = await Promise.all([
      supabase.from("profiles").select("wallet_balance").eq("id", userId).maybeSingle(),
      supabase.from("wallet_deposits").select("id, amount, bonus_amount, phone_last4, status, created_at").eq("user_id", userId).order("created_at", { ascending: false }).limit(8),
    ]);
    return { balance: Number(profileResult.data?.wallet_balance ?? 0), deposits: (depositsResult.data ?? []).map((item: any) => ({ ...item, amount: Number(item.amount), bonus_amount: Number(item.bonus_amount) })) as WalletDeposit[] };
  } catch { return { balance: 0, deposits: [] as WalletDeposit[] }; }
}
