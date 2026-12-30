import {
  siAdobecreativecloud,
  siAutodesk,
  siCanva,
  siClaude,
  siElevenlabs,
  siEnvato,
  siExpressvpn,
  siGooglegemini,
  siGrammarly,
  siLinkedin,
  siNotion,
  siOpenai,
} from "simple-icons";

type SimpleIcon = {
  path: string;
  title: string;
};

export type ServiceBrand = {
  key: string;
  name: string;
  color: string;
  icon?: SimpleIcon;
  glyph?: string;
};

const brands: ServiceBrand[] = [
  { key: "chatgpt", name: "ChatGPT", color: "#10A37F", icon: siOpenai },
  { key: "gemini", name: "Google Gemini", color: "#8AB4F8", icon: siGooglegemini },
  { key: "claude", name: "Claude", color: "#D97757", icon: siClaude },
  { key: "elevenlabs", name: "ElevenLabs", color: "#FFFFFF", icon: siElevenlabs },
  { key: "midjourney", name: "Midjourney", color: "#FFFFFF", glyph: "MJ" },
  { key: "canva", name: "Canva", color: "#7D2AE8", icon: siCanva },
  { key: "adobe", name: "Adobe Creative Cloud", color: "#FF2BC2", icon: siAdobecreativecloud },
  { key: "envato", name: "Envato Elements", color: "#82B440", icon: siEnvato },
  { key: "invato", name: "Invato", color: "#82B440", icon: siEnvato },
  { key: "microsoft", name: "Microsoft 365", color: "#F25022", glyph: "▦" },
  { key: "windows", name: "Windows", color: "#00A4EF", glyph: "⊞" },
  { key: "ilovepdf", name: "iLovePDF", color: "#FF6B6B", glyph: "PDF" },
  { key: "notion", name: "Notion", color: "#FFFFFF", icon: siNotion },
  { key: "grammarly", name: "Grammarly", color: "#15C39A", icon: siGrammarly },
  { key: "expressvpn", name: "ExpressVPN", color: "#DA3940", icon: siExpressvpn },
  { key: "hma", name: "HMA VPN", color: "#F5A623", glyph: "HMA" },
  { key: "linkedin", name: "LinkedIn", color: "#0A66C2", icon: siLinkedin },
  { key: "autodesk", name: "Autodesk", color: "#0696D7", icon: siAutodesk },
  { key: "vip", name: "عضوية المهندس VIP", color: "#FFAD1F", glyph: "VIP" },
  { key: "bundle", name: "باقة المهندس", color: "#1597FF", glyph: "+" },
];

export function getServiceKey(name: string, category?: string) {
  const value = name.toLowerCase();
  if (category === "Bundles") return "bundle";
  if (value.includes("chat") || value.includes("openai")) return "chatgpt";
  if (value.includes("gemini")) return "gemini";
  if (value.includes("claude")) return "claude";
  if (value.includes("eleven")) return "elevenlabs";
  if (value.includes("midjourney")) return "midjourney";
  if (value.includes("canva")) return "canva";
  if (value.includes("adobe")) return "adobe";
  if (value.includes("envato")) return "envato";
  if (value.includes("invato")) return "invato";
  if (value.includes("office") || value.includes("microsoft")) return "microsoft";
  if (value.includes("windows")) return "windows";
  if (value.includes("pdf")) return "ilovepdf";
  if (value.includes("notion")) return "notion";
  if (value.includes("grammarly")) return "grammarly";
  if (value.includes("expressvpn")) return "expressvpn";
  if (value.includes("hma")) return "hma";
  if (value.includes("linkedin")) return "linkedin";
  if (value.includes("autodesk")) return "autodesk";
  if (value.includes("vip") || value.includes("عضوية")) return "vip";
  return value.replace(/[^a-z0-9\u0600-\u06ff]+/g, "-").replace(/^-|-$/g, "");
}

export function getServiceBrand(name: string, category?: string): ServiceBrand {
  const key = getServiceKey(name, category);
  return brands.find((brand) => brand.key === key) ?? {
    key,
    name,
    color: "#1597FF",
    glyph: name.trim().slice(0, 2).toUpperCase(),
  };
}
