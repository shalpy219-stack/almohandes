"use client";

import { BadgeCheck, HeartHandshake, PackageCheck } from "lucide-react";

export function TrustMetrics({
  customers,
  completedSubscriptions,
  rating,
  reviewCount,
}: {
  customers: number;
  completedSubscriptions: number;
  rating: number;
  reviewCount: number;
}) {
  const items = [
    {
      icon: HeartHandshake,
      value: `${customers.toLocaleString("en-US")}+`,
      title: "عميل سعيد",
      detail: "اختاروا المهندس",
    },
    {
      icon: PackageCheck,
      value: `${completedSubscriptions.toLocaleString("en-US")}+`,
      title: "اشتراك مكتمل",
      detail: "تم تفعيلها بنجاح",
    },
    {
      icon: BadgeCheck,
      value: `${rating.toFixed(1)} / 5`,
      title: "تقييم العملاء",
      detail: `من ${reviewCount.toLocaleString("en-US")}+ مراجعة`,
    },
  ];

  return (
    <section aria-label="مقاييس الثقة" className="trust-metrics">
      <div className="trust-metrics-grid mx-auto grid max-w-7xl divide-y px-5 sm:grid-cols-3 sm:divide-x sm:divide-x-reverse sm:divide-y-0 lg:px-8">
        {items.map(({ icon: Icon, value, title, detail }) => (
          <div key={title} className="flex items-center justify-center gap-3.5 px-4 py-5 sm:py-6">
            <span className="trust-metric-icon grid size-11 shrink-0 place-items-center rounded-xl">
              <Icon className="size-5" aria-hidden="true" />
            </span>
            <div className="text-start">
              <div className="flex flex-wrap items-baseline gap-2">
                <strong className="trust-metric-value text-xl font-black tabular-nums sm:text-2xl">
                  {value}
                </strong>
                <span className="trust-metric-title text-sm font-extrabold">{title}</span>
              </div>
              <p className="trust-metric-detail mt-0.5 text-xs font-medium">{detail}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
