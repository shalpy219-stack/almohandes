// Supabase-compatible data layer over Neon Postgres.
// Implements exactly the API surface the app uses (audited 2026-12-29):
// from().select/insert/update/delete/upsert, eq/neq, order, limit,
// single/maybeSingle, embedded relations products(...)/accounting_suppliers(...),
// rpc() for the 6 SQL functions, auth (email/password + session cookie),
// storage buckets backed by the app_files table in Neon.
// Authorization (replacing RLS) is enforced here per client context:
//  - admin client (service role): unrestricted, server-only code paths.
//  - session client: public reads; own-rows only on sensitive tables;
//    writes to catalogue/settings tables require role=admin.

import { query } from "./db";
import {
  SESSION_COOKIE,
  createSessionToken,
  createUser,
  findUserByEmail,
  isAdminRole,
  loadUser,
  parseSessionToken,
  sessionCookieOptions,
  signFilePath,
  verifyPassword,
  type SessionUser,
} from "./auth";

export type ClientContext = {
  user: SessionUser | null;
  admin: boolean; // service-role equivalent
  setCookie?: (name: string, value: string, options: any) => void;
  getCookie?: (name: string) => string | undefined;
};

const IDENT = /^[a-z_][a-z0-9_]*$/;
function ident(name: string): string {
  if (!IDENT.test(name)) throw new Error(`Invalid identifier: ${name}`);
  return `"${name}"`;
}

const PUBLIC_READ = new Set([
  "products", "categories", "site_settings", "store_settings", "site_benefits",
  "hero_offers", "trust_media", "product_reviews",
]);
const OWN_ROWS: Record<string, string> = {
  profiles: "id",
  subscriptions: "user_id",
  pending_orders: "user_id",
  wallet_deposits: "user_id",
  wallet_transactions: "user_id",
  support_tickets: "user_id",
  subscription_requests: "user_id",
};
const PUBLIC_INSERT = new Set(["search_events", "subscription_requests", "support_tickets"]);
const RELATION_FK: Record<string, string> = {
  products: "product_id",
  accounting_suppliers: "supplier_id",
  categories: "category_id",
  profiles: "user_id",
};

type Filter = { column: string; op: "=" | "<>"; value: unknown };

function parseSelectList(cols: string): { plain: string[]; relations: { table: string; cols: string[] }[] } {
  const plain: string[] = [];
  const relations: { table: string; cols: string[] }[] = [];
  let depth = 0;
  let current = "";
  const parts: string[] = [];
  for (const ch of cols) {
    if (ch === "(") depth++;
    if (ch === ")") depth--;
    if (ch === "," && depth === 0) { parts.push(current); current = ""; }
    else current += ch;
  }
  if (current.trim()) parts.push(current);
  for (const part of parts.map((p) => p.trim()).filter(Boolean)) {
    const m = part.match(/^([a-z_]+)\(([^)]*)\)$/);
    if (m) relations.push({ table: m[1], cols: m[2].split(",").map((c) => c.trim()).filter(Boolean) });
    else plain.push(part);
  }
  return { plain, relations };
}

type QueryData = any;
type QueryResult = { data: QueryData; error: any; count?: number };
class QueryBuilder implements PromiseLike<QueryResult> {
  private op: "select" | "insert" | "update" | "delete" | "upsert" = "select";
  private opSet = false;
  private payload: any = null;
  private upsertOptions: any = null;
  private cols = "*";
  private returning: string | null = null;
  private filters: Filter[] = [];
  private orders: { column: string; ascending: boolean }[] = [];
  private limitN: number | null = null;
  private singleMode: "single" | "maybeSingle" | null = null;
  private headCount = false;

  constructor(private table: string, private ctx: ClientContext) {}

