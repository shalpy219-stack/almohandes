import { NextResponse, type NextRequest } from "next/server";
import { extractAuthFlowSetCookies, normalizeBaseUrl } from "@/lib/neon/oauth-bridge";

// Google sign-in via Neon Auth (Managed Better Auth, shared Google provider).
// POST starts the flow server-side. Neon Auth returns auth-flow cookies
// (including `__Secure-neon-auth.session_challenge` and/or `session_challange`)
// that MUST be presented when exchanging `neon_auth_session_verifier` after
// Google redirects back. We preserve their exact raw name=value encoding on our
// own domain (HttpOnly; Secure; SameSite=Lax) so the bridge can redeem them.
export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => ({}));
  const next =
    typeof body.next === "string" && body.next.startsWith("/") && !body.next.startsWith("//")
      ? body.next
      : "/dashboard";
  const rawBase = process.env.NEON_AUTH_BASE_URL;
  if (!rawBase || !rawBase.startsWith("http")) {
    return NextResponse.json({ error: "google_not_configured" }, { status: 500 });
  }
  const base = normalizeBaseUrl(rawBase);
  const origin = normalizeBaseUrl(process.env.NEXT_PUBLIC_SITE_URL ?? request.nextUrl.origin);
  const res = await fetch(`${base}/sign-in/social`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Origin: origin },
    body: JSON.stringify({
      provider: "google",
      callbackURL: `${origin}/auth/neon-done?next=${encodeURIComponent(next)}`,
    }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.url) {
    console.error("[auth/google] sign-in/social failed", res.status, data?.message ?? data?.code ?? "");
    return NextResponse.json({ error: data.message ?? "google_failed" }, { status: 502 });
  }
  const response = NextResponse.json(
    { url: data.url },
    { headers: { "Cache-Control": "no-store" } },
  );
  const { setCookies, cookieNames } = extractAuthFlowSetCookies(res.headers);
  for (const headerValue of setCookies) {
    response.headers.append("Set-Cookie", headerValue);
  }
  console.log(
    "[auth/google] flow started, challenge cookies stored:",
    cookieNames.length,
    cookieNames.join(","),
  );
  return response;
}

export async function GET(request: NextRequest) {
  const next = request.nextUrl.searchParams.get("next") ?? "/dashboard";
  const login = request.nextUrl.clone();
  login.pathname = "/login";
  login.search = "";
  login.searchParams.set("next", next);
  return NextResponse.redirect(login);
}
