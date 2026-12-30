import { createHash } from "crypto";
import { headers } from "next/headers";
import { createAdminClient } from "@/lib/supabase/admin";

export function isUuid(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

export function cleanText(value: unknown, maxLength: number) {
  return String(value ?? "").trim().replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").slice(0, maxLength);
}

export async function readJsonObject(request: Request) {
  try {
    const value = await request.json();
    return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : null;
  } catch {
    return null;
  }
}

/** Reject browser mutation requests that were initiated from another origin. */
export function hasTrustedOrigin(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  try {
    const originHost = new URL(origin).host.toLowerCase();
    const forwardedHost = request.headers.get("x-forwarded-host")?.split(",")[0]?.trim().toLowerCase();
    const host = forwardedHost || request.headers.get("host")?.toLowerCase();
    return Boolean(host && originHost === host);
  } catch {
    return false;
  }
}

export async function requestFingerprint(extra = "") {
  const requestHeaders = await headers();
  const forwarded = requestHeaders.get("cf-connecting-ip") ?? requestHeaders.get("x-forwarded-for")?.split(",")[0] ?? "unknown";
  const agent = requestHeaders.get("user-agent") ?? "unknown";
  return createHash("sha256").update(`${forwarded}|${agent}|${extra}`).digest("hex");
}

export async function consumeRateLimit(scope: string, identity: string, limit: number, windowSeconds: number) {
  const key = createHash("sha256").update(`${scope}|${identity}`).digest("hex");
  try {
    const admin = createAdminClient();
    const { data, error } = await admin.rpc("consume_rate_limit", {
      p_bucket_key: key,
      p_limit: limit,
      p_window_seconds: windowSeconds,
    });
    if (error) throw error;
    return data === true;
  } catch (error) {
    console.error(JSON.stringify({ level: "error", event: "rate_limit_unavailable", scope, message: error instanceof Error ? error.message : "unknown" }));
    return false;
  }
}

export function hasValidImageSignature(bytes: Uint8Array, mime: string) {
  const png = bytes[0] === 137 && bytes[1] === 80 && bytes[2] === 78 && bytes[3] === 71;
  const jpeg = bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255;
  const webp = String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" && String.fromCharCode(...bytes.slice(8, 12)) === "WEBP";
  return mime === "image/png" ? png : mime === "image/jpeg" ? jpeg : mime === "image/webp" ? webp : false;
}