  select(cols = "*", options?: { head?: boolean; count?: string }) {
    if (!this.opSet) {
      this.op = "select";
      this.opSet = true;
      this.cols = cols;
      if (options?.head) this.headCount = true;
    } else {
      this.returning = cols;
    }
    return this;
  }
  insert(payload: any) { this.op = "insert"; this.opSet = true; this.payload = payload; return this; }
  update(payload: any) { this.op = "update"; this.opSet = true; this.payload = payload; return this; }
  delete() { this.op = "delete"; this.opSet = true; return this; }
  upsert(payload: any, options?: any) {
    this.op = "upsert"; this.opSet = true; this.payload = payload; this.upsertOptions = options; return this;
  }
  eq(column: string, value: unknown) { this.filters.push({ column, op: "=", value }); return this; }
  neq(column: string, value: unknown) { this.filters.push({ column, op: "<>", value }); return this; }
  order(column: string, options?: { ascending?: boolean }) {
    this.orders.push({ column, ascending: options?.ascending !== false });
    return this;
  }
  limit(n: number) { this.limitN = n; return this; }
  single() { this.singleMode = "single"; return this; }
  maybeSingle() { this.singleMode = "maybeSingle"; return this; }

  then<TResult1 = QueryResult, TResult2 = never>(
    onfulfilled?: ((value: QueryResult) => TResult1 | PromiseLike<TResult1>) | null,
    onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | null,
  ): PromiseLike<TResult1 | TResult2> {
    return this.execute().then(onfulfilled, onrejected);
  }

  private isAdmin() { return this.ctx.admin || isAdminRole(this.ctx.user?.role); }

  private authorize(): string | null {
    if (this.isAdmin()) return null;
    if (this.op === "select") {
      if (PUBLIC_READ.has(this.table)) return null;
      if (OWN_ROWS[this.table]) return this.ctx.user ? null : "login_required";
      return "forbidden";
    }
    if (this.op === "insert" && PUBLIC_INSERT.has(this.table)) return null;
    if (OWN_ROWS[this.table] && this.ctx.user && (this.op === "update" || this.op === "delete")) return null;
    return "forbidden";
  }

  private ownRowFilter(params: unknown[]): string {
    if (this.isAdmin()) return "";
    const col = OWN_ROWS[this.table];
    if (!col || !this.ctx.user) return "";
    if (this.op === "select" && PUBLIC_READ.has(this.table)) return "";
    params.push(this.ctx.user.id);
    return ` and t.${ident(col)} = $${params.length}`;
  }

  private async execute(): Promise<any> {
    try {
      const denied = this.authorize();
      if (denied) return { data: null, error: { message: denied, code: "42501" } };
      switch (this.op) {
        case "select": return await this.execSelect();
        case "insert": return await this.execInsert(false);
        case "upsert": return await this.execInsert(true);
        case "update": return await this.execUpdate();
        case "delete": return await this.execDelete();
      }
    } catch (error: any) {
      return { data: null, error: { message: error?.message ?? String(error), code: error?.code } };
    }
  }

  private shape(rows: any[]): any {
    if (this.headCount) return { data: null, error: null, count: rows.length };
    if (this.singleMode === "single") {
      if (!rows.length) return { data: null, error: { message: "No rows found", code: "PGRST116" } };
      return { data: rows[0], error: null };
    }
    if (this.singleMode === "maybeSingle") return { data: rows[0] ?? null, error: null };
    if (this.returning || this.op === "select") return { data: rows, error: null };
    return { data: null, error: null };
  }

  private async execSelect(): Promise<any> {
    const { plain, relations } = parseSelectList(this.cols);
    const params: unknown[] = [];
    let selectSql: string;
    if (plain.includes("*") && !relations.length) selectSql = "t.*";
    else {
      const parts = plain.filter((c) => c !== "*").map((c) => `t.${ident(c)}`);
      if (plain.includes("*")) parts.unshift("t.*");
      for (const rel of relations) {
        const fk = RELATION_FK[rel.table];
        if (!fk) throw new Error(`Unknown relation ${rel.table}`);
        const obj = rel.cols.map((c) => `'${c}', r_${rel.table}.${ident(c)}`).join(", ");
        parts.push(
          `(select json_build_object(${obj}) from ${ident(rel.table)} r_${rel.table} where r_${rel.table}.id = t.${ident(fk)}) as ${ident(rel.table)}`,
        );
      }
      selectSql = parts.join(", ") || "t.*";
    }
    let sql = `select ${selectSql} from ${ident(this.table)} t where true`;
    for (const f of this.filters) {
      params.push(f.value);
      sql += ` and t.${ident(f.column)} ${f.op} $${params.length}`;
    }
    sql += this.ownRowFilter(params);
    if (this.orders.length) {
      sql += " order by " + this.orders.map((o) => `t.${ident(o.column)} ${o.ascending ? "asc" : "desc"}`).join(", ");
    }
    if (this.limitN != null) sql += ` limit ${Math.max(0, Math.floor(this.limitN))}`;
    const rows = await query(sql, params);
    return this.shape(rows);
  }

