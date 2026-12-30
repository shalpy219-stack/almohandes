"use client";

import { useEffect } from "react";

export function HomepageMotion() {
  useEffect(() => {
    const sections = Array.from(
      document.querySelectorAll<HTMLElement>("main[data-homepage] > section"),
    );

    if (!sections.length || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }

    let disposed = false;
    let observer: IntersectionObserver | undefined;
    let cleanupAnimations = () => {};

    void import("gsap").then(({ gsap }) => {
      if (disposed) return;

      gsap.set(sections, { autoAlpha: 0, y: 18 });

      observer = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (!entry.isIntersecting) continue;

            const section = entry.target as HTMLElement;
            gsap.to(section, {
              autoAlpha: 1,
              y: 0,
              duration: 0.55,
              ease: "power2.out",
              clearProps: "transform,opacity,visibility",
            });
            observer?.unobserve(section);
          }
        },
        { rootMargin: "0px 0px -8%", threshold: 0.08 },
      );

      sections.forEach((section) => observer?.observe(section));
      cleanupAnimations = () => gsap.killTweensOf(sections);
    });

    return () => {
      disposed = true;
      observer?.disconnect();
      cleanupAnimations();
    };
  }, []);

  return null;
}
