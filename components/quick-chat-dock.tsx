"use client";

import { usePathname } from "next/navigation";
import type { StoreSettings } from "@/lib/store-settings";
import { WhatsAppIcon } from "@/components/social-icons";

/**
 * Single clean mobile-only floating support button.
 * Hidden on desktop (support links live in header/footer) and hidden on auth, admin,
 * bundle builder, and dense CTA storefront routes where WhatsApp is already reachable
 * inside the mobile drawer, footer, and checkout actions.
 */
const hiddenPrefixes = [
  "/login",
  "/admin",
  "/custom-bundle",
  "/bundle-builder",
  "/bundles",
  "/subscriptions",
  "/products/",
  "/cart",
  "/dashboard",
];

export function QuickChatDock({ settings }: { settings: StoreSettings }) {
  const pathname = usePathname() || "/";
  if (!settings.floating_chat_enabled) return null;
  if (pathname === "/" || hiddenPrefixes.some((prefix) => pathname.startsWith(prefix))) {
    return null;
  }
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
