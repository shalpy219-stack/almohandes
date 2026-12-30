import Link from "next/link";

type BrandLogoProps = {
  href?: string;
  tone?: "auto" | "dark" | "light";
  compactMobile?: boolean;
  className?: string;
  ariaLabel?: string;
};

/**
 * Shared brand logo used consistently across Header, Footer, and Auth pages.
 * Keeps copy ("المهندس" / "للاشتراكات الرقمية") and contrast identical everywhere.
 */
export function BrandLogo({
  href = "/",
  tone = "auto",
  compactMobile = false,
  className = "",
  ariaLabel = "المهندس - الرئيسية",
}: BrandLogoProps) {
  const titleClass =
    tone === "dark"
      ? "text-white"
      : tone === "light"
        ? "text-slate-900"
        : "text-slate-900 dark:text-white";
  const subClass =
    tone === "dark"
      ? "text-[#68c4ff]"
      : tone === "light"
        ? "text-[#075fa9]"
        : "text-[#075fa9] dark:text-[#68c4ff]";

  const content = (
    <span className={`brand-logo inline-flex items-center gap-2.5 ${className}`}>
      <span className="grid size-10 shrink-0 place-items-center overflow-hidden rounded-xl border border-[#0c79d8]/35 bg-[#020814] shadow-sm sm:size-11">
        <img
          src="/brand-logo.png"
          alt=""
          width={44}
          height={44}
          className="size-full object-cover"
        />
      </span>
      <span className={compactMobile ? "hidden sm:block" : "block"}>
        <strong
          className={`block font-[var(--font-display)] text-base font-extrabold leading-tight sm:text-lg ${titleClass}`}
        >
          المهندس
        </strong>
        <small className={`mt-0.5 block text-[11px] font-bold leading-none ${subClass}`}>
          للاشتراكات الرقمية
        </small>
      </span>
    </span>
  );

  if (!href) return content;

  return (
    <Link href={href} className="group inline-flex items-center transition-opacity hover:opacity-90" aria-label={ariaLabel}>
      {content}
    </Link>
  );
}
