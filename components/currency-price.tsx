"use client";
import { useCurrency } from "@/components/currency-context";
export function CurrencyPrice({ value, className = "" }: { value: number; className?: string }) {
  const { formatPrice } = useCurrency();
  return <span className={className} data-price>{formatPrice(value)}</span>;
}
