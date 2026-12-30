"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, ArrowRight, Search } from "lucide-react";
import { SpaceField } from "./space-field";
import { useCurrency } from "./currency-context";
import { getServiceBrand, getServiceKey } from "@/lib/service-brand";
import type { Product } from "@/types/product";
import type { HeroOffer } from "@/lib/hero-offers";
import styles from "./hero-opening.module.css";

export function HeroOpening({ products, offers }: { products: Product[]; offers: HeroOffer[] }) {
  const services = useMemo(() => {
    const priorities = ["chatgpt", "gemini", "canva", "adobe", "claude", "eleven", "notion", "envato", "windows", "pdf", "hma", "grammarly"];
    const seen = new Set<string>();
    const unique = products.filter((product) => {
      if (product.category === "Bundles" || product.is_vip_membership) return false;
      const key = getServiceKey(product.name, product.category);
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
    const selected = priorities
      .map((priority) => unique.find((product) => `${product.name} ${product.category}`.toLowerCase().includes(priority)))
      .filter((product): product is Product => Boolean(product));
    const selectedIds = new Set(selected.map((product) => product.id));
    return [...selected, ...unique.filter((product) => !selectedIds.has(product.id))].slice(0, 12);
  }, [products]);

  const { formatPrice } = useCurrency();
  const [query, setQuery] = useState("");
  const [focused, setFocused] = useState(false);
  const [current, setCurrent] = useState(0);
  const [paused, setPaused] = useState(false);
  const [imageFailed, setImageFailed] = useState(false);
  const stream = useRef<HTMLDivElement>(null);
  const speed = useRef(1);
  const targetSpeed = useRef(1);
  const phase = useRef(0);
  const touchStart = useRef<number | null>(null);
  const needle = query.trim().toLowerCase();

  const results = useMemo(
    () =>
      needle.length < 2
        ? []
        : products
            .filter(
              (p) =>
                p.category !== "Bundles" &&
                `${p.name} ${p.description} ${p.type}`.toLowerCase().includes(needle),
            )
            .slice(0, 5),
    [needle, products],
  );

  useEffect(() => {
    const root = stream.current;
    if (!root) return;
    const tiles = Array.from(root.querySelectorAll<HTMLElement>("[data-stream-tile]"));
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0,
      last = 0,
      visible = true,
      width = root.clientWidth,
      height = root.clientHeight;
    targetSpeed.current = needle.length >= 2 ? 0.18 : 1;

    const tick = (time: number, forceStatic = false) => {
      if (!visible || document.hidden || (reduced.matches && !forceStatic)) return;
      const delta = Math.min((time - (last || time)) / 1000, 0.04);
      last = time;
      speed.current += (targetSpeed.current - speed.current) * 0.08;
      if (!forceStatic) phase.current += delta * speed.current * 0.22;
      const mobile = width < 768;
      const ringSize = Math.ceil(tiles.length / 2);

      tiles.forEach((tile, index) => {
        const ring = index % 2;
        const slot = Math.floor(index / 2);
        const matchState = tile.dataset.match;
        const hovered = tile.dataset.hovered === "true";
        let x = 0,
          y = 0,
          z = 0,
          scale = 1,
          opacity = 1,
          blur = 0,
          layer = 10;

        if (mobile) {
          const trackWidth = width + 132;
          const travel = phase.current * 72;
          const direction = ring === 0 ? 1 : -1;
          const rawX = slot * (trackWidth / ringSize) + direction * travel;
          x = (((rawX % trackWidth) + trackWidth) % trackWidth) - 66;
          y = ring === 0 ? 46 : Math.max(46, height - 90);
          z = Math.sin((slot / ringSize) * Math.PI * 2 + phase.current * direction);
          scale = 0.86 + Math.max(0, z) * 0.08;
          opacity = 0.72 + Math.max(0, z) * 0.24;
          layer = ring === 0 ? 12 : 30;
        } else {
          const direction = ring === 0 ? 1 : -0.82;
          const theta = (slot / ringSize) * Math.PI * 2 + phase.current * direction + (ring ? 0.42 : 0);
          z = Math.sin(theta);
          const radiusX = width * (ring === 0 ? 0.44 : 0.365);
          const radiusY = height * (ring === 0 ? 0.37 : 0.31);
          const tilt = ring === 0 ? -0.1 : 0.09;
          let orbitX = radiusX * Math.cos(theta);
          const orbitY = radiusY * Math.sin(theta) + orbitX * tilt;
          const safeCenterY = height * 0.5;
          const safeRadiusY = height * 0.34;
          const safeRadiusX = width * 0.42;
          const verticalDistance = height * 0.5 + orbitY - safeCenterY;
          if (Math.abs(verticalDistance) < safeRadiusY) {
            const requiredX = safeRadiusX * Math.sqrt(1 - Math.pow(verticalDistance / safeRadiusY, 2));
            if (Math.abs(orbitX) < requiredX) orbitX = (orbitX < 0 ? -1 : 1) * requiredX;
          }
          x = width * 0.5 + orbitX - 28;
          y = height * 0.5 + orbitY - 28;
          if (z < 0) {
            scale = 0.68 + (z + 1) * 0.17;
            opacity = 0.4 + (z + 1) * 0.3;
            blur = Math.abs(z);
            layer = 10;
          } else {
            scale = 0.94 + z * 0.16;
            opacity = 0.96;
            layer = 30;
          }
        }

        if (matchState === "false") opacity = 0.2;
        if (matchState === "true") {
          opacity = 1;
          scale *= 1.08;
          layer = 40;
          blur = 0;
        }
        if (hovered) {
          opacity = 1;
          scale *= 1.1;
          layer = 45;
          blur = 0;
        }
        const transform = `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0) scale(${scale.toFixed(3)})`;
        tile.style.setProperty("--orbit-transform", transform);
        if (matchState === "false") {
          tile.style.setProperty("opacity", ".2", "important");
          tile.style.setProperty("filter", "none", "important");
        } else if (matchState === "true") {
          tile.style.setProperty("opacity", "1", "important");
          tile.style.setProperty("filter", "none", "important");
        } else {
          tile.style.removeProperty("opacity");
          tile.style.removeProperty("filter");
          tile.style.opacity = String(opacity);
          tile.style.filter = blur > 0 ? `blur(${blur.toFixed(2)}px)` : "none";
        }
        tile.style.zIndex = String(layer);
        const hudSide = x > width * 0.56 ? "left" : "right";
        if (tile.dataset.hudSide !== hudSide) tile.dataset.hudSide = hudSide;
      });
      if (!forceStatic) frame = requestAnimationFrame(tick);
    };

    const drawStatic = () => {
      cancelAnimationFrame(frame);
      const savedSpeed = speed.current;
      speed.current = 0;
      tick(performance.now(), true);
      speed.current = savedSpeed;
    };
    const start = () => {
      cancelAnimationFrame(frame);
      last = 0;
      if (visible && !document.hidden && !reduced.matches) frame = requestAnimationFrame(tick);
      else if (visible) drawStatic();
    };
    const intersection = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        if (visible) start();
        else cancelAnimationFrame(frame);
      },
      { threshold: 0.01 },
    );
    const onVisibility = () => (document.hidden ? cancelAnimationFrame(frame) : start());
    const onResize = () => {
      width = root.clientWidth;
      height = root.clientHeight;
      if (reduced.matches) drawStatic();
    };
    const resizeObserver = new ResizeObserver(onResize);
    const onMotionChange = () => start();
    intersection.observe(root);
    resizeObserver.observe(root);
    document.addEventListener("visibilitychange", onVisibility);
    reduced.addEventListener("change", onMotionChange);
    start();
    return () => {
      cancelAnimationFrame(frame);
      intersection.disconnect();
      resizeObserver.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      reduced.removeEventListener("change", onMotionChange);
    };
  }, [needle, services.length]);

  useEffect(() => {
    if (offers.length < 2 || paused) return;
    const timer = setInterval(() => setCurrent((index) => (index + 1) % offers.length), 6000);
    return () => clearInterval(timer);
  }, [offers.length, paused]);

  const next = () => setCurrent((index) => (index + 1) % offers.length);
  const previous = () => setCurrent((index) => (index - 1 + offers.length) % offers.length);

  return (
    <section className={`${styles.shell} on-dark`} aria-label="اكتشف اشتراكات المهندس">
      <div className={styles.hero}>
        <SpaceField />
        {!imageFailed && (
          <Image
            className={styles.backdrop}
            src="/hero-space-bg.jpg"
            alt=""
            fill
            sizes="100vw"
            priority
            unoptimized
            aria-hidden="true"
            onError={() => setImageFailed(true)}
          />
        )}
        <div className={styles.vignette} aria-hidden="true" />

        <div ref={stream} className={styles.stream} aria-label="خدمات مختارة">
          {services.map((product, index) => {
            const brand = getServiceBrand(product.name, product.category);
            const matches = needle.length >= 2 && `${product.name} ${brand.name}`.toLowerCase().includes(needle);
            return (
              <Link
                key={product.id}
                data-stream-tile
                data-hovered="false"
                data-match={needle.length >= 2 ? String(matches) : "idle"}
                href={`/products/${encodeURIComponent(product.slug)}`}
                className={styles.tile}
                style={{ "--index": index, "--brand": brand.color } as React.CSSProperties}
                aria-label={`عرض اشتراك ${product.name}`}
                onMouseEnter={(event) => {
                  event.currentTarget.dataset.hovered = "true";
                  targetSpeed.current = 0.08;
                }}
                onMouseLeave={(event) => {
                  event.currentTarget.dataset.hovered = "false";
                  targetSpeed.current = needle.length >= 2 ? 0.18 : 1;
                }}
              >
                <span className={styles.tileFace}>
                  {brand.icon ? (
                    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                      <path d={brand.icon.path} />
                    </svg>
                  ) : (
                    <span>{brand.glyph}</span>
                  )}
                </span>
                <span className={styles.hud}>
                  <strong>{product.name}</strong>
                  <small>{formatPrice(product.price)}</small>
                  <em>افتح الخدمة ←</em>
                </span>
              </Link>
            );
          })}
        </div>

        <div className={styles.command}>
          <p className={styles.eyebrow}>المهندس • اشتراكات رقمية موثّقة</p>
          <h1>
            <span className={styles.headlineFirst}>كل اشتراكاتك.</span>
            <span className={styles.headlineSecond}>في ثانية.</span>
          </h1>
          <div
            className={styles.searchWrap}
            onFocus={() => setFocused(true)}
            onBlur={() => setTimeout(() => setFocused(false), 140)}
          >
            <button type="button" className={styles.searchButton} aria-label="تنفيذ البحث">
              <Search size={20} aria-hidden="true" />
            </button>
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="ابحث عن ChatGPT أو Canva أو Adobe..."
              aria-label="ابحث عن اشتراك"
            />
            {focused && needle.length >= 2 && (
              <div className={styles.results}>
                {results.length ? (
                  results.map((p) => (
                    <Link href={`/products/${p.slug}`} key={p.id}>
                      <span>{p.name}</span>
                      <small>{formatPrice(p.price)}</small>
                    </Link>
                  ))
                ) : (
                  <p>لا توجد نتائج مطابقة</p>
                )}
              </div>
            )}
          </div>
          <div className={styles.actions}>
            <Link href="/subscriptions" className={`${styles.primary} keep-white`}>
              تصفح الاشتراكات <ArrowLeft size={17} aria-hidden="true" />
            </Link>
            <Link href="/bundle-builder" className={styles.secondary}>
              صمّم باقتك
            </Link>
          </div>
        </div>

        {offers.length > 0 && (
          <div
            className={styles.dock}
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
            onTouchStart={(event) => {
              touchStart.current = event.touches[0].clientX;
            }}
            onTouchEnd={(event) => {
              if (touchStart.current !== null && Math.abs(event.changedTouches[0].clientX - touchStart.current) > 45 && offers.length > 1) {
                event.changedTouches[0].clientX < touchStart.current ? next() : previous();
              }
              touchStart.current = null;
            }}
          >
            <div className={styles.dockMedia}>
              {offers.map((offer, index) => (
                <div
                  key={offer.id}
                  className={`${styles.dockSlide} ${index === current ? styles.dockActive : ""}`}
                  aria-hidden={index !== current}
                >
                  {offer.target_url ? (
                    <a href={offer.target_url} tabIndex={index === current ? 0 : -1}>
                      <Image unoptimized src={offer.image_url} alt={offer.title || "عرض من المهندس"} width={1200} height={300} />
                    </a>
                  ) : (
                    <Image unoptimized src={offer.image_url} alt={offer.title || "عرض من المهندس"} width={1200} height={300} />
                  )}
                </div>
              ))}
            </div>
            <div className={styles.dockMeta}>
              <div>
                <small>عروض مختارة</small>
                <strong>{offers[current]?.title || "عرض خاص"}</strong>
                {offers[current]?.subtitle && <span>{offers[current].subtitle}</span>}
              </div>
              {offers.length > 1 && (
                <div className={styles.dockControls}>
                  <button type="button" onClick={previous} aria-label="العرض السابق">
                    <ArrowRight size={16} />
                  </button>
                  <button type="button" onClick={next} aria-label="العرض التالي">
                    <ArrowLeft size={16} />
                  </button>
                </div>
              )}
            </div>
            {offers.length > 1 && <div className={styles.progress} key={current} />}
          </div>
        )}
      </div>
    </section>
  );
}
