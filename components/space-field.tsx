"use client";

import { useEffect, useRef } from "react";
import styles from "./hero-opening.module.css";

type Star = { x: number; y: number; z: number; previousZ: number; size: number; alpha: number; dust: boolean };

const STAR_COUNT = 168;
const NEAR_PLANE = 2.5;
const FAR_PLANE = 128;

export function SpaceField() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const context = canvas.getContext("2d", { alpha: true });
    if (!context) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let width = 0, height = 0, raf = 0, lastTime = 0, elapsed = 0, seed = 17491;
    let visible = true, running = false;
    let targetParallaxX = 0, targetParallaxY = 0, parallaxX = 0, parallaxY = 0;
    let stars: Star[] = [];

    const random = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
    const resetStar = (star: Star, initial = false) => {
      star.x = (random() - 0.5) * 216;
      star.y = (random() - 0.5) * 136;
      star.z = initial ? 8 + random() * (FAR_PLANE - 8) : FAR_PLANE - random() * 22;
      star.previousZ = star.z + 0.7;
      star.size = 0.42 + random() * 1.08;
      star.alpha = 0.38 + random() * 0.58;
      star.dust = random() < 0.22;
    };
    const buildStars = () => {
      seed = 17491;
      stars = Array.from({ length: STAR_COUNT }, () => {
        const star: Star = { x: 0, y: 0, z: 0, previousZ: 0, size: 1, alpha: 1, dust: false };
        resetStar(star, true);
        return star;
      });
    };
    const resize = () => {
      const bounds = canvas.getBoundingClientRect();
      const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
      width = Math.max(1, bounds.width);
      height = Math.max(1, bounds.height);
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      buildStars();
    };
    const drawAtmosphere = (cx: number, cy: number) => {
      const base = context.createLinearGradient(0, 0, 0, height);
      base.addColorStop(0, "rgba(3,10,24,.18)");
      base.addColorStop(0.6, "rgba(7,26,59,.08)");
      base.addColorStop(1, "rgba(12,121,216,.12)");
      context.fillStyle = base;
      context.fillRect(0, 0, width, height);
      const horizon = context.createRadialGradient(cx, height * 0.7, 0, cx, height * 0.7, width * 0.5);
      horizon.addColorStop(0, "rgba(12,121,216,.13)");
      horizon.addColorStop(0.48, "rgba(12,121,216,.045)");
      horizon.addColorStop(1, "rgba(12,121,216,0)");
      context.fillStyle = horizon;
      context.fillRect(0, 0, width, height);
      const maxRadius = Math.hypot(width, height) * 0.58;
      for (let index = 0; index < 3; index += 1) {
        const progress = (elapsed * 0.055 + index / 3) % 1;
        context.strokeStyle = `rgba(46,158,255,${Math.sin(progress * Math.PI) * 0.06})`;
        context.lineWidth = 0.75;
        context.beginPath();
        context.arc(cx, cy, 10 + progress * maxRadius, 0, Math.PI * 2);
        context.stroke();
      }
    };
    const render = (time = 0) => {
      const delta = lastTime ? Math.min((time - lastTime) / 1000, 0.04) : 0;
      lastTime = time;
      elapsed += reducedMotion.matches ? 0 : delta;
      parallaxX += (targetParallaxX - parallaxX) * 0.06;
      parallaxY += (targetParallaxY - parallaxY) * 0.06;
      context.clearRect(0, 0, width, height);
      const cx = width * 0.5 + parallaxX;
      const cy = height * 0.47 + parallaxY;
      const focal = Math.min(width, height) * 0.92;
      drawAtmosphere(cx, cy);

      for (const star of stars) {
        if (!reducedMotion.matches) { star.previousZ = star.z; star.z -= 28 * delta; }
        if (star.z <= NEAR_PLANE) resetStar(star);
        const sx = cx + (star.x / star.z) * focal;
        const sy = cy + (star.y / star.z) * focal;
        const previousX = cx + (star.x / star.previousZ) * focal;
        const previousY = cy + (star.y / star.previousZ) * focal;
        if (sx < -90 || sx > width + 90 || sy < -90 || sy > height + 90) { resetStar(star); continue; }
        const proximity = 1 - Math.min(star.z / FAR_PLANE, 1);
        const radius = Math.min(2.1, star.size * (0.45 + proximity * 1.5));
        const alpha = star.alpha * (0.26 + proximity * 0.78);
        if (!star.dust && star.z < 30 && !reducedMotion.matches) {
          const tail = Math.min(1, (30 - star.z) / 22);
          context.strokeStyle = `rgba(140,210,255,${alpha * tail * 0.55})`;
          context.lineWidth = 0.55 + proximity * 0.45;
          context.beginPath(); context.moveTo(previousX, previousY); context.lineTo(sx, sy); context.stroke();
        }
        context.fillStyle = star.dust ? `rgba(46,158,255,${alpha * 0.28})` : `rgba(244,250,255,${alpha})`;
        context.beginPath(); context.arc(sx, sy, star.dust ? radius * 0.7 : radius, 0, Math.PI * 2); context.fill();
      }
      if (running) raf = requestAnimationFrame(render);
    };
    const stop = () => { running = false; cancelAnimationFrame(raf); };
    const start = () => {
      stop(); lastTime = 0;
      if (visible && !document.hidden && !reducedMotion.matches) { running = true; raf = requestAnimationFrame(render); }
      else render();
    };
    const onPointerMove = (event: PointerEvent) => {
      const bounds = canvas.getBoundingClientRect();
      targetParallaxX = Math.max(-22, Math.min(22, ((event.clientX - bounds.left) / width - 0.5) * 44));
      targetParallaxY = Math.max(-14, Math.min(14, ((event.clientY - bounds.top) / height - 0.5) * 28));
    };
    const onPointerLeave = () => { targetParallaxX = 0; targetParallaxY = 0; };
    const onVisibility = () => document.hidden ? stop() : start();
    const onMotionPreference = () => start();

    resize();
    const resizeObserver = new ResizeObserver(() => { resize(); if (!running) render(); });
    const intersectionObserver = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; if (visible) start(); else stop(); }, { threshold: 0.01 });
    resizeObserver.observe(canvas);
    intersectionObserver.observe(canvas);
    canvas.parentElement?.addEventListener("pointermove", onPointerMove as EventListener, { passive: true });
    canvas.parentElement?.addEventListener("pointerleave", onPointerLeave);
    document.addEventListener("visibilitychange", onVisibility);
    reducedMotion.addEventListener("change", onMotionPreference);
    start();
    return () => {
      stop(); resizeObserver.disconnect(); intersectionObserver.disconnect();
      canvas.parentElement?.removeEventListener("pointermove", onPointerMove as EventListener);
      canvas.parentElement?.removeEventListener("pointerleave", onPointerLeave);
      document.removeEventListener("visibilitychange", onVisibility);
      reducedMotion.removeEventListener("change", onMotionPreference);
    };
  }, []);

  return <canvas ref={ref} className={styles.stars} aria-hidden="true" />;
}
