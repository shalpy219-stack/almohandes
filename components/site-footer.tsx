import Link from "next/link";
import { ArrowUpLeft, Boxes, ShieldCheck } from "lucide-react";

export function SiteFooter() {
  return (
    <footer className="site-footer border-t border-white/[.07] bg-[#020a15]/70">
      <div className="site-container grid gap-8 py-10 sm:grid-cols-[1.35fr_1fr] sm:items-end">
        <div>
          <Link href="/" className="inline-flex items-center gap-3 text-white">
            <img src="/brand-logo.png" alt="" width="42" height="42" loading="lazy" className="size-10 rounded-lg border border-[#1597ff]/25" />
            <span><strong className="block text-lg">المهندس</strong><small className="font-bold text-[#ffad1f]">للاشتراكات الرقمية</small></span>
          </Link>
          <p className="mt-4 max-w-md text-sm leading-7 text-[#71869f]">© 2026 المهندس. اشتراكات رقمية بثقة.</p>
          <p className="mt-3 inline-flex items-center gap-2 text-xs text-[#7e94ad]"><ShieldCheck className="size-4 text-[#1597ff]" /> تفعيل سريع ودعم متواصل وضمان واضح.</p>
        </div>
        <div className="flex flex-wrap gap-x-5 gap-y-3 text-sm sm:justify-end">
          <Link href="/subscriptions" className="inline-flex items-center gap-1.5 text-[#9aadc4] transition hover:text-white">الاشتراكات <ArrowUpLeft className="size-3.5" /></Link>
          <Link href="/dashboard" className="text-[#9aadc4] transition hover:text-white">حسابي</Link>
          <Link href="/bundle-builder" className="inline-flex items-center gap-1.5 text-[#9aadc4] transition hover:text-white"><Boxes className="size-3.5" /> صمم باقتك</Link>
          <Link href="/admin" className="text-[#9aadc4] transition hover:text-white">الإدارة</Link>
        </div>
      </div>
    </footer>
  );
}
