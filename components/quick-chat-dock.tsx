"use client";
import type { StoreSettings } from "@/lib/store-settings";
import { TelegramIcon, WhatsAppIcon } from "@/components/social-icons";

export function QuickChatDock({ settings }: { settings: StoreSettings }) {
  if (!settings.floating_chat_enabled) return null;
  return <div className="quick-chat-dock" aria-label="تواصل سريع">
    {settings.whatsapp_enabled && settings.whatsapp_url && <a className="quick-chat-whatsapp" href={settings.whatsapp_url} target="_blank" rel="noreferrer" aria-label="تواصل عبر واتساب" title="تواصل عبر واتساب"><WhatsAppIcon /></a>}
    {settings.telegram_enabled && settings.telegram_url && <a className="quick-chat-telegram" href={settings.telegram_url} target="_blank" rel="noreferrer" aria-label="تواصل عبر تليجرام" title="تواصل عبر تليجرام"><TelegramIcon /></a>}
  </div>;
}