  private async execInsert(isUpsert: boolean): Promise<any> {
    const items = Array.isArray(this.payload) ? this.payload : [this.payload];
    const allRows: any[] = [];
    for (const item of items) {
      const row = { ...item };
      if (!this.isAdmin() && this.ctx.user && "user_id" in row) row.user_id = this.ctx.user.id;
      const cols = Object.keys(row);
      const params = cols.map((c) => (row[c] !== null && typeof row[c] === "object" ? JSON.stringify(row[c]) : row[c]));
      let sql = `insert into ${ident(this.table)} (${cols.map(ident).join(", ")}) values (${cols.map((_, i) => `$${i + 1}`).join(", ")})`;
      if (isUpsert) {
        const conflict = this.upsertOptions?.onConflict ?? "id";
        const updates = cols.filter((c) => c !== conflict).map((c) => `${ident(c)} = excluded.${ident(c)}`);
        sql += ` on conflict (${ident(conflict)}) do ${updates.length ? `update set ${updates.join(", ")}` : "nothing"}`;
      }
      sql += ` returning ${this.returning && this.returning !== "*" ? this.returning.split(",").map((c) => ident(c.trim())).join(", ") : "*"}`;
      const rows = await query(sql, params);
      allRows.push(...rows);
    }
    return this.shape(allRows);
  }

  private async execUpdate(): Promise<any> {
    const row = { ...this.payload };
    const cols = Object.keys(row);
    const params: unknown[] = cols.map((c) => (row[c] !== null && typeof row[c] === "object" ? JSON.stringify(row[c]) : row[c]));
    let sql = `update ${ident(this.table)} t set ${cols.map((c, i) => `${ident(c)} = $${i + 1}`).join(", ")} where true`;
    for (const f of this.filters) {
      params.push(f.value);
      sql += ` and t.${ident(f.column)} ${f.op} $${params.length}`;
    }
    sql += this.ownRowFilter(params);
    sql += ` returning ${this.returning && this.returning !== "*" ? this.returning.split(",").map((c) => ident(c.trim())).join(", ") : "*"}`;
    const rows = await query(sql, params);
    return this.shape(rows);
  }

  private async execDelete(): Promise<any> {
    const params: unknown[] = [];
    let sql = `delete from ${ident(this.table)} t where true`;
    for (const f of this.filters) {
      params.push(f.value);
      sql += ` and t.${ident(f.column)} ${f.op} $${params.length}`;
    }
    sql += this.ownRowFilter(params);
    await query(sql, params);
    return { data: null, error: null };
  }
}

const RPC_INJECT_USER: Record<string, string> = {
  purchase_with_wallet: "p_user_id",
  admin_create_subscription: "p_admin_user_id",
  confirm_pending_order: "p_admin_user_id",
  confirm_wallet_deposit: "p_admin_user_id",
};

