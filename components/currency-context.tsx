"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { CurrencyCode, StoreSettings } from "@/lib/store-settings";

type CurrencyValue = {
  currency: CurrencyCode;
  setCurrency: (currency: CurrencyCode) => void;
  convert: (egp: number) => number;
  formatPrice: (egp: number, options?: { compact?: boolean }) => string;
  settings: StoreSettings;
};

const CurrencyContext = createContext<CurrencyValue | null>(null);
const STORAGE_KEY = "al-mohandes-currency-v1";
const MANUAL_KEY = "al-mohandes-currency-manual-v1";

export function CurrencyProvider({ settings, children }: { settings: StoreSettings; children: React.ReactNode }) {
  const [currency, setCurrent] = useState<CurrencyCode>(settings.default_currency);
  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY) as CurrencyCode | null;
    const manual = localStorage.getItem(MANUAL_KEY) === "1";
    if (saved) setCurrent(saved);
    if (manual || !settings.auto_currency_enabled) return;
    const country = new URLSearchParams(location.search).get("country");
    const controller = new AbortController();
    fetch(`/api/geo-currency${country ? `?country=${encodeURIComponent(country)}` : ""}`, { signal: controller.signal })
      .then((response) => response.ok ? response.json() : null)
      .then((data) => { if (data?.currency) { setCurrent(data.currency); localStorage.setItem(STORAGE_KEY, data.currency); document.cookie = `al-mohandes-currency=${data.currency};path=/;max-age=31536000;samesite=lax`; } })
      .catch(() => undefined);
    return () => controller.abort();
  }, [settings.auto_currency_enabled]);
  const setCurrency = useCallback((next: CurrencyCode) => {
    setCurrent(next); localStorage.setItem(STORAGE_KEY, next); localStorage.setItem(MANUAL_KEY, "1");
    document.cookie = `al-mohandes-currency=${next};path=/;max-age=31536000;samesite=lax`;
  }, []);
  const convert = useCallback((egp: number) => egp / (settings.exchange_rates[currency] || 1), [currency, settings.exchange_rates]);
  const formatPrice = useCallback((egp: number, options?: { compact?: boolean }) => {
    const value = convert(egp);
    if (currency === "USD") return new Intl.NumberFormat("en-US", {
      style: "currency", currency: "USD", currencyDisplay: "narrowSymbol",
      notation: options?.compact ? "compact" : "standard", maximumFractionDigits: 2,
    }).format(value);
    const labels: Partial<Record<CurrencyCode, string>> = {
      EGP: "جنيه", SAR: "ريال", AED: "درهم", KWD: "دينار",
      QAR: "ريال", OMR: "ريال", BHD: "دينار", JOD: "دينار",
    };
    const number = new Intl.NumberFormat("ar-EG", {
      notation: options?.compact ? "compact" : "standard",
      maximumFractionDigits: currency === "KWD" || currency === "BHD" ? 3 : currency === "EGP" ? 0 : 2,
    }).format(value);
    return `${number} ${labels[currency] ?? currency}`;
  }, [currency, convert]);
  const value = useMemo(() => ({ currency, setCurrency, convert, formatPrice, settings }), [currency, setCurrency, convert, formatPrice, settings]);
  return <CurrencyContext.Provider value={value}>{children}</CurrencyContext.Provider>;
}

export function useCurrency() {
  const value = useContext(CurrencyContext);
  if (!value) throw new Error("useCurrency must be used inside CurrencyProvider");
  return value;
}
