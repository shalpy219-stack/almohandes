import { NextResponse } from "next/server";
import {
  SESSION_COOKIE,
  createSessionToken,
  createUser,
  findUserByEmail,
  loadUser,
  normalizeEmail,
  sessionCookieOptions,
} from "@/lib/neon/auth";
import { query } from "@/lib/neon/db";
import {
  clearAuthFlowCookieHeaders,
  extractAuthFlowCookieHeader,
  extractSessionCookiePairs,
  normalizeBaseUrl,
  verifyNeonJwtToken,
  type NeonIdentity,
} from "@/lib/neon/oauth-bridge";

// Bridges a Neon Auth (Google) identity into app_users/profiles.
// Preferred path: the browser returns with a one-time
// `neon_auth_session_verifier`; we redeem it server-side against Neon Auth
// together with all auth-flow cookies stored at flow start, obtain the Neon
// JWT (from `set-auth-jwt` or `GET /token`), and verify it cryptographically
// via JWKS (supporting EdDSA/Ed25519 as well as ES*/RS*).
// Legacy path: client sends a Neon JWT directly.

type BridgeFailure = { ok: false; status: number; errorCode: string };
type BridgeSuccess = { ok: true; identity: NeonIdentity };

function safeOriginFromRequest(request: Request): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL;
  if (configured) return normalizeBaseUrl(configured);
  try {
    return normalizeBaseUrl(new URL(request.url).origin);
  } catch {
    return "";
  }
}

function logBridgeFailure(step: string, status: number, errorCode: string) {
  console.error("[auth/bridge] step=%s status=%d errorCode=%s", step, status, errorCode);
}

function failResponse(status: number, errorCode: string) {
  return NextResponse.json(
    { error: errorCode, errorCode },
    { status, headers: { "Cache-Control": "no-store" } },
  );
}

async function redeemVerifier(
  verifier: string,
  authFlowCookieHeader: string | null,
  origin: string,
): Promise<BridgeSuccess | BridgeFailure> {
  const rawBase = process.env.NEON_AUTH_BASE_URL;
  if (!rawBase) {
    logBridgeFailure("config", 500, "neon_auth_not_configured");
    return { ok: false, status: 500, errorCode: "neon_auth_not_configured" };
  }
  if (!authFlowCookieHeader) {
    logBridgeFailure("challenge_cookie", 401, "missing_challenge_cookie");
    return { ok: false, status: 401, errorCode: "missing_challenge_cookie" };
  }

  const base = normalizeBaseUrl(rawBase);
  const requestHeaders: Record<string, string> = {
    Cookie: authFlowCookieHeader,
  };
  if (origin) {
    requestHeaders.Origin = origin;
    requestHeaders.Referer = `${origin}/auth/neon-done`;
  }

  let sessionRes: Response;
  try {
    sessionRes = await fetch(
      `${base}/get-session?neon_auth_session_verifier=${encodeURIComponent(verifier)}`,
      { headers: requestHeaders, cache: "no-store" },
    );
  } catch {
    logBridgeFailure("get_session", 502, "get_session_network_error");
    return { ok: false, status: 502, errorCode: "get_session_network_error" };
  }

  const sessionData = (await sessionRes.json().catch(() => ({}))) as {
    code?: string;
    error?: string;
    user?: { email?: string; name?: string };
  };
  console.log(
    "[auth/bridge] step=get_session status=%d hasUser=%s",
    sessionRes.status,
    Boolean(sessionData?.user?.email),
  );
  if (!sessionRes.ok) {
    const safeCode =
      typeof sessionData?.code === "string" && /^[A-Z0-9_]+$/i.test(sessionData.code)
        ? sessionData.code.toLowerCase()
        : "verifier_exchange_rejected";
    logBridgeFailure("get_session", sessionRes.status, safeCode);
    return { ok: false, status: 401, errorCode: safeCode };
  }

  let token = sessionRes.headers.get("set-auth-jwt")?.trim() ?? "";
  if (!token) {
    const sessionCookies = extractSessionCookiePairs(sessionRes.headers);
    if (!sessionCookies.length) {
      logBridgeFailure("token_fetch", 401, "missing_session_cookie");
      return { ok: false, status: 401, errorCode: "missing_session_cookie" };
    }
    const tokenHeaders: Record<string, string> = {
      Cookie: sessionCookies.join("; "),
    };
    if (origin) {
      tokenHeaders.Origin = origin;
      tokenHeaders.Referer = `${origin}/auth/neon-done`;
    }
    let tokenRes: Response;
    try {
      tokenRes = await fetch(`${base}/token`, {
        headers: tokenHeaders,
        cache: "no-store",
      });
    } catch {
      logBridgeFailure("token_fetch", 502, "token_fetch_network_error");
      return { ok: false, status: 502, errorCode: "token_fetch_network_error" };
    }
    const tokenData = (await tokenRes.json().catch(() => ({}))) as {
      token?: string;
      data?: { token?: string };
    };
    token = tokenData.token ?? tokenData.data?.token ?? "";
    console.log(
      "[auth/bridge] step=token_fetch status=%d hasToken=%s",
      tokenRes.status,
      Boolean(token),
    );
    if (!tokenRes.ok || !token) {
      logBridgeFailure("token_fetch", tokenRes.status, "token_unavailable");
      return { ok: false, status: 401, errorCode: "token_unavailable" };
    }
  }

  const verified = await verifyNeonJwtToken(token, {
    jwksUrl: process.env.NEON_AUTH_JWKS_URL ?? `${base}/.well-known/jwks.json`,
    issuerBaseUrl: base,
  });
  if (!verified.ok) {
    logBridgeFailure("jwt_verify", 401, verified.errorCode);
    return { ok: false, status: 401, errorCode: verified.errorCode };
  }

  const email = verified.identity.email;
  const fallbackName =
    verified.identity.name ??
    (typeof sessionData?.user?.name === "string" && sessionData.user.name.trim()
      ? sessionData.user.name.trim()
      : undefined);
  return {
    ok: true,
    identity: { email, name: fallbackName, sub: verified.identity.sub },
  };
}

