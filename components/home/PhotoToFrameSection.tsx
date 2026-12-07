"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  Camera,
  CheckCircle2,
  Frame,
  Layers,
  Package,
  Sparkles,
} from "lucide-react";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";
import { smoothScrollTo } from "@/components/motion/SmoothScroll";

const STAGES = [
  { id: 0, code: "01", label: "Phone Photo", shortLabel: "Photo" },
  { id: 1, code: "02", label: "AI Poster", shortLabel: "AI Poster" },
  { id: 2, code: "03", label: "Framed Deliverable", shortLabel: "Framed" },
] as const;

const DELIVERABLES = [
  {
    icon: Layers,
    title: "300 DPI Archival Giclée Print",
    detail: "250–300 GSM museum matte paper · 100+ year pigment permanence",
  },
  {
    icon: Frame,
    title: "Beveled Gallery Frame & Cotton Mat",
    detail: "Matte obsidian anodized molding with anti-glare acrylic glazing",
  },
  {
    icon: Package,
    title: "Ready-to-Hang Global Courier",
    detail: "Hanging hardware installed, armored crating & tracked delivery",
  },
] as const;

export function PhotoToFrameSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const triggerRef = useRef<HTMLDivElement>(null);
  const laneRef = useRef<HTMLDivElement>(null);

  const textLaneRef = useRef<HTMLDivElement>(null);
  const visualLaneRef = useRef<HTMLDivElement>(null);

  const step1Ref = useRef<HTMLDivElement>(null);
  const step2Ref = useRef<HTMLDivElement>(null);
  const step3Ref = useRef<HTMLDivElement>(null);

  const artworkInnerRef = useRef<HTMLDivElement>(null);
  const aiPosterLayerRef = useRef<HTMLDivElement>(null);
  const scanBeamRef = useRef<HTMLDivElement>(null);
  const cameraOverlayRef = useRef<HTMLDivElement>(null);
  const posterReadyBadgeRef = useRef<HTMLDivElement>(null);

  const matBackingRef = useRef<HTMLDivElement>(null);
  const frameBezelRef = useRef<HTMLDivElement>(null);
  const framePlaqueRef = useRef<HTMLDivElement>(null);
  const glassSheenRef = useRef<HTMLDivElement>(null);

  const ambientGlowRef = useRef<HTMLDivElement>(null);
  const progressBarRef = useRef<HTMLDivElement>(null);

  const scrollTriggerRef = useRef<ScrollTrigger | null>(null);
  const activeStepRef = useRef<number>(0);
  const [activeStep, setActiveStep] = useState<number>(0);

  const applyStaticStep = (idx: number) => {
    const isPoster = idx >= 1;
    const isFramed = idx === 2;

    if (step1Ref.current) {
      gsap.set(step1Ref.current, {
        autoAlpha: idx === 0 ? 1 : 0,
        pointerEvents: idx === 0 ? "auto" : "none",
      });
    }
    if (step2Ref.current) {
      gsap.set(step2Ref.current, {
        autoAlpha: idx === 1 ? 1 : 0,
        pointerEvents: idx === 1 ? "auto" : "none",
      });
    }
    if (step3Ref.current) {
      gsap.set(step3Ref.current, {
        autoAlpha: idx === 2 ? 1 : 0,
        pointerEvents: idx === 2 ? "auto" : "none",
      });
    }

    if (aiPosterLayerRef.current) {
      gsap.set(aiPosterLayerRef.current, {
        clipPath: isPoster ? "inset(0 0 0% 0)" : "inset(0 0 100% 0)",
      });
    }
    if (cameraOverlayRef.current) {
      gsap.set(cameraOverlayRef.current, { autoAlpha: idx === 0 ? 1 : 0 });
    }
    if (posterReadyBadgeRef.current) {
      gsap.set(posterReadyBadgeRef.current, { autoAlpha: idx === 1 ? 1 : 0 });
    }
    if (artworkInnerRef.current) {
      gsap.set(artworkInnerRef.current, {
        scale: isFramed ? 0.805 : 1,
        borderRadius: isFramed ? "2px" : "14px",
      });
    }
    if (matBackingRef.current) {
      gsap.set(matBackingRef.current, {
        autoAlpha: isFramed ? 1 : 0,
        scale: isFramed ? 1 : 1.08,
      });
    }
    if (frameBezelRef.current) {
      gsap.set(frameBezelRef.current, {
        autoAlpha: isFramed ? 1 : 0,
        scale: isFramed ? 1 : 1.14,
      });
    }
    if (framePlaqueRef.current) {
      gsap.set(framePlaqueRef.current, {
        autoAlpha: isFramed ? 1 : 0,
        y: isFramed ? 0 : 8,
      });
    }

    const isDesktop =
      typeof window !== "undefined" &&
      window.matchMedia("(min-width: 768px)").matches;
    if (
      isDesktop &&
      laneRef.current &&
      textLaneRef.current &&
      visualLaneRef.current
    ) {
      const laneW = laneRef.current.clientWidth;
      const textW = textLaneRef.current.offsetWidth;
      const visualW = visualLaneRef.current.offsetWidth;
      gsap.set(textLaneRef.current, {
        x: idx === 1 ? Math.max(0, laneW - textW) : 0,
      });
      gsap.set(visualLaneRef.current, {
        x: idx === 1 ? -Math.max(0, laneW - visualW) : 0,
        rotationY: idx === 1 ? 4 : -4,
      });
    }
  };

  useGSAP(
    () => {
      if (!triggerRef.current || !laneRef.current) return;

      const mm = gsap.matchMedia();

      mm.add(
        {
          isDesktop: "(min-width: 768px)",
          isMobile: "(max-width: 767px)",
          reduceMotion: "(prefers-reduced-motion: reduce)",
        },
        (context) => {
          const { isDesktop, reduceMotion } = context.conditions ?? {};

          if (reduceMotion) {
            applyStaticStep(activeStepRef.current);
            return;
          }

          // Responsive horizontal travel distances on desktop:
          // textLane starts at md:left-0 (x=0 is LEFT), visualLane starts at md:right-0 (x=0 is RIGHT)
          const getTextRightX = () => {
            if (!isDesktop || !laneRef.current || !textLaneRef.current) return 0;
            return Math.max(
              0,
              laneRef.current.clientWidth - textLaneRef.current.offsetWidth,
            );
          };

          const getVisualLeftX = () => {
            if (!isDesktop || !laneRef.current || !visualLaneRef.current) return 0;
            return -Math.max(
              0,
              laneRef.current.clientWidth - visualLaneRef.current.offsetWidth,
            );
          };

          // Initial Stage 1 State
          gsap.set(textLaneRef.current, { x: 0 });
          gsap.set(visualLaneRef.current, {
            x: 0,
            rotationY: isDesktop ? -4 : 0,
            scale: 1,
          });
          gsap.set(step1Ref.current, {
            autoAlpha: 1,
            y: 0,
            pointerEvents: "auto",
          });
          gsap.set([step2Ref.current, step3Ref.current], {
            autoAlpha: 0,
            y: 22,
            pointerEvents: "none",
          });
          gsap.set(aiPosterLayerRef.current, {
            clipPath: "inset(0 0 100% 0)",
          });
          gsap.set(scanBeamRef.current, { top: "0%", autoAlpha: 0 });
          gsap.set(cameraOverlayRef.current, { autoAlpha: 1 });
          gsap.set(posterReadyBadgeRef.current, { autoAlpha: 0 });
          gsap.set(artworkInnerRef.current, {
            scale: 1,
            borderRadius: "14px",
          });
          gsap.set(matBackingRef.current, { autoAlpha: 0, scale: 1.08 });
          gsap.set(frameBezelRef.current, { autoAlpha: 0, scale: 1.14 });
          gsap.set(framePlaqueRef.current, { autoAlpha: 0, y: 8 });
          gsap.set(glassSheenRef.current, { xPercent: -130, autoAlpha: 0 });
          gsap.set(progressBarRef.current, { scaleX: 0 });

          const tl = gsap.timeline({
            defaults: { ease: "power2.inOut" },
            scrollTrigger: {
              trigger: triggerRef.current,
              start: "top top",
              end: isDesktop ? "+=1450" : "+=860",
              pin: true,
              scrub: true,
              anticipatePin: 1,
              invalidateOnRefresh: true,
              onUpdate: (self) => {
                scrollTriggerRef.current = self;
                const p = self.progress;
                if (progressBarRef.current) {
                  gsap.set(progressBarRef.current, { scaleX: p });
                }
                const nextStep = p < 0.3 ? 0 : p < 0.68 ? 1 : 2;
                if (nextStep !== activeStepRef.current) {
                  activeStepRef.current = nextStep;
                  setActiveStep(nextStep);
                }
              },
            },
          });

          scrollTriggerRef.current = tl.scrollTrigger ?? null;

          // Beat 1 Dwell (0.0 -> 0.25)
          tl.to({}, { duration: 0.25 }, 0);

          // Beat 1 -> Beat 2: AI Laser Transform + Horizontal Swap (0.25 -> 1.55)
          tl.to(scanBeamRef.current, { autoAlpha: 1, duration: 0.12 }, 0.25)
            .to(
              scanBeamRef.current,
              { top: "100%", duration: 0.78, ease: "none" },
              0.28,
            )
            .to(
              aiPosterLayerRef.current,
              {
                clipPath: "inset(0 0 0% 0)",
                duration: 0.78,
                ease: "none",
              },
              0.28,
            )
            .to(cameraOverlayRef.current, { autoAlpha: 0, duration: 0.25 }, 0.36)
            .to(scanBeamRef.current, { autoAlpha: 0, duration: 0.14 }, 1.02)
            .to(
              posterReadyBadgeRef.current,
              { autoAlpha: 1, duration: 0.28 },
              0.92,
            );

          tl.to(
            step1Ref.current,
            {
              autoAlpha: 0,
              y: -18,
              pointerEvents: "none",
              duration: 0.35,
            },
            0.52,
          );

          if (isDesktop) {
            tl.to(
              visualLaneRef.current,
              {
                x: getVisualLeftX,
                rotationY: 4,
                duration: 1.0,
                ease: "power2.inOut",
              },
              0.55,
            ).to(
              textLaneRef.current,
              {
                x: getTextRightX,
                duration: 1.0,
                ease: "power2.inOut",
              },
              0.55,
            );
          } else {
            // Subtle tactile pulse on smartphone while laser reveals AI poster
            tl.to(
              visualLaneRef.current,
              { scale: 0.96, duration: 0.4, ease: "power2.inOut" },
              0.55,
            ).to(
              visualLaneRef.current,
              { scale: 1, duration: 0.45, ease: "power2.out" },
              0.95,
            );
          }

          if (ambientGlowRef.current) {
            tl.to(
              ambientGlowRef.current,
              {
                xPercent: isDesktop ? -32 : 0,
                scale: 1.08,
                duration: 1.0,
              },
              0.55,
            );
          }

          tl.to(
            step2Ref.current,
            {
              autoAlpha: 1,
              y: 0,
              pointerEvents: "auto",
              duration: 0.45,
              ease: "power2.out",
            },
            1.1,
          );

          // Beat 2 Dwell (1.55 -> 2.05)
          tl.to({}, { duration: 0.5 }, 1.55);

          // Beat 2 -> Beat 3: Return to Right + Paste Into Physical Museum Frame (2.05 -> 3.45)
          tl.to(
            step2Ref.current,
            {
              autoAlpha: 0,
              y: -18,
              pointerEvents: "none",
              duration: 0.35,
            },
            2.05,
          ).to(
            posterReadyBadgeRef.current,
            { autoAlpha: 0, duration: 0.24 },
            2.12,
          );

          if (isDesktop) {
            tl.to(
              visualLaneRef.current,
              {
                x: 0,
                rotationY: -4,
                duration: 1.0,
                ease: "power2.inOut",
              },
              2.1,
            ).to(
              textLaneRef.current,
              {
                x: 0,
                duration: 1.0,
                ease: "power2.inOut",
              },
              2.1,
            );
          } else {
            tl.to(
              visualLaneRef.current,
              { scale: 0.97, duration: 0.35, ease: "power2.inOut" },
              2.15,
            ).to(
              visualLaneRef.current,
              { scale: 1, duration: 0.4, ease: "power2.out" },
              2.5,
            );
          }

          if (ambientGlowRef.current) {
            tl.to(
              ambientGlowRef.current,
              {
                xPercent: 0,
                scale: 1,
                duration: 1.0,
              },
              2.1,
            );
          }

          tl.to(
            step3Ref.current,
            {
              autoAlpha: 1,
              y: 0,
              pointerEvents: "auto",
              duration: 0.5,
              ease: "power2.out",
            },
            2.65,
          );

          // Mount poster neatly inside archival cotton mat + matte obsidian frame on RIGHT
          tl.to(
            artworkInnerRef.current,
            {
              scale: 0.805,
              borderRadius: "2px",
              duration: 0.65,
              ease: "power3.out",
            },
            2.72,
          )
            .to(
              matBackingRef.current,
              {
                autoAlpha: 1,
                scale: 1,
                duration: 0.6,
                ease: "power3.out",
              },
              2.72,
            )
            .to(
              frameBezelRef.current,
              {
                autoAlpha: 1,
                scale: 1,
                duration: 0.62,
                ease: "power3.out",
              },
              2.78,
            )
            .to(
              framePlaqueRef.current,
              {
                autoAlpha: 1,
                y: 0,
                duration: 0.4,
                ease: "power2.out",
              },
              3.05,
            )
            .fromTo(
              glassSheenRef.current,
              { xPercent: -130, autoAlpha: 0 },
              {
                xPercent: 130,
                autoAlpha: 0.9,
                duration: 0.65,
                ease: "power2.inOut",
              },
              3.05,
            )
            .to(
              glassSheenRef.current,
              { autoAlpha: 0, duration: 0.2 },
              3.55,
            );

          // Beat 3 Final Dwell (3.55 -> 4.0)
          tl.to({}, { duration: 0.45 }, 3.55);

          return () => {
            scrollTriggerRef.current = null;
          };
        },
      );

      return () => mm.revert();
    },
    { scope: sectionRef },
  );

  const jumpToStage = (idx: number) => {
    const st = scrollTriggerRef.current;
    if (st) {
      const targetProgress = idx === 0 ? 0.02 : idx === 1 ? 0.46 : 0.92;
      const targetScroll = st.start + (st.end - st.start) * targetProgress;
      smoothScrollTo(targetScroll, { duration: 0.85 });
    } else {
      activeStepRef.current = idx;
      setActiveStep(idx);
      applyStaticStep(idx);
    }
  };

  return (
    <section
      ref={sectionRef}
      id="photo-to-frame"
      className="relative border-b border-white/[0.06] bg-[#07080a] overflow-x-clip"
    >
      <div
        ref={triggerRef}
        style={{ touchAction: "pan-y" }}
        className="relative h-[100dvh] md:h-screen min-h-[560px] md:min-h-[620px] w-full overflow-hidden flex flex-col justify-between pt-[70px] sm:pt-20 pb-[74px] md:pb-8"
      >
        {/* Dynamic Studio Ambience */}
        <div
          ref={ambientGlowRef}
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-1/2 md:left-auto md:right-[8%] -translate-x-1/2 md:translate-x-0 -translate-y-1/2 h-[320px] w-[320px] sm:h-[460px] sm:w-[460px] md:h-[540px] md:w-[540px] rounded-full bg-gradient-to-br from-brand/15 via-amber-500/8 to-transparent blur-3xl"
        />

        {/* Top Stage Indicator Bar */}
        <div className="relative z-30 mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-12 pt-0.5 sm:pt-1 shrink-0">
          <div className="flex items-center justify-between gap-3">
            <div className="grid grid-cols-3 w-full sm:w-auto sm:inline-flex items-center gap-1 sm:gap-2 p-1 rounded-xl bg-white/[0.03] border border-white/[0.08] backdrop-blur-md">
              {STAGES.map((stage) => {
                const isActive = activeStep === stage.id;
                return (
                  <button
                    key={stage.id}
                    type="button"
                    onClick={() => jumpToStage(stage.id)}
                    className={`flex items-center justify-center gap-1 sm:gap-1.5 px-2 sm:px-3.5 py-1.5 rounded-lg text-[10px] sm:text-xs font-mono transition-colors cursor-pointer ${
                      isActive
                        ? "bg-brand text-white font-semibold shadow-sm shadow-brand/30"
                        : "text-neutral-400 hover:text-white hover:bg-white/[0.04]"
                    }`}
                  >
                    <span
                      className={
                        isActive ? "text-white/90" : "text-neutral-500"
                      }
                    >
                      {stage.code}
                    </span>
                    <span className="sm:hidden truncate">{stage.shortLabel}</span>
                    <span className="hidden sm:inline">{stage.label}</span>
                  </button>
                );
              })}
            </div>

            <span className="hidden sm:inline-flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.2em] text-neutral-500">
              <span className="h-1.5 w-1.5 rounded-full bg-brand animate-pulse" />
              Scroll Transformation
            </span>
          </div>

          {/* Scrubbed Track Progress Bar */}
          <div className="mt-2 sm:mt-2.5 h-[2px] w-full rounded-full bg-white/[0.06] overflow-hidden">
            <div
              ref={progressBarRef}
              className="h-full w-full origin-left bg-gradient-to-r from-brand via-red-400 to-amber-300"
            />
          </div>
        </div>

        {/* Main Animated Ping-Pong Stage */}
        <div className="relative z-20 mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-12 flex-1 flex items-center py-2 md:py-0 min-h-0">
          <div
            ref={laneRef}
            className="relative w-full md:h-[min(64vh,500px)] flex flex-col md:block items-center justify-center gap-3 sm:gap-5"
          >
            {/* VISUAL LANE (Starts RIGHT -> Glides LEFT (AI) -> Returns RIGHT (Framed)) */}
            <div
              ref={visualLaneRef}
              style={{ perspective: "1400px" }}
              className="order-1 md:order-none md:absolute md:top-1/2 md:-translate-y-1/2 md:right-0 h-[min(30dvh,215px)] sm:h-[min(38vh,300px)] md:h-[min(56vh,440px)] lg:h-[min(62vh,480px)] aspect-[3/4] shrink-0 will-change-transform z-20"
            >
              <div className="relative w-full h-full">
                {/* 1. Archival Cotton Museum Mat Backing */}
                <div
                  ref={matBackingRef}
                  aria-hidden="true"
                  className="opacity-0 invisible pointer-events-none absolute inset-0 rounded-[4px] bg-[#ebe6dc] shadow-[inset_0_2px_10px_rgba(0,0,0,0.45)]"
                >
                  <div className="absolute inset-[9.2%] border border-black/15 shadow-[inset_0_2px_8px_rgba(0,0,0,0.5)] pointer-events-none" />
                </div>

                {/* 2. Artwork Surface (Old Phone Photo -> Laser Wipe -> AI Poster -> Recesses into Mat) */}
                <div
                  ref={artworkInnerRef}
                  className="relative z-10 w-full h-full overflow-hidden rounded-[14px] border border-white/15 bg-[#0e1013] shadow-[0_18px_45px_rgba(0,0,0,0.85)] md:shadow-[0_24px_60px_rgba(0,0,0,0.85)] will-change-transform"
                >
                  {/* Base Layer: Normal Phone Camera Photo */}
                  <div className="absolute inset-0">
                    <Image
                      src="/carTransition/old.png"
                      alt="Original car photo taken on a phone camera"
                      fill
                      sizes="(max-width: 768px) 220px, 400px"
                      className="object-cover object-center"
                      priority
                    />

                    {/* Phone Viewfinder HUD (Stage 1) */}
                    <div
                      ref={cameraOverlayRef}
                      className="absolute inset-0 pointer-events-none"
                    >
                      <div className="absolute top-2 left-2 sm:top-3 sm:left-3">
                        <span className="inline-flex items-center gap-1 sm:gap-1.5 rounded-md bg-black/75 border border-white/20 px-2 py-0.5 sm:px-2.5 sm:py-1 text-[8.5px] sm:text-[10px] font-mono uppercase tracking-wider text-neutral-100 backdrop-blur-md">
                          <Camera className="h-2.5 w-2.5 sm:h-3 sm:w-3 text-amber-400" />
                          <span className="sm:hidden">Phone Photo</span>
                          <span className="hidden sm:inline">Phone Camera Photo</span>
                        </span>
                      </div>

                      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-16 h-16 sm:w-28 sm:h-28 md:w-32 md:h-32 opacity-75">
                        <span className="absolute top-0 left-0 h-2.5 w-2.5 sm:h-3 sm:w-3 border-t-2 border-l-2 border-amber-300/80" />
                        <span className="absolute top-0 right-0 h-2.5 w-2.5 sm:h-3 sm:w-3 border-t-2 border-r-2 border-amber-300/80" />
                        <span className="absolute bottom-0 left-0 h-2.5 w-2.5 sm:h-3 sm:w-3 border-b-2 border-l-2 border-amber-300/80" />
                        <span className="absolute bottom-0 right-0 h-2.5 w-2.5 sm:h-3 sm:w-3 border-b-2 border-r-2 border-amber-300/80" />
                      </div>

                      <div className="hidden sm:block absolute bottom-3 right-3">
                        <span className="inline-flex items-center rounded bg-black/70 border border-white/15 px-2 py-0.5 text-[9px] font-mono text-neutral-300 backdrop-blur-md">
                          24mm · f/1.8 · RAW
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Reveal Layer: AI-Transformed Poster-Ready Artwork */}
                  <div
                    ref={aiPosterLayerRef}
                    style={{ clipPath: "inset(0 0 100% 0)" }}
                    className="absolute inset-0 z-10"
                  >
                    <Image
                      src="/carTransition/new.png"
                      alt="AI-transformed luxury automotive poster"
                      fill
                      sizes="(max-width: 768px) 220px, 400px"
                      className="object-cover object-center"
                      priority
                    />
                  </div>

                  {/* Stage 2 Badge: AI Poster Ready */}
                  <div
                    ref={posterReadyBadgeRef}
                    className="opacity-0 invisible pointer-events-none absolute top-2 left-2 sm:top-3 sm:left-3 z-20"
                  >
                    <span className="inline-flex items-center gap-1 sm:gap-1.5 rounded-md bg-brand/90 border border-brand/50 px-2 py-0.5 sm:px-2.5 sm:py-1 text-[8.5px] sm:text-[10px] font-mono font-semibold uppercase tracking-wider text-white shadow-md shadow-brand/30 backdrop-blur-md">
                      <Sparkles className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
                      <span className="sm:hidden">AI Poster · 300 DPI</span>
                      <span className="hidden sm:inline">AI Poster Ready · 300 DPI</span>
                    </span>
                  </div>

                  {/* Glowing AI Neural Synthesis Laser Beam */}
                  <div
                    ref={scanBeamRef}
                    aria-hidden="true"
                    className="opacity-0 invisible pointer-events-none absolute inset-x-0 z-30 h-[3px] -translate-y-1/2 bg-gradient-to-r from-transparent via-white to-transparent shadow-[0_0_24px_4px_rgba(229,9,20,0.95)]"
                  >
                    <div className="absolute inset-x-0 -top-6 h-6 bg-gradient-to-t from-brand/35 to-transparent" />
                  </div>
                </div>

                {/* 3. Beveled Matte Obsidian Museum Frame Molding */}
                <div
                  ref={frameBezelRef}
                  aria-hidden="true"
                  className="opacity-0 invisible pointer-events-none absolute inset-0 z-20 rounded-[4px] border-[7px] sm:border-[12px] md:border-[14px] border-[#15171a] ring-1 ring-white/20 shadow-[0_24px_60px_-10px_rgba(0,0,0,0.95),inset_0_0_0_1px_rgba(255,255,255,0.12),inset_0_4px_12px_rgba(0,0,0,0.9)]"
                />

                {/* 4. Museum Acrylic Glass Specular Reflection Sweep */}
                <div className="pointer-events-none absolute inset-[9.5%] z-30 overflow-hidden">
                  <div
                    ref={glassSheenRef}
                    aria-hidden="true"
                    className="opacity-0 absolute -inset-y-10 w-1/2 skew-x-[-20deg] bg-gradient-to-r from-transparent via-white/20 to-transparent"
                  />
                </div>

                {/* 5. Framed Collector Plaque Tag (anchored inside bottom edge on phones, below frame on md+) */}
                <div
                  ref={framePlaqueRef}
                  className="opacity-0 invisible pointer-events-none absolute bottom-1.5 md:bottom-auto md:-bottom-7 left-1/2 -translate-x-1/2 z-30 whitespace-nowrap"
                >
                  <span className="inline-flex items-center gap-1 sm:gap-1.5 rounded-full border border-white/15 bg-[#121418]/95 px-2.5 sm:px-3 py-0.5 sm:py-1 text-[8.5px] sm:text-[10px] font-mono uppercase tracking-[0.14em] sm:tracking-[0.18em] text-neutral-200 shadow-lg backdrop-blur-md">
                    <Frame className="h-2.5 w-2.5 sm:h-3 sm:w-3 text-brand" />
                    <span className="sm:hidden">Framed · Ready to Hang</span>
                    <span className="hidden sm:inline">Museum Framed Edition · Ready to Hang</span>
                  </span>
                </div>
              </div>
            </div>

            {/* TEXT LANE (Starts LEFT -> Glides RIGHT (AI) -> Returns LEFT (Deliverable)) */}
            <div
              ref={textLaneRef}
              className="order-2 md:order-none md:absolute md:top-1/2 md:-translate-y-1/2 md:left-0 w-full md:w-[49%] lg:w-[47%] z-10 will-change-transform text-center md:text-left"
            >
              <div className="grid items-start md:items-center">
                {/* BEAT 1 COPY: Normal Phone Photo (LEFT) */}
                <div
                  ref={step1Ref}
                  className="col-start-1 row-start-1 space-y-2 sm:space-y-4"
                >
                  <div className="inline-flex items-center gap-1.5 sm:gap-2 rounded-full border border-amber-400/25 bg-amber-400/10 px-2.5 sm:px-3 py-0.5 sm:py-1 mx-auto md:mx-0">
                    <Camera className="h-3 w-3 text-amber-400" />
                    <span className="text-[10px] sm:text-xs font-mono font-semibold uppercase tracking-[0.16em] sm:tracking-[0.18em] text-amber-300">
                      01 · Your Phone Camera Shot
                    </span>
                  </div>

                  <h2 className="text-xl sm:text-4xl lg:text-5xl font-bold tracking-wide text-white uppercase leading-[1.06] font-heading">
                    Start With A Generic{" "}
                    <span className="text-neutral-300">Car Picture</span>
                  </h2>

                  <p className="text-[11px] sm:text-sm lg:text-base text-neutral-400 leading-snug sm:leading-relaxed max-w-md md:max-w-lg mx-auto md:mx-0">
                    Take a quick snapshot on your phone camera — driveway gravel,
                    tree shadows, street clutter and all. No professional shoot
                    or studio lighting required; your raw car picture is enough.
                  </p>

                  <div className="flex flex-wrap justify-center md:justify-start gap-1.5 sm:gap-2 pt-0.5">
                    {[
                      "Any Phone Camera",
                      "Natural Outdoor Light",
                      "Original Car Preserved",
                    ].map((tag) => (
                      <span
                        key={tag}
                        className="rounded-md border border-white/10 bg-white/[0.03] px-2 sm:px-2.5 py-0.5 sm:py-1 text-[9.5px] sm:text-xs font-mono text-neutral-300"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>

                {/* BEAT 2 COPY: AI Transformation (RIGHT) */}
                <div
                  ref={step2Ref}
                  className="opacity-0 invisible pointer-events-none col-start-1 row-start-1 space-y-2 sm:space-y-4"
                >
                  <div className="inline-flex items-center gap-1.5 sm:gap-2 rounded-full border border-brand/35 bg-brand/15 px-2.5 sm:px-3 py-0.5 sm:py-1 mx-auto md:mx-0">
                    <Sparkles className="h-3 w-3 text-brand" />
                    <span className="text-[10px] sm:text-xs font-mono font-semibold uppercase tracking-[0.16em] sm:tracking-[0.18em] text-red-300">
                      02 · Generated By AI
                    </span>
                  </div>

                  <h2 className="text-xl sm:text-4xl lg:text-5xl font-bold tracking-wide text-white uppercase leading-[1.06] font-heading">
                    Phone Photo To{" "}
                    <span className="text-brand">Poster-Ready</span> Art
                  </h2>

                  <p className="text-[11px] sm:text-sm lg:text-base text-neutral-400 leading-snug sm:leading-relaxed max-w-md md:max-w-lg mx-auto md:mx-0">
                    Our AI lifts your exact car out of the snapshot, removes
                    background clutter, sculpts museum studio reflections, and
                    composes crisp 300 DPI typography — ready to paste into its
                    physical frame.
                  </p>

                  <div className="flex flex-wrap justify-center md:justify-start gap-1.5 sm:gap-2 pt-0.5">
                    {[
                      "AI Studio Relighting",
                      "300 DPI Print Resolution",
                      "Ready For Frame",
                    ].map((tag) => (
                      <span
                        key={tag}
                        className="rounded-md border border-brand/25 bg-brand/10 px-2 sm:px-2.5 py-0.5 sm:py-1 text-[9.5px] sm:text-xs font-mono text-red-200"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>

                {/* BEAT 3 COPY: Framed Deliverable (LEFT) */}
                <div
                  ref={step3Ref}
                  className="opacity-0 invisible pointer-events-none col-start-1 row-start-1 space-y-2 sm:space-y-3.5"
                >
                  <div className="inline-flex items-center gap-1.5 sm:gap-2 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-2.5 sm:px-3 py-0.5 sm:py-1 mx-auto md:mx-0">
                    <Frame className="h-3 w-3 text-emerald-400" />
                    <span className="text-[10px] sm:text-xs font-mono font-semibold uppercase tracking-[0.16em] sm:tracking-[0.18em] text-emerald-300">
                      03 · Mounted & Deliverable
                    </span>
                  </div>

                  <h2 className="text-xl sm:text-4xl lg:text-5xl font-bold tracking-wide text-white uppercase leading-[1.04] font-heading">
                    Pasted Into The Frame.{" "}
                    <span className="text-brand">Delivered.</span>
                  </h2>

                  {/* Deliverable Breakdown Cards */}
                  <div className="space-y-1 sm:space-y-2 pt-0.5 text-left">
                    {DELIVERABLES.map((item) => {
                      const Icon = item.icon;
                      return (
                        <div
                          key={item.title}
                          className="flex items-center sm:items-start gap-2 sm:gap-2.5 rounded-lg sm:rounded-xl border border-white/[0.08] bg-[#101216]/90 px-2.5 py-1.5 sm:px-3 sm:py-2 backdrop-blur-md"
                        >
                          <div className="sm:mt-0.5 flex h-5 w-5 sm:h-6 sm:w-6 shrink-0 items-center justify-center rounded-md bg-brand/15 border border-brand/30 text-brand">
                            <Icon className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between sm:justify-start gap-1.5">
                              <span className="text-[11px] sm:text-sm font-semibold text-white truncate">
                                {item.title}
                              </span>
                              <CheckCircle2 className="h-3 w-3 text-emerald-400 shrink-0" />
                            </div>
                            <p className="hidden sm:block text-[11px] sm:text-xs text-neutral-400 leading-snug">
                              {item.detail}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 sm:gap-2.5 pt-0.5 sm:pt-1">
                    <Link
                      href="/studio"
                      className="group inline-flex items-center justify-center gap-1.5 sm:gap-2 rounded-md bg-brand hover:bg-brand-hover px-3 sm:px-5 py-2 sm:py-2.5 text-[11px] sm:text-sm font-bold text-white shadow-sm shadow-brand/30 transition-all cursor-pointer whitespace-nowrap"
                    >
                      <span className="sm:hidden">CREATE POSTER</span>
                      <span className="hidden sm:inline">TRANSFORM YOUR PHOTO</span>
                      <ArrowRight className="h-3 w-3 sm:h-3.5 sm:w-3.5 transition-transform duration-300 group-hover:translate-x-1 shrink-0" />
                    </Link>
                    <Link
                      href="/pricing"
                      className="inline-flex items-center justify-center rounded-md border border-white/15 bg-white/[0.04] hover:bg-white/10 px-3 sm:px-4 py-2 sm:py-2.5 text-[11px] sm:text-sm font-semibold text-neutral-200 hover:text-white transition-all whitespace-nowrap"
                    >
                      <span className="sm:hidden">Frame Specs</span>
                      <span className="hidden sm:inline">View Frame Specs</span>
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
