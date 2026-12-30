export type Product = {
  id: string;
  slug: string;
  name: string;
  description: string;
  price: number;
  duration_days: number;
  duration_label: string;
  warranty: string;
  type: string;
  category: string;
  is_vip_membership: boolean;
  image_url: string | null;
  image_storage_path?: string | null;
  old_price?: number;
  sales_count?: number;
  activation_label?: string;
  is_featured?: boolean;
  featured_rank?: number;
};

export type TrustMedia = {
  id: string;
  image_url: string;
  storage_path: string | null;
  category: "testimonial" | "payment";
  alt_text: string;
  sort_order: number;
  is_visible: boolean;
};

export type SiteBenefit = {
  id: string;
  title: string;
  description: string;
  icon_key: string;
  sort_order: number;
  is_visible: boolean;
};

export type SiteSettings = {
  customer_base: number;
  rating_base_count: number;
  rating_base_average: number;
  subscription_base: number;
  featured_mode: "auto" | "manual";
  trust_wall_layout: "grid" | "slider";
  trust_wall_limit: number;
};

export type HomeMarketingData = {
  metrics: { customers: number; completedSubscriptions: number; rating: number; reviewCount: number };
  featuredProducts: Product[];
  trustMedia: TrustMedia[];
  benefits: SiteBenefit[];
  settings: SiteSettings;
};

export type UserProfile = {
  id: string;
  full_name: string | null;
  is_vip: boolean;
  role: "user" | "admin";
  phone?: string | null;
  contact_email?: string | null;
  wallet_balance?: number;
};

export type SubscriptionRecord = {
  id: string;
  user_id: string;
  product_id: string;
  start_date: string;
  end_date: string;
  status: "active" | "expired" | "cancelled";
  access_details?: string | null;
  products?: Pick<Product, "name" | "slug"> | null;
};
