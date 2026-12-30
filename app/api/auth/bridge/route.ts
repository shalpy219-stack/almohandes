import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createPublicKey, verify as cryptoVerify } from "crypto";
import {
  SESSION_COOKIE,
  createSessionToken,
  createUser,
  findUserByEmail,
  sessionCookieOptions,
} from "@/lib/neon/auth";
import { query } from "@/lib/neon/db";

// Bridges a Neon Auth (Google) identity into app_users/profiles.
// Preferred path: the browser returns with a one-time
// `neon_auth_session_verifier`; we redeem it server-side against Neon Auth
// together with the challenge cookie stored at flow start, then fetch the
// Neon JWT with the resulting session cookie and verify it via JWKS.
// Legacy path: client sends a Neon JWT directly.
async function verifyNeonJwt(token: string): Promise<{ email: string; name?: string } | null> {
  const [headerB64, payloadB64, signatureB64] = token.split(".");
  if (!headerB64 || !payloadB64 || !signatureB64) return null;
  const header = JSON.parse(Buffer.from(headerB64, "base64url").toString("utf8"));
  const payload = JSON.parse(Buffer.from(payloadB64, "base64url").toString("utf8"));
  if (payload.exp && payload.exp < Math.floor(Date.now() / 1000)) return null;
  const jwksUrl = process.env.NEON_AUTH_JWKS_URL;
  if (!jwksUrl) return null;
  const jwks = await (await fetch(jwksUrl)).json();
  const jwk = (jwks.keys ?? []).find((k: any) => k.kid === header.kid) ?? jwks.keys?.[0];
  if (!jwk) return null;
  const key = createPublicKey({ key: jwk, format: "jwk" });
  const ok = cryptoVerify(
    "sha256",
    Buffer.from(`${headerB64}.${payloadB64}`),
    { key, dsaEncoding: header.alg === "ES256" ? "ieee-p1363" : undefined },
    Buffer.from(signatureB64, "base64url"),
  );
  if (!ok || !payload.email) return null;
  return { email: payload.email, name: payload.name };
}

function cookiePairs(res: Response): string[] {
  const raw =
    typeof (res.headers as any).getSetCookie === "function"
      ? (res.headers as any).getSetCookie()
      : [res.headers.get("set-cookie")].filter(Boolean);
  return (raw as string[]).map((c) => c.split(";")[0].trim()).filter((c) => c.includes("="));
}

async function redeemVerifier(
  verifier: string,
  challengeCookie: string | null,
): Promise<{ email: string; name?: string } | null> {
  const base = process.env.NEON_AUTH_BASE_URL;
  if (!base) {
    console.error("[auth/bridge] NEON_AUTH_BASE_URL missing");
    return null;
  }
  const origin = process.env.NEXT_PUBLIC_SITE_URL ?? "";
  const headers: Record<string, string> = { Origin: origin };
  if (challengeCookie) headers.Cookie = challengeCookie;
  else console.error("[auth/bridge] challenge cookie missing on request");

  const sessionRes = await fetch(
    `${base}/get-session?neon_auth_session_verifier=${encodeURIComponent(verifier)}`,
    { headers },
  );
  const sessionData = await sessionRes.json().catch(() => ({}));
  console.log(
    "[auth/bridge] get-session status",
    sessionRes.status,
    "keys",
    Object.keys(sessionData ?? {}),
    "hasUser",
    Boolean(sessionData?.user?.email),
  );
  if (!sessionRes.ok) {
    console.error("[auth/bridge] verifier exchange rejected", sessionRes.status, sessionData?.code ?? sessionData?.message ?? "");
    return null;
  }

  // Exchange the Neon session for a JWT and verify it cryptographically.
  const sessionCookies = cookiePairs(sessionRes);
  if (sessionCookies.length) {
    const tokenRes = await fetch(`${base}/token`, {
      headers: { Origin: origin, Cookie: sessionCookies.join("; ") },
    });
    const tokenData = await tokenRes.json().catch(() => ({}));
    const token = tokenData.token ?? tokenData.data?.token;
    console.log("[auth/bridge] token fetch status", tokenRes.status, "hasToken", Boolean(token));
    if (token) {
      const identity = await verifyNeonJwt(token);
      if (identity) return identity;
      console.error("[auth/bridge] JWT verification failed");
    }
  } else {
    console.error("[auth/bridge] get-session returned no session cookie");
  }

  // The verifier+challenge exchange itself is authenticated by Neon Auth;
  // fall back to the user it returned.
  const email = sessionData?.user?.email;
  if (typeof email === "string" && email.includes("@")) {
    return { email, name: sessionData.user.name };
  }
  console.error("[auth/bridge] no identity from verifier exchange");
  return null;
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}));
  let identity: { email: string; name?: string } | null = null;

  if (typeof body.verifier === "string" && body.verifier) {
    const cookieStore = await cookies();
    const challenge =
      cookieStore.get("__Secure-neon-auth.session_challenge") ??
      cookieStore.get("__Secure-neon-auth.session_challange");
    const challengeCookie = challenge ? `${challenge.name}=${challenge.value}` : null;
    identity = await redeemVerifier(body.verifier, challengeCookie);
  } else if (typeof body.token === "string" && body.token) {
    identity = await verifyNeonJwt(body.token);
    if (!identity) console.error("[auth/bridge] legacy JWT rejected");
  } else {
    console.error("[auth/bridge] request without verifier or token");
  }

  if (!identity) return NextResponse.json({ error: "invalid_token" }, { status: 401 });
  const existing = await findUserByEmail(identity.email);
  const user = existing
    ? { id: existing.id, email: existing.email, phone: existing.phone, role: existing.role }
    : await createUser({ email: identity.email, fullName: identity.name });
  if (existing && identity.name) {
    await query("update profiles set full_name = coalesce(full_name, $2) where id = $1", [user.id, identity.name]);
  }
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, createSessionToken(user), sessionCookieOptions());
  console.log("[auth/bridge] session issued, role", user.role);
  return NextResponse.json({ success: true, role: user.role });
}
