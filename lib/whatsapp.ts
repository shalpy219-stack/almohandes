import { BirdClient } from "@messagebird/sdk";
import { reportServerError } from "@/lib/observability";

type OrderNotice = {
  service: string;
  customerPhone: string;
  amount: number;
  method: string;
  reference?: string;
};

function normalizeEgyptianPhone(phone: string) {
  const digits = phone.replace(/\D/g, "");
  if (digits.startsWith("20")) return `+${digits}`;
  if (digits.startsWith("0")) return `+20${digits.slice(1)}`;
  return phone.startsWith("+") ? phone : `+${digits}`;
}

export async function notifyAdminWhatsApp(order: OrderNotice) {
  const apiKey = process.env.BIRD_API_KEY;
  const templateSlug = process.env.BIRD_WHATSAPP_TEMPLATE_SLUG ?? "bird_delivery_update";
  const to = normalizeEgyptianPhone(process.env.ADMIN_WHATSAPP_TO ?? "01029503746");
  const from = process.env.BIRD_WHATSAPP_FROM?.trim();

  if (!apiKey || apiKey === "bk_xxxxxxxxx") {
    return { sent: false, reason: "not_configured" };
  }

  const bird = new BirdClient({ apiKey });
  const reference = order.reference ?? [order.service, order.customerPhone || "بدون رقم", `${order.amount} جنيه`, order.method].join(" | ");
  const date = new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "short", year: "numeric", timeZone: "Africa/Cairo" }).format(new Date());

  try {
    const message = await bird.whatsapp.send({
      ...(from ? { from: normalizeEgyptianPhone(from) } : {}),
      to,
      template: {
        slug: templateSlug,
        components: [
          {
            type: "body",
            parameters: [
              { type: "text", name: "ref", text: reference },
              { type: "text", name: "date", text: date },
            ],
          },
        ],
      },
    });

    return { sent: true, reason: null, id: message.id, status: message.status };
  } catch (error) {
    await reportServerError("bird_whatsapp_notification", error, { service: order.service, method: order.method });
    return { sent: false, reason: "bird_api_error" };
  }
}
