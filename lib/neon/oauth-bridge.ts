import { createPublicKey, verify as cryptoVerify, type JsonWebKey as CryptoJsonWebKey } from "crypto";

export interface NeonIdentity {
  email: string;
  name?: string;
  sub?: string;
}

export type JwtVerifyResult =
  | { ok: true; identity: NeonIdentity }
  | { ok: false; errorCode: string };

const FLOW_COOKIE_EXCLUDED = new Set([
  "almohandes_session",
  "__Secure-neon-auth.session_token",
  "__Secure-neon-auth.session_data",
  "neon-auth.session_token",
  "neon-auth.session_data",
]);

export function normalizeBaseUrl(url: string): string {
  return url.trim().replace(/\/+$/, "");
}

// Safely split a combined Set-Cookie header without breaking on commas inside Expires=...
export function splitSetCookieHeader(header: string): string[] {
  const cookies: string[] = [];
  let start = 0;
  let inExpires = false;

  for (let i = 0; i < header.length; i++) {
    const ch = header[i];
    if (ch === ";") {
      inExpires = false;
      continue;
    }
    if (ch === "e" || ch === "E") {
      if (header.slice(i, i + 8).toLowerCase() === "expires=") {
        inExpires = true;
      }
    }
    if (ch === "," && !inExpires) {
      const part = header.slice(start, i).trim();
      if (part) cookies.push(part);
      start = i + 1;
    }
  }
  const tail = header.slice(start).trim();
  if (tail) cookies.push(tail);
  return cookies;
}

export function getRawSetCookies(headers: Headers): string[] {
  const getSetCookie = (headers as Headers & { getSetCookie?: () => string[] }).getSetCookie;
  if (typeof getSetCookie === "function") {
    const list = getSetCookie.call(headers);
    if (Array.isArray(list)) return list.filter(Boolean);
  }
  const combined = headers.get("set-cookie");
  return combined ? splitSetCookieHeader(combined) : [];
}

export function parseCookiePair(rawCookieOrPair: string): { name: string; value: string } | null {
  const pair = rawCookieOrPair.split(";")[0]?.trim() ?? "";
  const eq = pair.indexOf("=");
  if (eq < 1) return null;
  const name = pair.slice(0, eq).trim();
  const value = pair.slice(eq + 1).trim();
  if (!name) return null;
  return { name, value };
}

export function isNeonAuthFlowCookieName(name: string): boolean {
  if (!name || FLOW_COOKIE_EXCLUDED.has(name)) return false;
  if (name.includes("session_challenge") || name.includes("session_challange")) return true;
  if (name.includes("neon-auth.")) return true;
  if (name.toLowerCase().includes("state") && name.toLowerCase().includes("auth")) return true;
  return false;
}

// Rewrites Neon Auth flow Set-Cookie headers for our own domain while preserving
// exact raw `name=value` encoding (avoiding NextResponse.cookies.set double-encoding).
export function extractAuthFlowSetCookies(headers: Headers): {
  setCookies: string[];
  cookieNames: string[];
} {
  const setCookies: string[] = [];
  const cookieNames: string[] = [];

  for (const raw of getRawSetCookies(headers)) {
    const parsed = parseCookiePair(raw);
    if (!parsed || !isNeonAuthFlowCookieName(parsed.name)) continue;
    const maxAgeMatch = raw.match(/max-age=(\d+)/i);
    const maxAge = maxAgeMatch ? parseInt(maxAgeMatch[1], 10) : 600;
    setCookies.push(
      `${parsed.name}=${parsed.value}; Path=/; Max-Age=${maxAge}; HttpOnly; Secure; SameSite=Lax`,
    );
    cookieNames.push(parsed.name);
  }

  return { setCookies, cookieNames };
}

// Extracts all Neon Auth flow cookies from an incoming Cookie header, preserving exact raw values.
export function extractAuthFlowCookieHeader(cookieHeader: string | null): {
  header: string | null;
  names: string[];
} {
  if (!cookieHeader) return { header: null, names: [] };
  const pairs: string[] = [];
  const names: string[] = [];

  for (const segment of cookieHeader.split(";")) {
    const parsed = parseCookiePair(segment);
    if (!parsed || !isNeonAuthFlowCookieName(parsed.name)) continue;
    pairs.push(`${parsed.name}=${parsed.value}`);
    names.push(parsed.name);
  }

  return { header: pairs.length ? pairs.join("; ") : null, names };
}

export function clearAuthFlowCookieHeaders(cookieHeader: string | null): string[] {
  const { names } = extractAuthFlowCookieHeader(cookieHeader);
  return names.map(
    (name) => `${name}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax`,
  );
}

export function extractSessionCookiePairs(headers: Headers): string[] {
  const pairs: string[] = [];
  for (const raw of getRawSetCookies(headers)) {
    const parsed = parseCookiePair(raw);
    if (!parsed) continue;
    pairs.push(`${parsed.name}=${parsed.value}`);
  }
  return pairs;
}

type JwkEntry = CryptoJsonWebKey & {
  kid?: string;
  alg?: string;
  kty?: string;
  crv?: string;
};

type VerifySpec =
  | { algorithm: string | null; dsaEncoding?: "ieee-p1363" }
  | null;

