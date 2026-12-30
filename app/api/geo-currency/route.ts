import { NextRequest, NextResponse } from "next/server";
import { countryCurrency } from "@/lib/store-settings";

export const dynamic = "force-dynamic";
const allowed = new Set(["EG", "SA", "AE", "US", "KW", "QA", "OM", "BH", "JO"]);

export async function GET(request: NextRequest) {
  const override = request.nextUrl.searchParams.get("country")?.toUpperCase();
  const hostname = request.nextUrl.hostname.toLowerCase();
  const isLocal = hostname === "127.0.0.1" || hostname === "localhost" || hostname === "::1";
  let country = override && allowed.has(override)
    ? override
    : isLocal
      ? "EG"
      : request.headers.get("cf-ipcountry") || request.headers.get("x-vercel-ip-country") || request.headers.get("x-country-code") || "";
  if (!country) {
    const controller = new AbortController(); const timeout = setTimeout(() => controller.abort(), 1500);
    try { country = (await (await fetch("https://ipapi.co/country/", { signal: controller.signal, cache: "no-store" })).text()).trim().toUpperCase(); } catch { country = "EG"; } finally { clearTimeout(timeout); }
  }
  country = country || "EG";
  return NextResponse.json({ country, currency: countryCurrency[country] ?? "USD" }, { headers: { "Cache-Control": override ? "no-store" : "public, max-age=300" } });
}
