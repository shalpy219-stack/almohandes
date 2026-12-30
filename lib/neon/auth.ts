import { createHmac, randomBytes, scryptSync, timingSafeEqual } from "crypto";
import { getPool, query } from "./db";

// Email/password auth on Neon (app_users + profiles), replacing Supabase Auth.
// Session = HMAC-signed cookie token {uid, role, exp}. No external service.

export const SESSION_COOKIE = "almohandes_session";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 30;

export type UserRole = "user" | "admin";

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function normalizeRole(role: unknown): UserRole | null {
  const value = String(role ?? "").trim().toLowerCase();
  if (value === "admin" || value === "user") return value;
  return null;
}

export function isAdminRole(role: unknown): boolean {
  return String(role ?? "").trim().toLowerCase() === "admin";
}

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
  const role = normalizeRole(user.role) ?? "user";
  const payload = Buffer.from(
    JSON.stringify({ uid: user.id, role, exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS }),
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
    `select u.id, u.email, u.phone, lower(trim(coalesce(p.role, u.role, 'user'))) as role
       from app_users u left join profiles p on p.id = u.id where u.id = $1`,
    [uid],
  );
  return rows[0] ?? null;
}

export async function findUserByEmail(email: string) {
  const normalized = normalizeEmail(email);
  if (!normalized) return null;
  const rows = await query<{ id: string; email: string; phone: string | null; password_hash: string | null; role: string }>(
    `select u.id, u.email, u.phone, u.password_hash, lower(trim(coalesce(p.role, u.role, 'user'))) as role
       from app_users u left join profiles p on p.id = u.id where lower(trim(u.email)) = $1`,
    [normalized],
  );
  return rows[0] ?? null;
}

export async function createUser(input: {
  email: string;
  password?: string;
  fullName?: string;
  phone?: string;
}): Promise<SessionUser> {
  const normalizedEmail = normalizeEmail(input.email);
  const fullName = input.fullName?.trim() || null;
  const phone = input.phone?.trim() || null;
  const rows = await query<SessionUser>(
    `insert into app_users (email, password_hash, full_name, phone)
     values ($1, $2, $3, $4)
     returning id, email, phone, lower(trim(role)) as role`,
    [
      normalizedEmail,
      input.password ? hashPassword(input.password) : null,
      fullName,
      phone,
    ],
  );
  const user = rows[0];
  // profiles row is created by the handle_new_app_user trigger; enrich it.
  await query(
    `update profiles set full_name = coalesce($2, full_name), email = $3,
            contact_email = $3, phone = coalesce($4, phone) where id = $1`,
    [user.id, fullName, normalizedEmail, phone],
  );
  return (await loadUser(user.id)) ?? user;
}

export async function updateUserPermissionsAtomic(input: {
  targetUserId: string;
  actorUserId: string;
  role?: UserRole;
  isVip?: boolean;
}): Promise<
  | {
      ok: true;
      profile: {
        id: string;
        email: string | null;
        full_name: string | null;
        is_vip: boolean;
        role: UserRole;
      };
    }
  | { ok: false; status: number; error: string }
> {
  const client = await getPool().connect();
  try {
    await client.query("begin");
    // Serialize role mutations to prevent concurrent last-admin demotion or deadlocks.
    await client.query("select pg_advisory_xact_lock(hashtext('almohandes_role_update'))");

    const targetRes = await client.query<{ id: string; email: string | null; role: string }>(
      `select u.id, u.email, lower(trim(coalesce(p.role, u.role, 'user'))) as role
         from app_users u
         left join profiles p on p.id = u.id
        where u.id = $1
        for update of u`,
      [input.targetUserId],
    );
    const target = targetRes.rows[0];
    if (!target) {
      await client.query("rollback");
      return { ok: false, status: 404, error: "المستخدم غير موجود." };
    }

    if (input.role === "user") {
      if (input.actorUserId === input.targetUserId) {
        await client.query("rollback");
        return { ok: false, status: 409, error: "لا يمكنك إزالة صلاحية الأدمن من حسابك الحالي." };
      }
      if (target.role === "admin") {
        const otherAdminsRes = await client.query<{ cnt: number }>(
          `select count(*)::int as cnt
             from app_users u
             left join profiles p on p.id = u.id
            where u.id <> $1
              and lower(trim(coalesce(p.role, u.role, 'user'))) = 'admin'`,
          [input.targetUserId],
        );
        if ((otherAdminsRes.rows[0]?.cnt ?? 0) < 1) {
          await client.query("rollback");
          return { ok: false, status: 409, error: "لا يمكن إزالة صلاحية آخر أدمن في النظام." };
        }
      }
    }

    const normalizedEmail = target.email ? normalizeEmail(target.email) : null;
    await client.query(
      `insert into profiles (id, email, contact_email, role)
       values ($1, $2, $2, $3)
       on conflict (id) do nothing`,
      [input.targetUserId, normalizedEmail, input.role ?? target.role],
    );

    if (input.role) {
      await client.query(`update app_users set role = $2 where id = $1`, [input.targetUserId, input.role]);
      await client.query(`update profiles set role = $2 where id = $1`, [input.targetUserId, input.role]);
    }

    if (typeof input.isVip === "boolean") {
      await client.query(`update profiles set is_vip = $2 where id = $1`, [input.targetUserId, input.isVip]);
    }

    const updatedRes = await client.query<{
      id: string;
      email: string | null;
      full_name: string | null;
      is_vip: boolean;
      role: UserRole;
    }>(
      `select p.id, p.email, p.full_name, p.is_vip, lower(trim(p.role)) as role
         from profiles p
        where p.id = $1`,
      [input.targetUserId],
    );
    await client.query("commit");
    return { ok: true, profile: updatedRes.rows[0] };
  } catch (err) {
    await client.query("rollback").catch(() => {});
    throw err;
  } finally {
    client.release();
  }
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
