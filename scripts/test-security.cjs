const fs = require("node:fs");
const assert = require("node:assert/strict");

const migration = fs.readFileSync("supabase/migrations/0013_security_reliability.sql", "utf8");
const cron = fs.readFileSync("supabase/functions/subscription-reminder/index.ts", "utf8");
const middleware = fs.readFileSync("lib/supabase/middleware.ts", "utf8");
const adminData = fs.readFileSync("lib/admin-data.ts", "utf8");
const adminActions = fs.readFileSync("app/admin/actions.ts", "utf8");
const nextConfig = fs.readFileSync("next.config.mjs", "utf8");
const security = fs.readFileSync("lib/security.ts", "utf8");
const authEmail = fs.readFileSync("app/api/auth/email/route.ts", "utf8");

assert.match(migration, /REVOKE UPDATE ON public\.profiles FROM authenticated/i);
assert.match(migration, /GRANT UPDATE \(full_name, phone, contact_email, last_seen_at\)/i);
assert.match(migration, /CREATE OR REPLACE FUNCTION public\.confirm_pending_order/i);
assert.match(migration, /CREATE OR REPLACE FUNCTION public\.admin_create_subscription/i);
assert.match(migration, /FOR UPDATE/i);
assert.match(migration, /idempotency_key/i);
assert.match(migration, /consume_rate_limit/i);
assert.match(migration, /REVOKE SELECT ON public\.subscriptions FROM authenticated/i);
assert.match(cron, /!cronSecret \|\| authorization/);
assert.match(middleware, /supabase\.auth\.getUser\(\)/);
assert.match(adminData, /return createAdminClient\(\)/);
assert.match(adminActions, /getAuthorizedAdminSessionClient/);
assert.match(nextConfig, /Content-Security-Policy/);
assert.match(security, /hasTrustedOrigin/);
assert.match(authEmail, /readJsonObject/);
assert.match(adminActions, /hasValidImageSignature/);
console.log("Security checks passed: roles, RLS, atomic confirmation, idempotency, rate limiting, cron secret and headers.");
