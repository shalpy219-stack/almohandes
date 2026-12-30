import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

function safeMessage(error: unknown) {
  const message = error instanceof Error ? error.message : String(error ?? "Unknown error");
  return message
    .replace(/\b(?:sb_secret_|bk_|GOCSPX-)[A-Za-z0-9_-]+\b/g, "[redacted-secret]")
    .replace(/\bBearer\s+[^\s,;]+/gi, "Bearer [redacted]")
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, "[redacted-email]")
    .replace(/(?:\+?20|0)1[0125][0-9]{8}\b/g, "[redacted-phone]")
    .slice(0, 1000);
}

export async function reportServerError(context: string, error: unknown, metadata: Record<string, unknown> = {}) {
  const event = { level: "error", context, message: safeMessage(error), metadata };
  console.error(JSON.stringify(event));
  try {
    await createAdminClient().from("system_error_events").insert({
      context: context.slice(0, 120),
      error_code: typeof metadata.code === "string" ? metadata.code.slice(0, 100) : null,
      message: event.message,
      metadata,
    });
  } catch {
    // Console output remains available in Worker logs if database reporting fails.
  }
}

export async function recordAdminAudit(action: string, entityType: string, entityId?: string | null, details: Record<string, unknown> = {}) {
  try {
    const viewer = await createClient();
    const { data: { user } } = await viewer.auth.getUser();
    if (!user) return;
    await createAdminClient().from("admin_audit_logs").insert({
      admin_user_id: user.id,
      action: action.slice(0, 100),
      entity_type: entityType.slice(0, 80),
      entity_id: entityId?.slice(0, 200) ?? null,
      details,
    });
  } catch (error) {
    console.error(JSON.stringify({ level: "error", event: "admin_audit_failed", action, message: safeMessage(error) }));
  }
}

