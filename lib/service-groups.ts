import type { Product } from "@/types/product";
import { getServiceBrand } from "@/lib/service-brand";

export type ServiceGroupSection = { id: string; title: string; productIds: string[] };
export type ServiceGroup = {
  id: string;
  title: string;
  description: string;
  icon: string;
  iconUrl: string;
  visible: boolean;
  sections: ServiceGroupSection[];
};
export type ServiceDirectory = { title: string; subtitle: string; groups: ServiceGroup[] };

export const serviceIcons = ["ChatGPT", "Gemini", "Claude", "Canva", "Adobe", "ElevenLabs", "Midjourney", "Envato", "Microsoft", "Windows", "iLovePDF", "Notion", "Grammarly", "ExpressVPN", "HMA", "LinkedIn", "Autodesk", "VIP"];

export function defaultServiceDirectory(products: Product[]): ServiceDirectory {
  const groups = new Map<string, ServiceGroup>();
  for (const product of products) {
    if (product.category === "Bundles") continue;
    const brand = getServiceBrand(product.name, product.category);
    if (!groups.has(brand.key)) groups.set(brand.key, {
      id: brand.key, title: brand.name, description: "اختر الخطة المناسبة لك", icon: product.name,
      iconUrl: "", visible: true, sections: [{ id: "plans", title: "الاشتراكات المتاحة", productIds: [] }],
    });
    groups.get(brand.key)!.sections[0].productIds.push(product.id);
  }
  return { title: "كل خدماتك في مكان واحد", subtitle: "اختر خدمتك واستعرض الاشتراكات والباقات المتاحة", groups: [...groups.values()] };
}

// Whitelist the saved document: no prices, roles or executable content are accepted.
export function parseServiceDirectory(value: unknown): ServiceDirectory {
  const object = (v: unknown): Record<string, unknown> => {
    if (!v || typeof v !== "object" || Array.isArray(v)) throw new Error("بيانات المجموعات غير صحيحة");
    return v as Record<string, unknown>;
  };
  const text = (v: unknown, max: number, required = false) => {
    if (typeof v !== "string" || v.length > max || (required && !v.trim())) throw new Error("راجع العناوين والحقول المطلوبة");
    return v.trim();
  };
  const root = object(value);
  if (!Array.isArray(root.groups) || root.groups.length > 60) throw new Error("الحد الأقصى 60 مجموعة");
  const seen = new Set<string>();
  return {
    title: text(root.title, 100, true), subtitle: text(root.subtitle, 220),
    groups: root.groups.map((v) => {
      const g = object(v);
      const id = text(g.id, 80, true);
      if (!/^[a-zA-Z0-9_-]+$/.test(id) || seen.has(id)) throw new Error("معرّف مجموعة مكرر أو غير صحيح");
      seen.add(id);
      if (!Array.isArray(g.sections) || g.sections.length > 20 || typeof g.visible !== "boolean") throw new Error("راجع أقسام المجموعة");
      const sectionIds = new Set<string>();
      return {
        id, title: text(g.title, 80, true), description: text(g.description, 350), icon: text(g.icon, 120),
        iconUrl: text(g.iconUrl, 1000), visible: g.visible,
        sections: g.sections.map((v) => {
          const s = object(v);
          const sid = text(s.id, 80, true);
          if (!/^[a-zA-Z0-9_-]+$/.test(sid) || sectionIds.has(sid)) throw new Error("معرّف عنوان مكرر");
          sectionIds.add(sid);
          if (!Array.isArray(s.productIds) || s.productIds.length > 200) throw new Error("راجع الاشتراكات المختارة");
          return { id: sid, title: text(s.title, 100, true), productIds: [...new Set(s.productIds.map((v) => text(v, 100, true)))] };
        }),
      };
    }),
  };
}
