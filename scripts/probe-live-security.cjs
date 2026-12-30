const fs = require("node:fs");
const crypto = require("node:crypto");
const { createClient } = require("@supabase/supabase-js");

for (const line of fs.readFileSync(".env.local", "utf8").split(/\r?\n/)) {
  const match = line.match(/^([^#=]+)=(.*)$/);
  if (!match) continue;
  process.env[match[1].trim()] = match[2].trim().replace(/^['"]|['"]$/g, "");
}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const publishable = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const secret = process.env.SUPABASE_SECRET_KEY;
if (!url || !publishable) throw new Error("Supabase public environment is incomplete.");

async function main() {
  const anon = createClient(url, publishable, { auth: { persistSession: false, autoRefreshToken: false } });
  const admin = secret ? createClient(url, secret, { auth: { persistSession: false, autoRefreshToken: false } }) : null;
  const bucketKey = crypto.createHash("sha256").update(`live-security-probe:${Date.now()}`).digest("hex");
  const rate = admin
    ? await admin.rpc("consume_rate_limit", { p_bucket_key: bucketKey, p_limit: 2, p_window_seconds: 60 })
    : await anon.rpc("consume_rate_limit", { p_bucket_key: bucketKey, p_limit: 2, p_window_seconds: 60 });
  const audit = admin ? await admin.from("admin_audit_logs").select("id", { head: true, count: "exact" }) : null;
  const anonymousAudit = await anon.from("admin_audit_logs").select("id").limit(1);
  const rateFunctionExists = !rate.error || !["PGRST202", "PGRST204"].includes(rate.error.code);
  const auditTableExists = !anonymousAudit.error || anonymousAudit.error.code !== "PGRST205";
  const ready = Boolean(secret && !rate.error && rate.data === true && audit && !audit.error && anonymousAudit.error);
  console.log(JSON.stringify({
    ready,
    checks: {
      server_secret_configured: Boolean(secret),
      rate_limit_rpc_installed: rateFunctionExists,
      audit_log_table_installed: auditTableExists,
      audit_log_blocked_for_anonymous: Boolean(anonymousAudit.error),
    },
  }, null, 2));
  if (!ready) process.exitCode = 2;
}

main().catch(() => {
  console.error(JSON.stringify({ ready: false, error: "Live security probe could not complete." }));
  process.exitCode = 1;
});
