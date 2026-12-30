"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import type { TrustMedia } from "@/types/product";

export function TrustWall({ media, layout }: { media: TrustMedia[]; layout: "grid" | "slider" }) {
  const [selected, setSelected] = useState<TrustMedia | null>(null);
  const [offset, setOffset] = useState(0);
  if (!media.length) return null;
  const visible = layout === "slider" ? media.slice(offset, offset + 3) : media;

  return (
    <section className="trust-section border-y border-slate-200 bg-slate-50 py-14 dark:border-white/[.07] dark:bg-[#061422]/82">
      <div className="site-container">
        <div className="text-center">
          <p className="section-kicker justify-center">تجارب حقيقية</p>
          <h2 className="section-title">يثق بنا عملاؤنا</h2>
          <p className="section-copy mx-auto mt-2">شهادات وتجارب موثقة من عملاء منصة المهندس.</p>
        </div>

        <div className={layout === "grid" ? "mt-8 columns-2 gap-4 space-y-4 md:columns-3" : "mt-8 grid gap-4 md:grid-cols-3"}>
          {visible.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setSelected(item)}
              className="trust-card interactive-card group relative w-full overflow-hidden rounded-2xl border border-slate-200 bg-white text-right shadow-sm dark:border-white/10 dark:bg-[#0c2032]"
            >
              <img
                src={item.image_url}
                alt={item.alt_text}
                loading="lazy"
                decoding="async"
                className="w-full object-cover transition duration-500 group-hover:scale-[1.02]"
              />
              <span className="keep-white absolute bottom-3 right-3 rounded-full bg-slate-900/90 px-3 py-1 text-xs font-bold text-white">
                {item.category === "payment" ? "إثبات دفع" : "شهادة عميل"}
              </span>
            </button>
          ))}
        </div>

        {layout === "slider" && media.length > 3 && (
          <div className="mt-6 flex justify-center gap-2">
            <button
              type="button"
              onClick={() => setOffset(Math.max(0, offset - 1))}
              aria-label="السابق"
              className="grid size-10 place-items-center rounded-full border border-slate-300 bg-white text-slate-900 dark:border-white/15 dark:bg-slate-800 dark:text-white"
            >
              <ChevronRight />
            </button>
            <button
              type="button"
              onClick={() => setOffset(Math.min(media.length - 3, offset + 1))}
              aria-label="التالي"
              className="grid size-10 place-items-center rounded-full border border-slate-300 bg-white text-slate-900 dark:border-white/15 dark:bg-slate-800 dark:text-white"
            >
              <ChevronLeft />
            </button>
          </div>
        )}
      </div>

      {selected && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="عرض صورة من تجارب العملاء"
          className="fixed inset-0 z-[100] grid place-items-center bg-[#01050b]/92 p-4 backdrop-blur-md"
          onClick={() => setSelected(null)}
        >
          <button
            type="button"
            onClick={() => setSelected(null)}
            className="keep-white absolute left-5 top-5 grid size-11 place-items-center rounded-full border border-white/20 bg-white/15 text-white transition hover:bg-white/25"
            aria-label="إغلاق"
          >
            <X />
          </button>
          <img
            src={selected.image_url}
            alt={selected.alt_text}
            decoding="async"
            className="max-h-[90vh] max-w-[92vw] rounded-2xl border border-white/10 object-contain shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          />
        </div>
      )}
    </section>
  );
}
