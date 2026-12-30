"use client";

import { useState } from "react";
import { getServiceBrand } from "@/lib/service-brand";

export function ServiceGroupIcon({ icon, iconUrl, title }: { icon: string; iconUrl: string; title: string }) {
  const [failedUrl, setFailedUrl] = useState("");
  const brand = getServiceBrand(icon || title);
  const background = brand.color.toUpperCase() === "#FFFFFF" ? "#142334" : brand.color;
  if (iconUrl && failedUrl !== iconUrl) return <img src={iconUrl} alt="" width={56} height={56} loading="lazy" decoding="async" onError={() => setFailedUrl(iconUrl)} className="size-full rounded-[14px] object-contain" />;
  return <span className="grid size-full place-items-center rounded-[14px] shadow-[inset_0_1px_0_#ffffff40]" style={{ background, color: "white" }}>
    {brand.icon ? <svg viewBox="0 0 24 24" aria-hidden="true" className="size-[70%]" fill="currentColor"><path d={brand.icon.path} /></svg> : <span className="text-lg font-black" dir="ltr">{brand.glyph ?? title.slice(0, 2)}</span>}
  </span>;
}
