"use client";

import { usePathname } from "next/navigation";
import type { StoreSettings } from "@/lib/store-settings";
import { WhatsAppIcon } from "@/components/social-icons";

/**
 * Single clean mobile-only floating support button.
 * Hidden on desktop (compact support links live in header/footer) and completely hidden on /login and /admin.
 */
export function QuickChatDock({ settings }: { settings: StoreSettings }) {
  const pathname = usePathname();
  if (!settings.floating_chat_enabled) return null;
  if (pathname?.startsWith("/login") || pathname?.startsWith("/admin")) return null;
  if (!settings.whatsapp_enabled || !settings.whatsapp_url) return null;

  return (
    <div className="quick-chat-dock md:hidden" aria-label="دعم سريع عبر واتساب">
      <a
        className="quick-chat-whatsapp"
        href={settings.whatsapp_url}
        target="_blank"
        rel="noreferrer"
        aria-label="تواصل معنا عبر واتساب"
        title="تواصل معنا عبر واتساب"
      >
        <WhatsAppIcon />
      </a>
    </div>
  );
}