export function createShimClient(ctx: ClientContext) {
  return {
    from(table: string) {
      return new QueryBuilder(table, ctx);
    },
    async rpc(name: string, args: Record<string, unknown> = {}): Promise<any> {
      try {
        const finalArgs = { ...args };
        const inject = RPC_INJECT_USER[name];
        if (inject) {
          if (!ctx.user) return { data: null, error: { message: "login_required", code: "42501" } };
          finalArgs[inject] = ctx.user.id;
        }
        const keys = Object.keys(finalArgs);
        const params = keys.map((k) => finalArgs[k]);
        const call = keys.length
          ? `${ident(name)}(${keys.map((k, i) => `${k} := $${i + 1}`).join(", ")})`
          : `${ident(name)}()`;
        const rows = await query<Record<string, unknown>>(`select * from ${call}`, params);
        if (name === "get_public_trust_metrics") return { data: rows, error: null };
        const first = rows[0] ? Object.values(rows[0])[0] : null;
        return { data: first, error: null };
      } catch (error: any) {
        return { data: null, error: { message: error?.message ?? String(error), code: error?.code } };
      }
    },
    auth: {
      async getUser(): Promise<any> {
        if (ctx.user) return { data: { user: ctx.user }, error: null };
        const token = ctx.getCookie?.(SESSION_COOKIE);
        const parsed = parseSessionToken(token);
        if (!parsed) return { data: { user: null }, error: null };
        const user = await loadUser(parsed.uid);
        ctx.user = user;
        return { data: { user }, error: null };
      },
      async signInWithPassword({ email, password }: { email: string; password: string }): Promise<any> {
        const found = await findUserByEmail(email);
        if (!found || !verifyPassword(password, found.password_hash)) {
          return { data: { user: null, session: null }, error: { code: "auth_error", message: "Invalid login credentials" } };
        }
        const user: SessionUser = { id: found.id, email: found.email, phone: found.phone, role: found.role };
        ctx.user = user;
        ctx.setCookie?.(SESSION_COOKIE, createSessionToken(user), sessionCookieOptions());
        return { data: { user, session: { user } }, error: null };
      },
      async signUp({ email, password, options }: any): Promise<any> {
        const existing = await findUserByEmail(email);
        if (existing) return { data: { user: null, session: null }, error: { code: "auth_error", message: "User already registered" } };
        const user = await createUser({
          email,
          password,
          fullName: options?.data?.full_name,
          phone: options?.data?.phone,
        });
        ctx.user = user;
        ctx.setCookie?.(SESSION_COOKIE, createSessionToken(user), sessionCookieOptions());
        return { data: { user, session: { user } }, error: null };
      },
      async signInWithOtp(_args?: any): Promise<any> {
        return { data: null, error: { code: "auth_error", message: "otp_not_available: تسجيل الدخول بالهاتف غير متاح حاليًا، استخدم البريد وكلمة المرور أو Google." } };
      },
      async verifyOtp(_args?: any): Promise<any> {
        return { data: { user: null, session: null }, error: { code: "auth_error", message: "otp_not_available" } };
      },
      async exchangeCodeForSession(_code?: string): Promise<any> {
        return { data: { user: null, session: null }, error: { code: "auth_error", message: "handled_by_google_callback" } };
      },
      async signOut(): Promise<any> {
        ctx.user = null;
        ctx.setCookie?.(SESSION_COOKIE, "", { ...sessionCookieOptions(), maxAge: 0 });
        return { error: null };
      },
    },
    storage: {
      from(bucket: string) {
        return {
          async upload(path: string, body: any, options?: { contentType?: string; upsert?: boolean; cacheControl?: string }) {
            try {
              const buffer = Buffer.isBuffer(body)
                ? body
                : body instanceof Uint8Array
                  ? Buffer.from(body)
                  : Buffer.from(await new Response(body).arrayBuffer());
              await query(
                `insert into app_files (bucket, path, content_type, data) values ($1,$2,$3,$4)
                 on conflict (bucket, path) do update set content_type = excluded.content_type, data = excluded.data`,
                [bucket, path, options?.contentType ?? "application/octet-stream", buffer],
              );
              return { data: { path }, error: null };
            } catch (error: any) {
              return { data: null, error: { code: "auth_error", message: error?.message ?? String(error) } };
            }
          },
          getPublicUrl(path: string) {
            const clean = path.replace(/^\/+/, "");
            return { data: { publicUrl: `/api/files/${bucket}/${clean.split("/").map(encodeURIComponent).join("/")}` } };
          },
          async remove(paths: string[]) {
            try {
              await query(`delete from app_files where bucket = $1 and path = any($2)`, [bucket, paths]);
              return { data: paths.map((path) => ({ name: path })), error: null };
            } catch (error: any) {
              return { data: null, error: { code: "auth_error", message: error?.message ?? String(error) } };
            }
          },
          async createSignedUrls(paths: string[], expiresIn: number) {
            return {
              data: paths.map((path) => ({ path, signedUrl: signFilePath(bucket, path, expiresIn), error: null })),
              error: null,
            };
          },
        };
      },
    },
  };
}

export type ShimClient = ReturnType<typeof createShimClient>;
