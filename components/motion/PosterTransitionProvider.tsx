"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  type ReactNode,
} from "react";

export interface SourceRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface StartTransitionPayload {
  slug: string;
  image: string;
  name: string;
  sourceRect?: SourceRect;
  fromGallery?: boolean;
}

interface ActiveTransition {
  slug: string;
  fromGallery: boolean;
  flyerEl: HTMLDivElement | null;
  backdropEl: HTMLDivElement | null;
  safetyTimer: number | null;
  createdAt: number;
}

interface PosterTransitionContextValue {
  startPosterTransition: (payload: StartTransitionPayload) => void;
  consumePosterTransition: (
    slug: string,
    posterEl: HTMLElement | null,
    detailsEl: HTMLElement | null,
  ) => { matched: boolean; fromGallery: boolean };
}

const PosterTransitionContext = createContext<PosterTransitionContextValue>({
  startPosterTransition: () => {},
  consumePosterTransition: () => ({ matched: false, fromGallery: false }),
});

export const GALLERY_LAST_SLUG_KEY = "poster_gen_gallery_last_slug";
export const FROM_GALLERY_FLAG_KEY = "poster_gen_from_gallery";

function prefersReducedMotion(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function PosterTransitionProvider({
  children,
}: {
  children: ReactNode;
}) {
  const activeRef = useRef<ActiveTransition | null>(null);

  const cleanupActive = useCallback(() => {
    const cur = activeRef.current;
    if (!cur) return;
    if (cur.safetyTimer !== null) {
      window.clearTimeout(cur.safetyTimer);
    }
    cur.flyerEl?.remove();
    cur.backdropEl?.remove();
    activeRef.current = null;
  }, []);

  useEffect(() => {
    return () => cleanupActive();
  }, [cleanupActive]);

  const startPosterTransition = useCallback(
    ({
      slug,
      image,
      name,
      sourceRect,
      fromGallery = false,
    }: StartTransitionPayload) => {
      if (typeof window === "undefined") return;

      // Remember camera focus target when navigating out of 3D Gallery
      try {
        if (fromGallery) {
          sessionStorage.setItem(GALLERY_LAST_SLUG_KEY, slug);
          sessionStorage.setItem(FROM_GALLERY_FLAG_KEY, "1");
        } else {
          sessionStorage.removeItem(FROM_GALLERY_FLAG_KEY);
        }
      } catch {
        // ignore storage errors
      }

      cleanupActive();

      if (!sourceRect || sourceRect.width <= 0 || prefersReducedMotion()) {
        activeRef.current = {
          slug,
          fromGallery,
          flyerEl: null,
          backdropEl: null,
          safetyTimer: null,
          createdAt: performance.now(),
        };
        return;
      }

      // Soft dark transition backdrop covering only below header area cleanly
      const backdropEl = document.createElement("div");
      backdropEl.style.position = "fixed";
      backdropEl.style.inset = "0";
      backdropEl.style.zIndex = "44";
      backdropEl.style.background = "#0A0B0E";
      backdropEl.style.pointerEvents = "none";
      backdropEl.style.opacity = "0";
      document.body.appendChild(backdropEl);
      backdropEl.animate([{ opacity: 0 }, { opacity: 1 }], {
        duration: 190,
        easing: "ease-out",
        fill: "forwards",
      });

      // Fixed WAAPI poster card matching the clicked artwork rect
      const flyerEl = document.createElement("div");
      flyerEl.style.position = "fixed";
      flyerEl.style.left = `${sourceRect.left}px`;
      flyerEl.style.top = `${sourceRect.top}px`;
      flyerEl.style.width = `${sourceRect.width}px`;
      flyerEl.style.height = `${sourceRect.height}px`;
      flyerEl.style.zIndex = "55";
      flyerEl.style.borderRadius = "12px";
      flyerEl.style.overflow = "hidden";
      flyerEl.style.boxShadow = "0 24px 70px rgba(0,0,0,0.9)";
      flyerEl.style.border = "1px solid rgba(255,255,255,0.16)";
      flyerEl.style.pointerEvents = "none";
      flyerEl.style.transformOrigin = "top left";
      flyerEl.style.willChange = "transform";

      const img = document.createElement("img");
      img.src = image;
      img.alt = name;
      img.style.width = "100%";
      img.style.height = "100%";
      img.style.objectFit = "cover";
      flyerEl.appendChild(img);
      document.body.appendChild(flyerEl);

      // Subtle immediate lift while Next.js swaps the route
      flyerEl.animate(
        [
          { transform: "scale(1)" },
          { transform: "scale(1.035)" },
        ],
        {
          duration: 180,
          easing: "cubic-bezier(0.22, 1, 0.36, 1)",
          fill: "forwards",
        },
      );

      // Safety fallback cleanup in case navigation is aborted
      const safetyTimer = window.setTimeout(() => {
        if (backdropEl.parentNode) {
          backdropEl.animate([{ opacity: 1 }, { opacity: 0 }], {
            duration: 200,
            fill: "forwards",
          }).onfinish = () => cleanupActive();
        } else {
          cleanupActive();
        }
      }, 2000);

      activeRef.current = {
        slug,
        fromGallery,
        flyerEl,
        backdropEl,
        safetyTimer,
        createdAt: performance.now(),
      };
    },
    [cleanupActive],
  );

  const consumePosterTransition = useCallback(
    (
      slug: string,
      posterEl: HTMLElement | null,
      detailsEl: HTMLElement | null,
    ) => {
      const cur = activeRef.current;
      let storedFromGallery = false;
      try {
        storedFromGallery =
          sessionStorage.getItem(FROM_GALLERY_FLAG_KEY) === "1";
      } catch {
        // ignore
      }

      if (!cur || cur.slug !== slug || performance.now() - cur.createdAt > 2500) {
        cleanupActive();
        return { matched: false, fromGallery: storedFromGallery };
      }

      const fromGallery = cur.fromGallery || storedFromGallery;
      const { flyerEl, backdropEl, safetyTimer } = cur;
      if (safetyTimer !== null) {
        window.clearTimeout(safetyTimer);
      }
      activeRef.current = null;

      if (!flyerEl || !posterEl || prefersReducedMotion()) {
        flyerEl?.remove();
        backdropEl?.remove();
        return { matched: true, fromGallery };
      }

      // Hide destination elements synchronously before paint so flyer lands cleanly
      posterEl.style.opacity = "0";
      if (detailsEl) {
        detailsEl.style.opacity = "0";
        detailsEl.style.transform = "translateY(14px)";
      }

      // Wait 1 RAF so the route layout & bounding rect are finalized
      requestAnimationFrame(() => {
        const currentRect = flyerEl.getBoundingClientRect();
        const targetBox = posterEl.getBoundingClientRect();

        if (!targetBox || targetBox.width === 0 || currentRect.width === 0) {
          posterEl.style.opacity = "1";
          if (detailsEl) {
            detailsEl.style.opacity = "1";
            detailsEl.style.transform = "";
          }
          flyerEl.remove();
          backdropEl?.remove();
          return;
        }

        // Re-anchor flyer cleanly at its visual viewport rect before flying to targetBox
        flyerEl.getAnimations().forEach((a) => a.cancel());
        flyerEl.style.left = `${currentRect.left}px`;
        flyerEl.style.top = `${currentRect.top}px`;
        flyerEl.style.width = `${currentRect.width}px`;
        flyerEl.style.height = `${currentRect.height}px`;
        flyerEl.style.transform = "none";

        const dx = targetBox.left - currentRect.left;
        const dy = targetBox.top - currentRect.top;
        const sx = targetBox.width / currentRect.width;
        const sy = targetBox.height / currentRect.height;

        const flight = flyerEl.animate(
          [
            { transform: "translate(0px, 0px) scale(1, 1)" },
            { transform: `translate(${dx}px, ${dy}px) scale(${sx}, ${sy})` },
          ],
          {
            duration: 380,
            easing: "cubic-bezier(0.22, 1, 0.36, 1)",
            fill: "forwards",
          },
        );

        // Reveal right column smoothly right as poster touches down
        if (detailsEl) {
          detailsEl.animate(
            [
              { opacity: 0, transform: "translateY(14px)" },
              { opacity: 1, transform: "translateY(0px)" },
            ],
            {
              duration: 320,
              delay: 140,
              easing: "cubic-bezier(0.22, 1, 0.36, 1)",
              fill: "forwards",
            },
          ).onfinish = () => {
            detailsEl.style.opacity = "";
            detailsEl.style.transform = "";
          };
        }

        if (backdropEl) {
          backdropEl.animate([{ opacity: 1 }, { opacity: 0 }], {
            duration: 240,
            delay: 120,
            easing: "ease-out",
            fill: "forwards",
          }).onfinish = () => {
            backdropEl.remove();
          };
        }

        flight.onfinish = () => {
          posterEl.style.opacity = "1";
          flyerEl.remove();
        };
      });

      return { matched: true, fromGallery };
    },
    [cleanupActive],
  );

  return (
    <PosterTransitionContext.Provider
      value={{ startPosterTransition, consumePosterTransition }}
    >
      {children}
    </PosterTransitionContext.Provider>
  );
}

export function usePosterTransition() {
  return useContext(PosterTransitionContext);
}
