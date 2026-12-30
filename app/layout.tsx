import type { Metadata, Viewport } from "next";
import Script from "next/script";
import { Alexandria, IBM_Plex_Sans_Arabic, IBM_Plex_Sans } from "next/font/google";
import { GlobalInteractionMotion } from "@/components/global-interaction-motion";
import { CommerceProvider } from "@/components/commerce-context";
import { CurrencyProvider } from "@/components/currency-context";
import { getStoreSettings } from "@/lib/store-settings";
import { QuickChatDock } from "@/components/quick-chat-dock";
import "./globals.css";

const alexandria = Alexandria({ weight: ["600", "700", "800"], subsets: ["arabic", "latin"], variable: "--font-alexandria", display: "swap" });
const ibmArabic = IBM_Plex_Sans_Arabic({ weight: ["400", "500", "600", "700"], subsets: ["arabic"], variable: "--font-ibm-arabic", display: "swap" });
const ibmLatin = IBM_Plex_Sans({ weight: ["400", "500", "600", "700"], subsets: ["latin"], variable: "--font-ibm-latin", display: "swap" });

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL?.startsWith("http")
      ? process.env.NEXT_PUBLIC_SITE_URL
      : "https://al-mohandes-subscriptions.boylesayer8107.chatgpt.site",
  ),
  title: "المهندس | اشتراكات رقمية بثقة",
  description:
    "منصة عربية لشراء وإدارة اشتراكات أدوات الذكاء الاصطناعي والتصميم والإنتاجية.",
  openGraph: {
    title: "المهندس | اشتراكات رقمية بثقة",
    description: "أدوات الذكاء الاصطناعي والتصميم والإنتاجية في مكان واحد.",
    images: ["/og.png"],
    locale: "ar_EG",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "المهندس | اشتراكات رقمية بثقة",
    description: "أدوات الذكاء الاصطناعي والتصميم والإنتاجية في مكان واحد.",
    images: ["/og.png"],
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const storeSettings = await getStoreSettings();
  return (
    <html lang="ar" dir="rtl" className={`${storeSettings.default_theme} ${alexandria.variable} ${ibmArabic.variable} ${ibmLatin.variable}`} data-theme={storeSettings.default_theme}>
      <head>
        <Script id="store-preferences" strategy="beforeInteractive" dangerouslySetInnerHTML={{ __html: `window.__AL_MOHANDES_DEFAULT_THEME__=${JSON.stringify(storeSettings.default_theme)};` }} />
        <Script src="/preferences-init.js" strategy="beforeInteractive" />
        {/* OpenNext on Sites does not currently emit the generated CSS link. */}
        {!process.env.VERCEL && <link rel="stylesheet" href="/site.css" />}
        <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
      </head>
      <body><CurrencyProvider settings={storeSettings}><CommerceProvider><GlobalInteractionMotion />{children}<QuickChatDock settings={storeSettings} /></CommerceProvider></CurrencyProvider></body>
    </html>
  );
}