function resolveVerifySpec(headerAlg: unknown, jwk: JwkEntry): VerifySpec {
  if (typeof headerAlg !== "string" || !headerAlg || headerAlg === "none") return null;
  if (jwk.alg && jwk.alg !== headerAlg) return null;

  switch (headerAlg) {
    case "EdDSA":
      if (jwk.kty !== "OKP" || (jwk.crv !== "Ed25519" && jwk.crv !== "Ed448")) return null;
      return { algorithm: null };
    case "ES256":
      if (jwk.kty !== "EC" || jwk.crv !== "P-256") return null;
      return { algorithm: "sha256", dsaEncoding: "ieee-p1363" };
    case "ES384":
      if (jwk.kty !== "EC" || jwk.crv !== "P-384") return null;
      return { algorithm: "sha384", dsaEncoding: "ieee-p1363" };
    case "ES512":
      if (jwk.kty !== "EC" || jwk.crv !== "P-521") return null;
      return { algorithm: "sha512", dsaEncoding: "ieee-p1363" };
    case "RS256":
      if (jwk.kty !== "RSA") return null;
      return { algorithm: "sha256" };
    case "RS384":
      if (jwk.kty !== "RSA") return null;
      return { algorithm: "sha384" };
    case "RS512":
      if (jwk.kty !== "RSA") return null;
      return { algorithm: "sha512" };
    default:
      return null;
  }
}

function decodeJwtPart(segment: string): Record<string, unknown> | null {
  try {
    const parsed: unknown = JSON.parse(Buffer.from(segment, "base64url").toString("utf8"));
    return parsed && typeof parsed === "object" && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}

function isAllowedIssuer(iss: unknown, issuerBaseUrl?: string): boolean {
  if (!issuerBaseUrl) return true;
  if (typeof iss !== "string" || !iss) return false;
  const normalizedBase = normalizeBaseUrl(issuerBaseUrl);
  const normalizedIss = normalizeBaseUrl(iss);
  if (normalizedIss === normalizedBase) return true;
  try {
    const baseOrigin = new URL(normalizedBase).origin;
    return normalizedIss === baseOrigin;
  } catch {
    return false;
  }
}

export async function verifyNeonJwtToken(
  token: string,
  options: {
    jwksUrl?: string;
    issuerBaseUrl?: string;
    clockToleranceSeconds?: number;
    fetchImpl?: typeof fetch;
    jwksOverride?: { keys?: JwkEntry[] };
  },
): Promise<JwtVerifyResult> {
  const parts = token.split(".");
  if (parts.length !== 3 || !parts[0] || !parts[1] || !parts[2]) {
    return { ok: false, errorCode: "jwt_malformed" };
  }
  const [headerB64, payloadB64, signatureB64] = parts;
  const header = decodeJwtPart(headerB64);
  const payload = decodeJwtPart(payloadB64);
  if (!header || !payload) {
    return { ok: false, errorCode: "jwt_decode_failed" };
  }

  const now = Math.floor(Date.now() / 1000);
  const tolerance = options.clockToleranceSeconds ?? 60;
  if (typeof payload.exp !== "number" || !Number.isFinite(payload.exp)) {
    return { ok: false, errorCode: "jwt_missing_exp" };
  }
  if (payload.exp + tolerance < now) {
    return { ok: false, errorCode: "jwt_expired" };
  }
  if (payload.nbf !== undefined) {
    if (typeof payload.nbf !== "number" || !Number.isFinite(payload.nbf)) {
      return { ok: false, errorCode: "jwt_invalid_nbf" };
    }
    if (payload.nbf - tolerance > now) {
      return { ok: false, errorCode: "jwt_not_yet_valid" };
    }
  }
  if (!isAllowedIssuer(payload.iss, options.issuerBaseUrl)) {
    return { ok: false, errorCode: "jwt_invalid_issuer" };
  }

  let keys: JwkEntry[];
  if (options.jwksOverride) {
    keys = Array.isArray(options.jwksOverride.keys) ? options.jwksOverride.keys : [];
  } else {
    if (!options.jwksUrl) return { ok: false, errorCode: "jwks_url_missing" };
    const fetchFn = options.fetchImpl ?? fetch;
    let jwksRes: Response;
    try {
      jwksRes = await fetchFn(options.jwksUrl, { cache: "no-store" });
    } catch {
      return { ok: false, errorCode: "jwks_fetch_failed" };
    }
    if (!jwksRes.ok) return { ok: false, errorCode: "jwks_fetch_failed" };
    const jwks = (await jwksRes.json().catch(() => null)) as { keys?: JwkEntry[] } | null;
    keys = Array.isArray(jwks?.keys) ? jwks.keys : [];
  }

  if (!keys.length) return { ok: false, errorCode: "jwks_empty" };
  const jwk =
    typeof header.kid === "string" && header.kid
      ? keys.find((k) => k.kid === header.kid)
      : keys.length === 1
        ? keys[0]
        : undefined;
  if (!jwk) return { ok: false, errorCode: "jwt_jwk_not_found" };

  const spec = resolveVerifySpec(header.alg, jwk);
  if (!spec) return { ok: false, errorCode: "jwt_unsupported_alg" };

  let ok = false;
  try {
    const key = createPublicKey({ key: jwk, format: "jwk" });
    const signedData = Buffer.from(`${headerB64}.${payloadB64}`);
    const signature = Buffer.from(signatureB64, "base64url");
    ok = cryptoVerify(
      spec.algorithm,
      signedData,
      spec.dsaEncoding ? { key, dsaEncoding: spec.dsaEncoding } : key,
      signature,
    );
  } catch {
    return { ok: false, errorCode: "jwt_verify_error" };
  }

  if (!ok) return { ok: false, errorCode: "jwt_invalid_signature" };

  const email = typeof payload.email === "string" ? payload.email.trim().toLowerCase() : "";
  const sub = typeof payload.sub === "string" ? payload.sub.trim() : "";
  if (!email || !email.includes("@")) return { ok: false, errorCode: "jwt_missing_email" };
  if (!sub) return { ok: false, errorCode: "jwt_missing_sub" };

  const name = typeof payload.name === "string" && payload.name.trim() ? payload.name.trim() : undefined;
  return { ok: true, identity: { email, name, sub } };
}
