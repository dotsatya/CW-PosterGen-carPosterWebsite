"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import Lenis from "lenis";
import { gsap, ScrollTrigger } from "@/lib/gsap";

let activeLenis: Lenis | null = null;

/**
 * Smoothly scrolls using the active Lenis instance (preventing GSAP ScrollToPlugin
 * from fighting Lenis's RAF loop), falling back cleanly when reduced motion is enabled.
 */
export function smoothScrollTo(
  target: number | string | HTMLElement,
  options: { offset?: number; duration?: number; immediate?: boolean } = {},
) {
  if (typeof window === "undefined") return;
  const { offset = 0, duration = 0.9, immediate = false } = options;

  if (activeLenis) {
    activeLenis.scrollTo(target, {
      offset,
      duration: immediate ? 0 : duration,
      immediate,
    });
    return;
  }

  let top = 0;
  if (typeof target === "number") {
    top = target + offset;
  } else if (typeof target === "string") {
    const el = document.querySelector<HTMLElement>(target);
    if (!el) return;
    top = el.getBoundingClientRect().top + window.scrollY + offset;
  } else {
    top = target.getBoundingClientRect().top + window.scrollY + offset;
  }

  window.scrollTo({
    top: Math.max(0, top),
    behavior: immediate ? "auto" : "smooth",
  });
}

export function SmoothScroll({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const lenisRef = useRef<Lenis | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    if (prefersReducedMotion) return;

    const lenis = new Lenis({
      lerp: 0.14,
      smoothWheel: true,
      wheelMultiplier: 1.05,
      touchMultiplier: 1.25,
      prevent: (node) => {
        if (document.body.style.overflow === "hidden") return true;
        let cur: HTMLElement | null = node instanceof HTMLElement ? node : null;
        while (cur && cur !== document.body && cur !== document.documentElement) {
          if (cur.hasAttribute("data-lenis-prevent")) return true;
          const style = window.getComputedStyle(cur);
          const overflowY = style.overflowY;
          if (
            (overflowY === "auto" || overflowY === "scroll") &&
            cur.tagName !== "MAIN" &&
            cur.scrollHeight > cur.clientHeight + 2
          ) {
            return true;
          }
          cur = cur.parentElement;
        }
        return false;
      },
    });

    lenisRef.current = lenis;
    activeLenis = lenis;

    lenis.on("scroll", () => {
      ScrollTrigger.update();
    });

    const onScrollTriggerRefresh = () => {
      lenis.resize();
    };
    ScrollTrigger.addEventListener("refresh", onScrollTriggerRefresh);

    const tick = (time: number) => {
      lenis.raf(time * 1000);
    };

    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    return () => {
      ScrollTrigger.removeEventListener("refresh", onScrollTriggerRefresh);
      gsap.ticker.remove(tick);
      lenis.destroy();
      lenisRef.current = null;
      activeLenis = null;
    };
  }, []);

  // Scroll to top cleanly & recalculate Lenis + ScrollTrigger bounds on route changes
  useEffect(() => {
    if (lenisRef.current) {
      lenisRef.current.scrollTo(0, { immediate: true, force: true });
      lenisRef.current.resize();
    } else if (typeof window !== "undefined") {
      window.scrollTo(0, 0);
    }

    const timer = setTimeout(() => {
      lenisRef.current?.resize();
      ScrollTrigger.refresh();
    }, 140);

    return () => clearTimeout(timer);
  }, [pathname]);

  return <>{children}</>;
}
