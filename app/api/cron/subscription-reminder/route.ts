import { NextResponse, type NextRequest } from "next/server";
import { query } from "@/lib/neon/db";

// Replaces the Supabase Edge Function subscription-reminder, same logic:
// expire overdue subscriptions, collect those expiring within 7 days,
// POST them to SUBSCRIPTION_REMINDER_WEBHOOK_URL if set.
// Scheduled daily via vercel.json crons (Vercel sends CRON_SECRET Bearer).
export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (secret && request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  try {
    const expired = await query<{ id: string }>(
      `update subscriptions set status = 'expired'
        where status = 'active' and end_date < now() returning id`,
    );
    const expiringSoon = await query(
      `select s.id, s.user_id, s.end_date,
              (select json_build_object('name', p.name) from products p where p.id = s.product_id) as products
         from subscriptions s
        where s.status = 'active' and s.end_date >= now()
          and s.end_date <= now() + interval '7 days'
        order by s.end_date`,
    );
    const webhookUrl = process.env.SUBSCRIPTION_REMINDER_WEBHOOK_URL;
    if (webhookUrl && expiringSoon.length) {
      const res = await fetch(webhookUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ event: "subscriptions.expiring", subscriptions: expiringSoon }),
        signal: AbortSignal.timeout(8000),
      });
      if (!res.ok) return NextResponse.json({ error: "Reminder webhook failed" }, { status: 502 });
    }
    return NextResponse.json({
      checked_at: new Date().toISOString(),
      expired_updated: expired.length,
      expiring_within_7_days: expiringSoon.length,
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "reminder_failed" },
      { status: 500 },
    );
  }
}
