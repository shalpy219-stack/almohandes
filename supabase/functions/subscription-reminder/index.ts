import { createClient } from "npm:@supabase/supabase-js@2";

Deno.serve(async (request) => {
  const cronSecret = Deno.env.get("CRON_SECRET");
  const authorization = request.headers.get("authorization");

  if (request.method !== "POST") {
    return Response.json({ error: "Method not allowed" }, { status: 405, headers: { Allow: "POST" } });
  }

  if (!cronSecret || authorization !== `Bearer ${cronSecret}`) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const supabaseSecret =
    Deno.env.get("SUPABASE_SECRET_KEY") ??
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

  if (!supabaseUrl || !supabaseSecret) {
    return Response.json(
      { error: "Supabase server environment is not configured." },
      { status: 500 },
    );
  }

  const supabase = createClient(supabaseUrl, supabaseSecret, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const now = new Date();
  const sevenDaysFromNow = new Date(now.getTime() + 7 * 86_400_000);

  const { data: expired, error: expireError } = await supabase
    .from("subscriptions")
    .update({ status: "expired" })
    .eq("status", "active")
    .lt("end_date", now.toISOString())
    .select("id");

  if (expireError) {
    return Response.json({ error: expireError.message }, { status: 500 });
  }

  const { data: expiringSoon, error: reminderError } = await supabase
    .from("subscriptions")
    .select("id, user_id, end_date, products(name)")
    .eq("status", "active")
    .gte("end_date", now.toISOString())
    .lte("end_date", sevenDaysFromNow.toISOString())
    .order("end_date");

  if (reminderError) {
    return Response.json({ error: reminderError.message }, { status: 500 });
  }

  const webhookUrl = Deno.env.get("SUBSCRIPTION_REMINDER_WEBHOOK_URL");
  if (webhookUrl && expiringSoon?.length) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8_000);
    const webhookResponse = await fetch(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: controller.signal,
      body: JSON.stringify({
        event: "subscriptions.expiring",
        subscriptions: expiringSoon,
      }),
    }).finally(() => clearTimeout(timeout));
    if (!webhookResponse.ok) {
      console.error(JSON.stringify({ event: "subscription_webhook_failed", status: webhookResponse.status }));
      return Response.json({ error: "Reminder webhook failed" }, { status: 502 });
    }
  }

  return Response.json({
    checked_at: now.toISOString(),
    expired_updated: expired?.length ?? 0,
    expiring_within_7_days: expiringSoon?.length ?? 0,
  });
});
