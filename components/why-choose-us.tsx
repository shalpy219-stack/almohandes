import { Clock3, Headphones, ShieldCheck, Wallet } from "lucide-react";
import type { SiteBenefit } from "@/types/product";

const concreteStrengths = [
  {
    id: "activation",
    icon: Clock3,
    title: "تفعيل خلال 15–30 دقيقة",
    description: "بمجرد تأكيد الدفع يبدأ فريقنا بتفعيل اشتراكك وتسليمه لك مباشرة خلال مواعيد العمل.",
  },
  {
    id: "support",
    icon: Headphones,
    title: "دعم مباشر واتساب وتليجرام",
    description: "فريق عربي جاهز للرد يومياً من 10 صباحاً حتى 2 فجراً بتوقيت القاهرة قبل الشراء وبعده.",
  },
  {
    id: "warranty",
    icon: ShieldCheck,
    title: "ضمان واضح واستبدال فوري",
    description: "مدة الضمان مكتوبة بوضوح قبل الدفع مع إصلاح أو استبدال عند أي خلل فني طوال المدة.",
  },
  {
    id: "payments",
    icon: Wallet,
    title: "دفع محلي سهل ومضمون",
    description: "ادفع بالجنيه عبر فودافون كاش أو إنستاباي أو محفظة المهندس مع حفظ سجل طلباتك.",
  },
];

export function WhyChooseUs({ benefits: _benefits }: { benefits?: SiteBenefit[] }) {
  return (
    <section id="why-us" className="why-section">
      <div className="site-container py-12 md:py-16">
        <div className="mb-8 text-center">
          <p className="section-kicker justify-center">مميزات حقيقية</p>
          <h2 className="section-title">لماذا تختار المهندس؟</h2>
          <p className="section-copy mx-auto mt-2">
            التزامات واضحة تضمن لك شراء اشتراكك بثقة وراحة بال.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {concreteStrengths.map(({ id, icon: Icon, title, description }) => (
            <article key={id} className="why-card rounded-2xl p-6 transition hover:-translate-y-0.5">
              <span className="why-card-icon grid size-11 place-items-center rounded-xl">
                <Icon className="size-5" aria-hidden="true" />
              </span>
              <h3 className="why-card-title mt-4 text-base font-extrabold">{title}</h3>
              <p className="why-card-copy mt-2 text-sm leading-6">{description}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
