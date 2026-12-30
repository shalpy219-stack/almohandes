"use client";

import { useEffect, useState } from "react";
import { BadgeCheck, HeartHandshake, Sparkles } from "lucide-react";

function CountUp({ value, decimals = 0 }: { value: number; decimals?: number }) {
  const [shown, setShown] = useState(0);
  useEffect(() => {
    const start = performance.now();
    const duration = 950;
    let frame = 0;
    const tick = (time: number) => {
      const progress = Math.min(1, (time - start) / duration);
      setShown(value * (1 - Math.pow(1 - progress, 3)));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value]);
  return <>{shown.toFixed(decimals)}</>;
}

export function TrustMetrics({ customers, completedSubscriptions, rating, reviewCount }: { customers: number; completedSubscriptions: number; rating: number; reviewCount: number }) {
  const items = [
    { icon: HeartHandshake, value: <><CountUp value={customers} />+</>, title: "عميل سعيد", detail: "اختاروا المهندس" },
    { icon: Sparkles, value: <><CountUp value={completedSubscriptions} />+</>, title: "اشتراك مكتمل", detail: "تجارب شراء ناجحة" },
    { icon: BadgeCheck, value: <><CountUp value={rating} decimals={1} /> ★</>, title: "تقييم العملاء", detail: `من ${reviewCount}+ مراجعة` },
  ];
  return (
    <section aria-label="مقاييس الثقة" className="trust-metrics">
      <div className="trust-metrics-grid mx-auto grid max-w-7xl divide-y px-5 sm:grid-cols-3 sm:divide-x sm:divide-x-reverse sm:divide-y-0 lg:px-8">
        {items.map(({ icon: Icon, value, title, detail }) => (
          <div key={title} className="flex items-center justify-center gap-4 px-4 py-5 sm:py-6">
            <span className="trust-metric-icon grid size-11 shrink-0 place-items-center rounded-2xl"><Icon className="size-5" /></span>
            <div><strong className="trust-metric-value text-2xl font-black">{value}</strong><span className="trust-metric-title mr-2 font-bold">{title}</span><p className="trust-metric-detail mt-0.5 text-xs">{detail}</p></div>
          </div>
        ))}
      </div>
    </section>
  );
}
