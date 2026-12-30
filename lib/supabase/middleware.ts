import { NextResponse, type NextRequest } from "next/server";
const SESSION_COOKIE = "almohandes_session";

// Edge-safe authentication check: verify HMAC signature with WebCrypto.
// Do NOT authorize /admin using the cached role claim in the cookie, because
// a promoted user's existing cookie may still carry role="user" (and a demoted
// user's cookie may still carry role="admin"). Authoritative live DB role
// enforcement runs in Node.js (app/admin/layout.tsx and /api/admin/**).
function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

async function verifyToken(token: string | undefined): Promise<{ uid: string; role: string } | null> {
  if (!token) return null;
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return null;
  const secret =
    process.env.SESSION_SECRET ??
    process.env.NEON_AUTH_COOKIE_SECRET ??
    `almohandes:${process.env.DATABASE_URL ?? "dev-secret"}`;
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const mac = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(payload));
  const expected = Buffer.from(mac).toString("base64url");
  if (!constantTimeEqual(expected, sig)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (!data.uid || data.exp < Math.floor(Date.now() / 1000)) return null;
    return { uid: data.uid, role: data.role ?? "user" };
  } catch {
    return null;
  }
}

export async function updateSession(request: NextRequest) {
  const session = await verifyToken(request.cookies.get(SESSION_COOKIE)?.value);
  const { pathname } = request.nextUrl;

  if (!session) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/login";
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next({ request });
}
