"use client";

import { useRef, type ReactNode, type RefObject } from "react";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";

export interface ScrollRevealOptions {
  selector?: string;
  y?: number;
  scale?: number;
  stagger?: number;
  duration?: number;
  deps?: unknown[];
}

/**
 * Bulletproof viewport-aware GSAP reveal hook.
 * - Immediately reveals cards already in or above the viewport on mount/route transition
 * - Temporarily disables CSS transitions (`transition: "none"`) so Tailwind `transition-all` never fights GSAP ticks
 * - Clears inline transform/opacity/visibility/transition on completion so hover states & static offsets stay intact
 * - Hooks `ScrollTrigger.refresh` so fast scrolls or dynamic layout shifts never leave cards stuck hidden
 */
export function useScrollReveal(
  containerRef: RefObject<HTMLElement | null>,
  {
    selector = ".reveal-card",
    y = 24,
    scale = 0.97,
    stagger = 0.06,
    duration = 0.55,
    deps = [],
  }: ScrollRevealOptions = {},
) {
  useGSAP(
    () => {
      const root = containerRef.current;
      if (!root) return;

      const mm = gsap.matchMedia();

      mm.add(
        {
          noMotion: "(prefers-reduced-motion: no-preference)",
          reduceMotion: "(prefers-reduced-motion: reduce)",
        },
        (context) => {
          const { reduceMotion } = context.conditions ?? {};
          const items = gsap.utils.toArray<HTMLElement>(selector, root);
          if (items.length === 0) return;

          if (reduceMotion) {
            gsap.set(items, {
              autoAlpha: 1,
              clearProps: "transform,opacity,visibility,transition,willChange",
            });
            return;
          }

          const vh = window.innerHeight || 900;
          const aboveViewport: HTMLElement[] = [];
          const inViewport: HTMLElement[] = [];
          const belowViewport: HTMLElement[] = [];

          for (const el of items) {
            const rect = el.getBoundingClientRect();
            if (rect.bottom <= 0) {
              aboveViewport.push(el);
            } else if (rect.top < vh * 0.94) {
              inViewport.push(el);
            } else {
              belowViewport.push(el);
            }
          }

          if (aboveViewport.length > 0) {
            gsap.set(aboveViewport, {
              autoAlpha: 1,
              clearProps: "transform,opacity,visibility,transition,willChange",
            });
          }

          if (inViewport.length > 0) {
            gsap.fromTo(
              inViewport,
              {
                autoAlpha: 0,
                y: Math.min(18, y),
                scale: Math.max(0.985, scale),
                transition: "none",
                willChange: "transform, opacity",
              },
              {
                autoAlpha: 1,
                y: 0,
                scale: 1,
                stagger: Math.min(stagger, 0.06),
                duration: Math.min(duration, 0.5),
                ease: "power3.out",
                overwrite: "auto",
                clearProps: "transform,opacity,visibility,transition,willChange",
              },
            );
          }

          if (belowViewport.length === 0) return;

          const revealed = new WeakSet<Element>();
          const revealBatch = (batch: Element[]) => {
            const pending = batch.filter((el) => !revealed.has(el));
            if (pending.length === 0) return;
            for (const el of pending) revealed.add(el);

            gsap.to(pending, {
              autoAlpha: 1,
              y: 0,
              scale: 1,
              stagger,
              duration,
              ease: "power3.out",
              overwrite: true,
              clearProps: "transform,opacity,visibility,transition,willChange",
            });
          };

          gsap.set(belowViewport, {
            autoAlpha: 0,
            y,
            scale,
            transition: "none",
            willChange: "transform, opacity",
          });

          const triggers = ScrollTrigger.batch(belowViewport, {
            interval: 0.08,
            batchMax: 6,
            start: "top 93%",
            onEnter: revealBatch,
            onEnterBack: revealBatch,
          });

          const syncVisibleAfterRefresh = () => {
            const currentVh = window.innerHeight || 900;
            const visibleNow = belowViewport.filter(
              (el) =>
                !revealed.has(el) &&
                el.getBoundingClientRect().top < currentVh * 0.96,
            );
            if (visibleNow.length > 0) {
              revealBatch(visibleNow);
            }
          };

          ScrollTrigger.addEventListener("refresh", syncVisibleAfterRefresh);

          return () => {
            ScrollTrigger.removeEventListener(
              "refresh",
              syncVisibleAfterRefresh,
            );
            triggers.forEach((t) => t.kill());
          };
        },
      );

      return () => mm.revert();
    },
    { scope: containerRef, dependencies: deps },
  );
}

interface ScrollRevealContainerProps {
  children: ReactNode;
  className?: string;
  selector?: string;
  y?: number;
  scale?: number;
  stagger?: number;
  duration?: number;
}

export function ScrollRevealContainer({
  children,
  className,
  selector = ".reveal-card",
  y = 24,
  scale = 0.97,
  stagger = 0.06,
  duration = 0.55,
}: ScrollRevealContainerProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useScrollReveal(containerRef, {
    selector,
    y,
    scale,
    stagger,
    duration,
  });

  return (
    <div ref={containerRef} className={className}>
      {children}
    </div>
  );
}
