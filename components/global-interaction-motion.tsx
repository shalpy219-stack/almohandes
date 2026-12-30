"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";

const interactiveSelector = 'a[href], button:not(:disabled), summary, [role="button"]';

export function GlobalInteractionMotion() {
  const router = useRouter();
  const navigating = useRef(false);

  useEffect(() => {
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

    const handleClick = (event: MouseEvent) => {
      const target = event.target instanceof Element ? event.target.closest<HTMLElement>(interactiveSelector) : null;
      if (!target || reducedMotion.matches) return;

      const animation = target.animate(
        [
          { scale: "1", filter: "brightness(1)", offset: 0 },
          { scale: ".90", filter: "brightness(1.35)", offset: 0.3 },
          { scale: "1.045", filter: "brightness(1.18)", offset: 0.7 },
          { scale: "1", filter: "brightness(1)", offset: 1 },
        ],
        { duration: 320, easing: "cubic-bezier(.22,1,.36,1)" },
      );

      if (!(target instanceof HTMLAnchorElement)) return;
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      if (target.target === "_blank" || target.hasAttribute("download")) return;

      const url = new URL(target.href, window.location.href);
      if (url.origin !== window.location.origin) return;
      if (url.pathname === window.location.pathname && url.search === window.location.search) return;
      if (navigating.current) {
        event.preventDefault();
        return;
      }

      event.preventDefault();
      navigating.current = true;
      void animation.finished.catch(() => undefined).then(() => {
        router.push(`${url.pathname}${url.search}${url.hash}`);
        window.setTimeout(() => { navigating.current = false; }, 500);
      });
    };

    document.addEventListener("click", handleClick, true);
    return () => document.removeEventListener("click", handleClick, true);
  }, [router]);

  return null;
}