export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as {
    verifier?: unknown;
    token?: unknown;
  };
  const rawCookieHeader = request.headers.get("cookie");
  const origin = safeOriginFromRequest(request);
  let result: BridgeSuccess | BridgeFailure;

  if (typeof body.verifier === "string" && body.verifier.trim()) {
    const authFlowCookies = extractAuthFlowCookieHeader(rawCookieHeader);
    console.log(
      "[auth/bridge] step=start cookieCount=%d cookieNames=%s",
      authFlowCookies.names.length,
      authFlowCookies.names.join(",") || "none",
    );
    result = await redeemVerifier(body.verifier.trim(), authFlowCookies.header, origin);
  } else if (typeof body.token === "string" && body.token.trim()) {
    const issuerBaseUrl = process.env.NEON_AUTH_BASE_URL
      ? normalizeBaseUrl(process.env.NEON_AUTH_BASE_URL)
      : undefined;
    const jwksUrl =
      process.env.NEON_AUTH_JWKS_URL ??
      (issuerBaseUrl ? `${issuerBaseUrl}/.well-known/jwks.json` : undefined);
    const verified = await verifyNeonJwtToken(body.token.trim(), {
      jwksUrl,
      issuerBaseUrl,
    });
    if (!verified.ok) {
      logBridgeFailure("legacy_jwt_verify", 401, verified.errorCode);
      result = { ok: false, status: 401, errorCode: verified.errorCode };
    } else {
      result = verified;
    }
  } else {
    logBridgeFailure("validate_request", 400, "missing_verifier_or_token");
    return failResponse(400, "missing_verifier_or_token");
  }

  if (!result.ok) {
    return failResponse(result.status, result.errorCode);
  }

  const { identity } = result;
  const normalizedEmail = normalizeEmail(identity.email);
  let user: { id: string; email: string | null; phone: string | null; role: string };
  try {
    const existing = await findUserByEmail(normalizedEmail);
    if (existing) {
      user = { id: existing.id, email: existing.email, phone: existing.phone, role: existing.role };
    } else {
      try {
        user = await createUser({ email: normalizedEmail, fullName: identity.name });
      } catch (insertError: unknown) {
        const pgCode = (insertError as { code?: string } | null)?.code;
        if (pgCode === "23505") {
          const raced = await findUserByEmail(normalizedEmail);
          if (!raced) throw insertError;
          user = { id: raced.id, email: raced.email, phone: raced.phone, role: raced.role };
        } else {
          throw insertError;
        }
      }
    }
    if (existing) {
      await query(
        `update profiles
            set full_name = coalesce(full_name, $2),
                email = coalesce(nullif(trim(email), ''), $3),
                contact_email = coalesce(nullif(trim(contact_email), ''), $3)
          where id = $1`,
        [user.id, identity.name ?? null, normalizedEmail],
      );
    }
    // Always re-read the authoritative DB role after sync before minting the cookie
    // (never overwrite an existing elevated role or trust Neon Auth's default role).
    const authoritative = await loadUser(user.id);
    if (!authoritative) {
      logBridgeFailure("db_reload", 500, "db_user_missing_after_sync");
      return failResponse(500, "db_user_missing_after_sync");
    }
    user = authoritative;
  } catch (dbError: unknown) {
    const pgCode = (dbError as { code?: string } | null)?.code;
    const safeCode =
      typeof pgCode === "string" && /^[A-Z0-9]+$/i.test(pgCode)
        ? `db_link_${pgCode.toLowerCase()}`
        : "db_link_failed";
    logBridgeFailure("db_link", 500, safeCode);
    return failResponse(500, safeCode);
  }

  const response = NextResponse.json(
    { success: true, role: user.role },
    { headers: { "Cache-Control": "no-store" } },
  );
  response.cookies.set(SESSION_COOKIE, createSessionToken(user), sessionCookieOptions());
  if (typeof body.verifier === "string" && body.verifier.trim()) {
    for (const clearHeader of clearAuthFlowCookieHeaders(rawCookieHeader)) {
      response.headers.append("Set-Cookie", clearHeader);
    }
  }
  console.log("[auth/bridge] step=session_issued status=200 role=%s", user.role);
  return response;
}
