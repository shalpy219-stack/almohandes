import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export type CurrencyCode = "EGP" | "SAR" | "AED" | "KWD" | "USD" | "QAR" | "OMR" | "BHD" | "JOD";
export type StoreSettings = {
  working_hours_primary: string;
  working_hours_note: string;
  show_working_hours: boolean;
  whatsapp_url: string;
  whatsapp_enabled: boolean;
  telegram_url: string;
  telegram_enabled: boolean;
  floating_chat_enabled: boolean;
  auto_currency_enabled: boolean;
  default_currency: CurrencyCode;
  default_theme: "light" | "dark";
  exchange_rates: Record<CurrencyCode, number>;
};

export const defaultStoreSettings: StoreSettings = {
  working_hours_primary: "من 10 صباحاً حتى 2 فجراً",
  working_hours_note: "بتوقيت القاهرة — يومياً",
  show_working_hours: true,
  whatsapp_url: "https://wa.me/201029503746",
  whatsapp_enabled: true,
  telegram_url: "https://t.me/almohandes_store",
  telegram_enabled: true,
  floating_chat_enabled: true,
  auto_currency_enabled: true,
  default_currency: "EGP",
  default_theme: "light",
  exchange_rates: { EGP: 1, USD: 48.5, SAR: 12.93, AED: 13.2, KWD: 157.5, QAR: 13.32, OMR: 126, BHD: 128.7, JOD: 68.4 },
};

function safeUrl(value: unknown, fallback: string) {
  if (typeof value !== "string" || !value.trim()) return fallback;
  try { return new URL(value).protocol === "https:" ? value : fallback; } catch { return fallback; }
}

export function normalizeStoreSettings(value: Partial<StoreSettings> | null | undefined): StoreSettings {
  const rawRates = value?.exchange_rates ?? defaultStoreSettings.exchange_rates;
  const rates = Object.fromEntries(Object.entries(defaultStoreSettings.exchange_rates).map(([code, fallback]) => {
    const next = Number(rawRates[code as CurrencyCode]);
    return [code, Number.isFinite(next) && next > 0 ? next : fallback];
  })) as Record<CurrencyCode, number>;
  const allowedCurrencies: CurrencyCode[] = ["EGP", "SAR", "AED", "KWD", "USD", "QAR", "OMR", "BHD", "JOD"];
  return {
    ...defaultStoreSettings,
    ...value,
    working_hours_primary: String(value?.working_hours_primary ?? defaultStoreSettings.working_hours_primary).slice(0, 120),
    working_hours_note: String(value?.working_hours_note ?? defaultStoreSettings.working_hours_note).slice(0, 160),
    whatsapp_url: safeUrl(value?.whatsapp_url, defaultStoreSettings.whatsapp_url),
    telegram_url: safeUrl(value?.telegram_url, defaultStoreSettings.telegram_url),
    default_currency: allowedCurrencies.includes(value?.default_currency as CurrencyCode) ? value!.default_currency! : "EGP",
    default_theme: value?.default_theme === "dark" ? "dark" : "light",
    exchange_rates: rates,
  };
}

export async function getStoreSettings(): Promise<StoreSettings> {
  if (!isSupabaseConfigured()) return defaultStoreSettings;
  try {
    const client = await createClient();
    const { data, error } = await client.from("store_settings").select("*").eq("id", "main").maybeSingle();
    if (error || !data) return defaultStoreSettings;
    return normalizeStoreSettings({
      ...data,
      exchange_rates: {
        EGP: 1, USD: Number(data.usd_egp), SAR: Number(data.sar_egp), AED: Number(data.aed_egp), KWD: Number(data.kwd_egp),
        QAR: Number(data.qar_egp), OMR: Number(data.omr_egp), BHD: Number(data.bhd_egp), JOD: Number(data.jod_egp),
      },
    });
  } catch { return defaultStoreSettings; }
}

export const countryCurrency: Record<string, CurrencyCode> = { EG: "EGP", SA: "SAR", AE: "AED", KW: "KWD", QA: "QAR", OM: "OMR", BH: "BHD", JO: "JOD" };
