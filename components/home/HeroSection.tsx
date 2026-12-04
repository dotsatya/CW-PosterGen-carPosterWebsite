"use client";

import { useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  Sparkles,
  Printer,
  LayoutGrid,
  Package,
  ArrowRight,
  ChevronDown,
} from "lucide-react";
import { gsap, useGSAP } from "@/lib/gsap";
import { smoothScrollTo } from "@/components/motion/SmoothScroll";

export function HeroSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const artworkWrapRef = useRef<HTMLDivElement>(null);
  const artworkTiltRef = useRef<HTMLDivElement>(null);
  const glowRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      if (!sectionRef.current) return;

      const mm = gsap.matchMedia();

      mm.add(
        {
          isFinePointer: "(hover: hover) and (pointer: fine)",
          reduceMotion: "(prefers-reduced-motion: reduce)",
        },
        (context) => {
          const { isFinePointer, reduceMotion } = context.conditions ?? {};

          if (reduceMotion) {
            gsap.set(".hero-anim", { autoAlpha: 1, y: 0, scale: 1 });
            return;
          }

          // 1. Staggered Entrance Choreography
          const tl = gsap.timeline({ defaults: { ease: "power3.out" } });

          tl.from(".hero-badge", {
            autoAlpha: 0,
            y: 16,
            duration: 0.5,
          })
            .from(
              ".hero-title",
              {
                autoAlpha: 0,
                y: 28,
                duration: 0.75,
              },
              "-=0.3"
            )
            .from(
              ".hero-sub",
              {
                autoAlpha: 0,
                y: 20,
                duration: 0.65,
              },
              "-=0.45"
            )
            .from(
              ".hero-cta",
              {
                autoAlpha: 0,
                y: 16,
                scale: 0.96,
                duration: 0.55,
              },
              "-=0.4"
            )
            .from(
              artworkWrapRef.current,
              {
                autoAlpha: 0,
                scale: 0.9,
                y: 32,
                rotationY: -10,
                duration: 0.9,
                ease: "power3.out",
              },
              0.15
            )
            .from(
              ".hero-feature",
              {
                autoAlpha: 0,
                y: 22,
                stagger: 0.08,
                duration: 0.55,
              },
              "-=0.45"
            );

          // 2. Scroll-Scrubbed Parallax Depth on Exit
          if (artworkWrapRef.current) {
            gsap.to(artworkWrapRef.current, {
              y: -46,
              scale: 1.04,
              ease: "none",
              scrollTrigger: {
                trigger: sectionRef.current,
                start: "top top",
                end: "bottom top",
                scrub: true,
              },
            });
          }

          if (glowRef.current) {
            gsap.to(glowRef.current, {
              y: 80,
              scale: 1.15,
              ease: "none",
              scrollTrigger: {
                trigger: sectionRef.current,
                start: "top top",
                end: "bottom top",
                scrub: true,
              },
            });
          }

          // 3. Interactive 3D Pointer Tilt on Studio Artwork (Desktop / Fine Pointer Only)
          const tiltTarget = artworkTiltRef.current;
          const container = sectionRef.current;
          if (isFinePointer && tiltTarget && container) {
            const rotX = gsap.quickTo(tiltTarget, "rotationX", {
              duration: 0.45,
              ease: "power2.out",
            });
            const rotY = gsap.quickTo(tiltTarget, "rotationY", {
              duration: 0.45,
              ease: "power2.out",
            });

            const onPointerMove = (e: MouseEvent) => {
              const rect = container.getBoundingClientRect();
              const normX = (e.clientX - rect.left) / rect.width - 0.5;
              const normY = (e.clientY - rect.top) / rect.height - 0.5;
              rotY(normX * 10);
              rotX(-normY * 8);
            };

            const onPointerLeave = () => {
              rotX(0);
              rotY(0);
            };

            container.addEventListener("mousemove", onPointerMove);
            container.addEventListener("mouseleave", onPointerLeave);

            return () => {
              container.removeEventListener("mousemove", onPointerMove);
              container.removeEventListener("mouseleave", onPointerLeave);
            };
          }
        }
      );

      return () => mm.revert();
    },
    { scope: sectionRef }
  );

  const scrollToSequence = () => {
    const target = document.getElementById("photo-to-frame");
    if (target) {
      smoothScrollTo(target, { duration: 0.85 });
    }
  };

  return (
    <section
      ref={sectionRef}
      id="hero"
      className="relative overflow-hidden bg-bg-primary pt-6 pb-6 sm:pt-8 sm:pb-8 lg:pt-10 lg:pb-10 border-b border-white/[0.06]"
    >
      {/* Cinematic Studio Lighting Ambience */}
      <div
        ref={glowRef}
        className="pointer-events-none absolute -top-40 right-0 h-[600px] w-[600px] rounded-full bg-gradient-to-br from-red-600/12 via-amber-500/5 to-transparent blur-3xl"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute top-1/4 right-1/4 h-[400px] w-[500px] rounded-full bg-white/[0.02] blur-3xl"
        aria-hidden="true"
      />

      {/* Main Content: Left Copy + Right 3D Leaning Posters (Mobile: Picture first, then Copy) */}
      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-12 w-full">
        <div className="grid grid-cols-1 items-center gap-6 sm:gap-8 lg:grid-cols-12 lg:gap-8">
          {/* Left Column: Heading, Subheading & CTAs (order-2 on mobile, order-1 on desktop) */}
          <div className="order-2 lg:order-1 lg:col-span-6 xl:col-span-6 space-y-3.5 sm:space-y-6 lg:pr-4">
            <div className="hero-badge hero-anim inline-flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-brand animate-pulse" />
              <span className="text-[10px] sm:text-xs font-semibold tracking-[0.2em] sm:tracking-[0.25em] uppercase text-brand font-mono">
                AI-POWERED CAR POSTERS
              </span>
            </div>

            <h1 className="hero-title hero-anim text-3xl sm:text-5xl lg:text-7xl font-bold tracking-wide text-white leading-[1.08] sm:leading-[1.05]">
              Turn Your Car Into <br className="hidden sm:inline" />
              <span>A Premium Poster</span>
            </h1>

            <p className="hero-sub hero-anim text-xs sm:text-base lg:text-lg leading-relaxed text-neutral-400 max-w-xl">
              Upload your car photo, choose a design, and get stunning,
              print-ready automotive posters powered by AI.
            </p>

            <div className="hero-cta hero-anim pt-1 sm:pt-3 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 sm:gap-3.5">
              <Link
                href="/templates"
                className="group inline-flex items-center justify-center gap-2 rounded-md bg-brand hover:bg-brand-hover px-6 py-3 text-xs sm:text-sm font-bold text-white shadow-sm shadow-brand/30 hover:shadow-brand/50 transition-all cursor-pointer hover:scale-[1.01] active:scale-[0.98]"
              >
                <span>CHOOSE TEMPLATES</span>
                <ArrowRight className="h-3.5 w-3.5 sm:h-4 sm:w-4 transition-transform duration-300 group-hover:translate-x-1" />
              </Link>

              <button
                type="button"
                onClick={scrollToSequence}
                className="group inline-flex items-center justify-center gap-2 rounded-md border border-white/15 bg-white/[0.04] hover:bg-white/10 px-5 py-3 text-xs sm:text-sm font-semibold text-neutral-200 hover:text-white transition-all cursor-pointer"
              >
                <span>EXPLORE IN 3D</span>
                <ChevronDown className="h-4 w-4 text-brand transition-transform duration-300 group-hover:translate-y-0.5" />
              </button>
            </div>
          </div>

          {/* Right Column: 3D Leaning Framed Posters Studio Visual (order-1 on mobile, order-2 on desktop) */}
          <div
            className="order-1 lg:order-2 lg:col-span-6 xl:col-span-6 flex justify-center lg:justify-end w-full"
            style={{ perspective: "1200px" }}
          >
            <div
              ref={artworkWrapRef}
              className="hero-anim relative w-full max-w-[330px] xs:max-w-[380px] sm:max-w-[460px] md:max-w-[490px] lg:max-w-[440px] xl:max-w-[480px] 2xl:max-w-[530px] aspect-[1465/1073]"
              style={{ transformStyle: "preserve-3d" }}
            >
              <div
                ref={artworkTiltRef}
                className="group relative h-full w-full"
                style={{ transformStyle: "preserve-3d", willChange: "transform" }}
              >
                <Image
                  src="/hero.png"
                  alt="AI-Powered Porsche 911 GT3 RS Leaning Framed Gallery Posters"
                  fill
                  priority
                  sizes="(max-width: 640px) 92vw, (max-width: 1024px) 460px, (max-width: 1280px) 440px, 480px"
                  className="object-contain object-center transition-transform duration-700 group-hover:scale-[1.02]"
                />

                {/* Subtle Atelier Spec Badge */}
                <div className="absolute top-2.5 right-2.5 sm:top-4 sm:right-4 flex items-center gap-1.5 sm:gap-2 rounded-full border border-white/10 bg-black/60 px-2.5 py-0.5 sm:px-3 sm:py-1 backdrop-blur-md">
                  <span className="h-1.5 w-1.5 rounded-full bg-brand animate-pulse" />
                  <span className="text-[9px] sm:text-[10px] font-semibold tracking-wider uppercase text-neutral-300">
                    Museum Acrylic Frame · 300 DPI
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Features / Value Proposition Bar */}
      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-12 w-full mt-6 sm:mt-8 lg:mt-10 pt-4 sm:pt-6 border-t border-white/[0.08]">
        <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6 lg:gap-8">
          <div className="hero-feature hero-anim flex items-start gap-2.5 sm:gap-4">
            <div className="flex h-8 w-8 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-lg sm:rounded-xl border border-brand/30 bg-brand/10 text-brand">
              <Sparkles className="h-4 w-4 sm:h-5 sm:w-5" />
            </div>
            <div>
              <h3 className="font-sans normal-case text-xs sm:text-sm font-bold text-white tracking-wide">
                AI-Generated Designs
              </h3>
              <p className="mt-0.5 text-[11px] sm:text-xs text-neutral-400">
                Unique posters from your car photo
              </p>
            </div>
          </div>

          <div className="hero-feature hero-anim flex items-start gap-2.5 sm:gap-4">
            <div className="flex h-8 w-8 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-lg sm:rounded-xl border border-brand/30 bg-brand/10 text-brand">
              <Printer className="h-4 w-4 sm:h-5 sm:w-5" />
            </div>
            <div>
              <h3 className="font-sans normal-case text-xs sm:text-sm font-bold text-white tracking-wide">
                Print-Ready Quality
              </h3>
              <p className="mt-0.5 text-[11px] sm:text-xs text-neutral-400">
                High-resolution, up to 300 DPI
              </p>
            </div>
          </div>

          <div className="hero-feature hero-anim flex items-start gap-2.5 sm:gap-4">
            <div className="flex h-8 w-8 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-lg sm:rounded-xl border border-brand/30 bg-brand/10 text-brand">
              <LayoutGrid className="h-4 w-4 sm:h-5 sm:w-5" />
            </div>
            <div>
              <h3 className="font-sans normal-case text-xs sm:text-sm font-bold text-white tracking-wide">
                Premium Templates
              </h3>
              <p className="mt-0.5 text-[11px] sm:text-xs text-neutral-400">
                Curated designs for enthusiasts
              </p>
            </div>
          </div>

          <div className="hero-feature hero-anim flex items-start gap-2.5 sm:gap-4">
            <div className="flex h-8 w-8 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-lg sm:rounded-xl border border-brand/30 bg-brand/10 text-brand">
              <Package className="h-4 w-4 sm:h-5 sm:w-5" />
            </div>
            <div>
              <h3 className="font-sans normal-case text-xs sm:text-sm font-bold text-white tracking-wide">
                US Express Shipping
              </h3>
              <p className="mt-0.5 text-[11px] sm:text-xs text-neutral-400">
                Delivered direct to your door
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
