import { NextResponse, type NextRequest } from "next/server";
const SESSION_COOKIE = "almohandes_session";

// Edge-safe session check: verify HMAC signature with WebCrypto and read
// the role claim. The signing secret mirrors lib/neon/auth.ts.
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
  if (expected !== sig) return null;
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

  if (pathname.startsWith("/admin") && session.role !== "admin") {
    const homeUrl = request.nextUrl.clone();
    homeUrl.pathname = "/";
    homeUrl.search = "";
    return NextResponse.redirect(homeUrl);
  }

  return NextResponse.next({ request });
}
