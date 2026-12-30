import { NextResponse, type NextRequest } from "next/server";

// Google sign-in via Neon Auth (Managed Better Auth, shared Google provider).
// POST starts the flow server-side. Neon Auth returns a one-time
// `__Secure-neon-auth.session_challenge` cookie that MUST be presented when
// exchanging the `neon_auth_session_verifier` after Google redirects back.
// We store it on our own domain (HttpOnly) so the bridge can redeem it
// server-side; without this the exchange always fails.
export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => ({}));
  const next =
    typeof body.next === "string" && body.next.startsWith("/") && !body.next.startsWith("//")
      ? body.next
      : "/dashboard";
  const base = process.env.NEON_AUTH_BASE_URL;
  if (!base || !base.startsWith("http")) {
    return NextResponse.json({ error: "google_not_configured" }, { status: 500 });
  }
  const origin = process.env.NEXT_PUBLIC_SITE_URL ?? request.nextUrl.origin;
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
  const response = NextResponse.json({ url: data.url });
  const setCookies =
    typeof (res.headers as any).getSetCookie === "function"
      ? (res.headers as any).getSetCookie()
      : [res.headers.get("set-cookie")].filter(Boolean);
  let stored = false;
  for (const raw of setCookies as string[]) {
    const pair = raw.split(";")[0];
    const eq = pair.indexOf("=");
    if (eq < 1) continue;
    const name = pair.slice(0, eq).trim();
    const value = pair.slice(eq + 1).trim();
    if (!name.includes("session_challenge") && !name.includes("session_challange")) continue;
    const maxAgeMatch = raw.match(/max-age=(\d+)/i);
    response.cookies.set(name, value, {
      httpOnly: true,
      secure: true,
      sameSite: "lax",
      path: "/",
      maxAge: maxAgeMatch ? parseInt(maxAgeMatch[1], 10) : 600,
    });
    stored = true;
  }
  console.log("[auth/google] flow started, challenge cookie stored:", stored);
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
