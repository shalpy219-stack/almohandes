"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { ArrowLeft, ChevronLeft, ChevronRight, X } from "lucide-react";
import { ServiceGroupIcon } from "@/components/service-group-icon";
import { categoryLabels } from "@/lib/products";
import type { ServiceDirectory as Directory, ServiceGroup } from "@/lib/service-groups";
import type { Product } from "@/types/product";
import { useCurrency } from "@/components/currency-context";

type OriginRect = { left: number; top: number; width: number; height: number };
type ModalState = "closed" | "opening" | "open" | "closing";

function isVipGroup(group: ServiceGroup) {
  return /vip|عضوية/i.test(`${group.id} ${group.icon} ${group.title}`);
}

function formatPlanCount(count: number) {
  if (count <= 0) return "لا توجد خطط";
  if (count === 1) return "خطة واحدة";
  if (count === 2) return "خطتان";
  return `${count.toLocaleString("ar-EG")} خطط`;
}

export function ServiceDirectory({
  directory,
  products,
  hideVip = true,
  hideHeading = false,
}: {
  directory: Directory;
  products: Product[];
  hideVip?: boolean;
  hideHeading?: boolean;
}) {
  const { formatPrice } = useCurrency();
  const [selected, setSelected] = useState<string | null>(null);
  const [origin, setOrigin] = useState<OriginRect | null>(null);
  const [modalState, setModalState] = useState<ModalState>("closed");
  const [filter, setFilter] = useState("All");
  const [mounted, setMounted] = useState(false);
  const modalRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const tileRefs = useRef(new Map<string, HTMLButtonElement>());
  const originGroupRef = useRef<string | null>(null);
  const closeTimer = useRef<number | null>(null);

  const byId = useMemo(() => new Map(products.map((product) => [product.id, product])), [products]);
  const groups = useMemo(
    () =>
      directory.groups.filter((group) => {
        if (!group.visible) return false;
        if (hideVip && isVipGroup(group)) return false;
        return true;
      }),
    [directory.groups, hideVip],
  );
  const active = groups.find((group) => group.id === selected) ?? null;

  const plansFor = useCallback(
    (group: ServiceGroup) =>
      group.sections.flatMap((section) =>
        section.productIds.flatMap((id) => (byId.has(id) ? [byId.get(id)!] : [])),
      ),
    [byId],
  );
  const groupCategory = useCallback((group: ServiceGroup) => plansFor(group)[0]?.category ?? "Other", [plansFor]);
  const categories = useMemo(
    () => [...new Set(groups.map(groupCategory).filter((category) => category !== "Other"))],
    [groups, groupCategory],
  );
  const showFilters = groups.length >= 10 && categories.length > 1;
  const visibleGroups =
    filter === "All" ? groups : groups.filter((group) => groupCategory(group) === filter);
  const plans = active ? plansFor(active) : [];

  const closeModal = useCallback(() => {
    if (!selected || modalState === "closing") return;
    const target = originGroupRef.current ? tileRefs.current.get(originGroupRef.current) : undefined;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setModalState("closing");
    closeTimer.current = window.setTimeout(
      () => {
        setSelected(null);
        setModalState("closed");
        target?.focus({ preventScroll: true });
      },
      reduced ? 20 : 220,
    );
  }, [modalState, selected]);

  useEffect(() => {
    setMounted(true);
    return () => {
      if (closeTimer.current) window.clearTimeout(closeTimer.current);
    };
  }, []);

  useEffect(() => {
    if (!selected) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeModal();
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      document.removeEventListener("keydown", onKey);
    };
  }, [selected, closeModal]);

  useLayoutEffect(() => {
    if (modalState !== "opening" || !modalRef.current || !origin) return;
    const finalRect = modalRef.current.getBoundingClientRect();
    const originCenterX = origin.left + origin.width / 2;
    const originCenterY = origin.top + origin.height / 2;
    const finalCenterX = finalRect.left + finalRect.width / 2;
    const finalCenterY = finalRect.top + finalRect.height / 2;
    modalRef.current.style.setProperty("--modal-dx", `${originCenterX - finalCenterX}px`);
    modalRef.current.style.setProperty("--modal-dy", `${originCenterY - finalCenterY}px`);
    modalRef.current.style.setProperty("--modal-sx", String(Math.max(0.08, origin.width / finalRect.width)));
    modalRef.current.style.setProperty("--modal-sy", String(Math.max(0.08, origin.height / finalRect.height)));
    const frame = requestAnimationFrame(() => setModalState("open"));
    return () => cancelAnimationFrame(frame);
  }, [modalState, origin, selected]);

  useEffect(() => {
    if (modalState !== "open") return;
    const frame = requestAnimationFrame(() => closeRef.current?.focus());
    return () => cancelAnimationFrame(frame);
  }, [modalState]);

  function openGroup(groupId: string, element: HTMLElement) {
    const rect = element.getBoundingClientRect();
    setOrigin({ left: rect.left, top: rect.top, width: rect.width, height: rect.height });
    originGroupRef.current = groupId;
    setSelected(groupId);
    setModalState("opening");
  }

  function switchService(direction: number) {
    if (!active) return;
    const index = groups.findIndex((group) => group.id === active.id);
    setSelected(groups[(index + direction + groups.length) % groups.length].id);
  }

  if (!groups.length) return null;

  return (
    <>
      <section className="service-directory site-container my-6" aria-label={directory.title}>
        <div className="service-directory-shell surface-card relative overflow-hidden rounded-2xl px-4 py-7 sm:px-7 sm:py-9">
          <div aria-hidden="true" className="service-directory-glow pointer-events-none absolute inset-0" />
          {!hideHeading && (
            <div className="relative text-center">
              <h2 className="section-title mt-0 text-2xl sm:text-3xl">{directory.title}</h2>
              {directory.subtitle && (
                <p className="section-copy mx-auto mt-2 text-sm sm:text-base">{directory.subtitle}</p>
              )}
            </div>
          )}

          {showFilters && (
            <div className="service-filter-bar relative" role="toolbar" aria-label="تصفية الخدمات">
              {["All", ...categories].map((category) => (
                <button
                  key={category}
                  type="button"
                  onClick={() => setFilter(category)}
                  aria-pressed={filter === category}
                  className={filter === category ? "is-active" : ""}
                >
                  {category === "All" ? "الكل" : (categoryLabels[category] ?? category)}
                </button>
              ))}
            </div>
          )}

          <div className={`service-launcher-grid relative mx-auto max-w-6xl ${hideHeading && !showFilters ? "mt-0" : "mt-6"}`}>
            {visibleGroups.map((group) => {
              const groupPlans = plansFor(group);
              const count = groupPlans.length;
              const minPrice = count ? Math.min(...groupPlans.map((p) => Number(p.price))) : 0;
              return (
                <button
                  key={group.id}
                  ref={(node) => {
                    if (node) tileRefs.current.set(group.id, node);
                    else tileRefs.current.delete(group.id);
                  }}
                  type="button"
                  onClick={(event) => openGroup(group.id, event.currentTarget)}
                  className="service-launcher-tile"
                  aria-haspopup="dialog"
                >
                  <span className="service-launcher-icon">
                    <ServiceGroupIcon icon={group.icon} iconUrl={group.iconUrl} title={group.title} />
                  </span>
                  <span className="service-launcher-label text-balance">{group.title}</span>
                  {minPrice > 0 && (
                    <span className="service-tile-price">
                      {count > 1 ? `تبدأ من ${formatPrice(minPrice)}` : formatPrice(minPrice)}
                    </span>
                  )}
                  <span className="service-plan-count">{formatPlanCount(count)}</span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {mounted &&
        active &&
        createPortal(
          <div
            className="service-modal-backdrop"
            data-state={modalState}
            role="presentation"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) closeModal();
            }}
          >
            <div
              ref={modalRef}
              className={`service-modal-card ${plans.length <= 1 ? "is-compact" : plans.length === 2 ? "is-medium" : "is-wide"}`}
              data-state={modalState}
              role="dialog"
              aria-modal="true"
              aria-labelledby="service-modal-title"
            >
              <div className="service-modal-header">
                <div className="service-modal-heading">
                  <span className="service-modal-brand">
                    <ServiceGroupIcon icon={active.icon} iconUrl={active.iconUrl} title={active.title} />
                  </span>
                  <div>
                    <p>الاشتراكات المتاحة</p>
                    <h3 id="service-modal-title">{active.title}</h3>
                    {active.description && <span>{active.description}</span>}
                  </div>
                </div>
                <button ref={closeRef} type="button" onClick={closeModal} className="service-modal-close" aria-label="إغلاق">
                  <X className="size-5" />
                </button>
              </div>

              <div className="service-switcher-wrap">
                <button type="button" onClick={() => switchService(-1)} aria-label="الخدمة السابقة">
                  <ChevronRight className="size-4" />
                </button>
                <div
                  className="service-switcher"
                  role="tablist"
                  aria-label="التبديل بين الخدمات"
                  onKeyDown={(event) => {
                    if (event.key === "ArrowLeft") switchService(1);
                    if (event.key === "ArrowRight") switchService(-1);
                  }}
                >
                  {groups.map((group) => (
                    <button
                      key={group.id}
                      type="button"
                      role="tab"
                      aria-selected={group.id === active.id}
                      title={group.title}
                      onClick={() => setSelected(group.id)}
                      className={group.id === active.id ? "is-active" : ""}
                    >
                      <ServiceGroupIcon icon={group.icon} iconUrl={group.iconUrl} title={group.title} />
                    </button>
                  ))}
                </div>
                <button type="button" onClick={() => switchService(1)} aria-label="الخدمة التالية">
                  <ChevronLeft className="size-4" />
                </button>
              </div>

              <div className={`service-plan-grid ${plans.length >= 3 ? "has-many" : ""}`}>
                {plans.map((product, index) => (
                  <Link
                    key={product.id}
                    href={`/products/${encodeURIComponent(product.slug)}`}
                    className="service-plan-card"
                    style={{ "--plan-delay": `${index * 40}ms` } as React.CSSProperties}
                  >
                    <div className="service-plan-card-top">
                      <strong>{product.name}</strong>
                      <span>{product.type}</span>
                    </div>
                    <p>{product.duration_label}</p>
                    <div className="service-plan-card-bottom">
                      <b data-price>{formatPrice(Number(product.price))}</b>
                      <span>
                        التفاصيل والشراء <ArrowLeft className="size-4" />
                      </span>
                    </div>
                  </Link>
                ))}
                {!plans.length && (
                  <p className="service-empty-state">لا توجد اشتراكات متاحة في هذه الخدمة حاليًا.</p>
                )}
              </div>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
