import type { Product, SiteBenefit, SiteSettings, TrustMedia } from "@/types/product";
import type { StoreSettings } from "@/lib/store-settings";

export type AdminUser = {
  id: string;
  email: string;
  phone: string | null;
  full_name: string | null;
  is_vip: boolean;
  role: "user" | "admin";
};

export type AdminSubscription = {
  id: string;
  user_id: string;
  user_name: string;
  product_id: string;
  product_name: string;
  start_date: string;
  end_date: string;
  status: "active" | "expired" | "cancelled";
};

export type TicketStatus = "open" | "in_progress" | "closed";

export type AdminSupportTicket = {
  id: string;
  user_id: string;
  user_name: string;
  user_email: string;
  subject: string;
  message: string;
  status: TicketStatus;
  admin_reply: string | null;
  created_at: string;
  updated_at: string;
};

export type PendingOrderStatus = "pending" | "confirmed" | "rejected";

export type AdminPendingOrder = {
  id: string;
  user_id: string;
  user_name: string;
  user_email: string;
  product_id: string;
  product_name: string;
  payer_phone: string;
  amount_paid: number;
  payment_proof_path: string | null;
  payment_proof_url: string | null;
  status: PendingOrderStatus;
  created_at: string;
};

export type AdminWalletDeposit = {
  id: string;
  user_id: string;
  user_name: string;
  user_email: string;
  amount: number;
  phone_last4: string;
  bonus_amount: number;
  payment_proof_path: string | null;
  payment_proof_url: string | null;
  status: "pending" | "confirmed" | "rejected";
  created_at: string;
};

export type AdminCategory = { id: string; slug: string; name_ar: string; description: string | null; icon_key: string; sort_order: number; is_featured: boolean };

export type AdminData = {
  authorized: boolean;
  demo: boolean;
  users: AdminUser[];
  products: Product[];
  subscriptions: AdminSubscription[];
  tickets: AdminSupportTicket[];
  orders: AdminPendingOrder[];
  deposits: AdminWalletDeposit[];
  categories: AdminCategory[];
  search_terms: { query: string; count: number; results_count: number }[];
  last_seen_by_user: Record<string, string | null>;
  settings: SiteSettings;
  trust_media: TrustMedia[];
  benefits: SiteBenefit[];
  store_settings: StoreSettings;
};
