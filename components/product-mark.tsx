import { getServiceBrand } from "@/lib/service-brand";

export function ProductMark({
  category,
  name,
  large = false,
}: {
  category: string;
  name: string;
  large?: boolean;
}) {
  const brand = getServiceBrand(name, category);

  return (
    <span
      aria-label={name}
      className={`relative grid shrink-0 place-items-center overflow-hidden rounded-2xl border bg-[#07121f] shadow-[inset_0_1px_rgba(255,255,255,.06),0_10px_28px_rgba(0,0,0,.2)] ${large ? "size-24" : "size-12"}`}
      style={{
        borderColor: `${brand.color}45`,
        color: brand.color,
        backgroundImage: `radial-gradient(circle at 30% 20%, ${brand.color}24, transparent 68%)`,
      }}
    >
      {brand.icon ? (
        <svg
          viewBox="0 0 24 24"
          role="img"
          aria-hidden="true"
          className={large ? "size-11" : "size-6"}
          fill="currentColor"
        >
          <path d={brand.icon.path} />
        </svg>
      ) : (
        <span className={`${large ? "text-xl" : "text-[10px]"} font-black tracking-tight`} dir="ltr">
          {brand.glyph}
        </span>
      )}
    </span>
  );
}
