import { createHmac, randomBytes, scryptSync, timingSafeEqual } from "crypto";
import { query } from "./db";

// Email/password auth on Neon (app_users + profiles), replacing Supabase Auth.
// Session = HMAC-signed cookie token {uid, role, exp}. No external service.

export const SESSION_COOKIE = "almohandes_session";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 30;

function secret(): string {
  return (
    process.env.SESSION_SECRET ??
    process.env.NEON_AUTH_COOKIE_SECRET ??
    `almohandes:${process.env.DATABASE_URL ?? "dev-secret"}`
  );
}

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 64).toString("hex");
  return `scrypt:${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string | null): boolean {
  if (!stored?.startsWith("scrypt:")) return false;
  const [, salt, hash] = stored.split(":");
  const candidate = scryptSync(password, salt, 64);
  const expected = Buffer.from(hash, "hex");
  return candidate.length === expected.length && timingSafeEqual(candidate, expected);
}

export type SessionUser = { id: string; email: string | null; phone: string | null; role: string };

export function createSessionToken(user: SessionUser): string {
  const payload = Buffer.from(
    JSON.stringify({ uid: user.id, role: user.role, exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS }),
  ).toString("base64url");
  const sig = createHmac("sha256", secret()).update(payload).digest("base64url");
  return `${payload}.${sig}`;
}

export function parseSessionToken(token: string | undefined | null): { uid: string; role: string } | null {
  if (!token) return null;
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return null;
  const expected = createHmac("sha256", secret()).update(payload).digest("base64url");
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (!data.uid || data.exp < Math.floor(Date.now() / 1000)) return null;
    return { uid: data.uid, role: data.role ?? "user" };
  } catch {
    return null;
  }
}

export async function loadUser(uid: string): Promise<SessionUser | null> {
  const rows = await query<SessionUser>(
    `select u.id, u.email, u.phone, coalesce(p.role, u.role, 'user') as role
       from app_users u left join profiles p on p.id = u.id where u.id = $1`,
    [uid],
  );
  return rows[0] ?? null;
}

export async function findUserByEmail(email: string) {
  const rows = await query<{ id: string; email: string; phone: string | null; password_hash: string | null; role: string }>(
    `select u.id, u.email, u.phone, u.password_hash, coalesce(p.role, u.role, 'user') as role
       from app_users u left join profiles p on p.id = u.id where lower(u.email) = lower($1)`,
    [email],
  );
  return rows[0] ?? null;
}

export async function createUser(input: {
  email: string;
  password?: string;
  fullName?: string;
  phone?: string;
}): Promise<SessionUser> {
  const rows = await query<SessionUser>(
    `insert into app_users (email, password_hash, full_name, phone)
     values ($1, $2, $3, $4)
     returning id, email, phone, role`,
    [
      input.email.toLowerCase(),
      input.password ? hashPassword(input.password) : null,
      input.fullName ?? null,
      input.phone ?? null,
    ],
  );
  const user = rows[0];
  // profiles row is created by the handle_new_app_user trigger; enrich it.
  await query(
    `update profiles set full_name = coalesce($2, full_name), email = $3,
            contact_email = $3, phone = coalesce($4, phone) where id = $1`,
    [user.id, input.fullName ?? null, input.email.toLowerCase(), input.phone ?? null],
  );
  return user;
}

export function sessionCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  };
}

// Signed file URLs for private buckets (payment-proofs).
export function signFilePath(bucket: string, path: string, expiresInSeconds: number): string {
  const exp = Math.floor(Date.now() / 1000) + expiresInSeconds;
  const sig = createHmac("sha256", secret()).update(`${bucket}/${path}:${exp}`).digest("base64url");
  return `/api/files/${bucket}/${path.split("/").map(encodeURIComponent).join("/")}?exp=${exp}&sig=${sig}`;
}

export function verifyFileSignature(bucket: string, path: string, exp: string | null, sig: string | null): boolean {
  if (!exp || !sig || Number(exp) < Math.floor(Date.now() / 1000)) return false;
  const expected = createHmac("sha256", secret()).update(`${bucket}/${path}:${exp}`).digest("base64url");
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}
