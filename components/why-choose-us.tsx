import { Boxes, Headphones, ShieldCheck, Sparkles, Zap } from "lucide-react";
import type { SiteBenefit } from "@/types/product";

const icons = { boxes: Boxes, headphones: Headphones, shield: ShieldCheck, sparkles: Sparkles, zap: Zap };

export function WhyChooseUs({ benefits }: { benefits: SiteBenefit[] }) {
  return <section id="why-us" className="why-section"><div className="site-container py-16"><div className="mb-9 text-center"><p className="section-kicker">تجربة تستحق الثقة</p><h2 className="section-title">لماذا تختار المهندس؟</h2></div><div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{benefits.map((benefit, index) => { const Icon = icons[benefit.icon_key as keyof typeof icons] ?? ShieldCheck; return <div key={benefit.id} className="why-card surface-card interactive-card relative overflow-hidden rounded-2xl p-5"><span className="why-card-index absolute left-4 top-4 text-5xl font-black">0{index + 1}</span><span className="why-card-icon relative grid size-12 place-items-center rounded-xl"><Icon className="size-5" /></span><h3 className="why-card-title relative mt-4 font-black">{benefit.title}</h3><p className="why-card-copy relative mt-2 text-sm leading-6">{benefit.description}</p></div>; })}</div></div></section>;
}
