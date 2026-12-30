import { NextResponse, type NextRequest } from "next/server";
import { cookies } from "next/headers";
import {
  SESSION_COOKIE,
  createSessionToken,
  createUser,
  findUserByEmail,
  sessionCookieOptions,
} from "@/lib/neon/auth";
import { query } from "@/lib/neon/db";

// Google OAuth callback: exchanges the code, creates/links the app_users
// row by email, and sets the session cookie. Requires GOOGLE_CLIENT_ID /
// GOOGLE_CLIENT_SECRET in env.
function safeNext(value: string | null) {
  return value?.startsWith("/") && !value.startsWith("//") ? value : "/dashboard";
}

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  const next = safeNext(request.nextUrl.searchParams.get("state"));
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;

  const fail = () => {
    const login = request.nextUrl.clone();
    login.pathname = "/login";
    login.search = "";
    login.searchParams.set("error", "google_auth_failed");
    return NextResponse.redirect(login);
  };

  if (!code || !clientId || !clientSecret) return fail();

  try {
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: `${request.nextUrl.origin}/auth/callback`,
        grant_type: "authorization_code",
      }),
    });
    if (!tokenRes.ok) return fail();
    const tokens = (await tokenRes.json()) as { access_token?: string };
    if (!tokens.access_token) return fail();

    const profileRes = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
      headers: { Authorization: `Bearer ${tokens.access_token}` },
    });
    if (!profileRes.ok) return fail();
    const profile = (await profileRes.json()) as { email?: string; name?: string; email_verified?: boolean };
    if (!profile.email || profile.email_verified === false) return fail();

    const existing = await findUserByEmail(profile.email);
    const user = existing
      ? { id: existing.id, email: existing.email, phone: existing.phone, role: existing.role }
      : await createUser({ email: profile.email, fullName: profile.name });
    if (existing && profile.name) {
      await query(`update profiles set full_name = coalesce(full_name, $2) where id = $1`, [user.id, profile.name]);
    }

    const cookieStore = await cookies();
    cookieStore.set(SESSION_COOKIE, createSessionToken(user), sessionCookieOptions());
    const destination = request.nextUrl.clone();
    destination.pathname = next;
    destination.search = "";
    return NextResponse.redirect(destination);
  } catch {
    return fail();
  }
}
