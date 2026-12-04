"use client";

import { forwardRef, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowDown, ArrowUpRight, Check, MoveDown, Plus } from "lucide-react";
import { Template } from "@/types";
import { useStudio } from "@/context/StudioContext";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";
import { smoothScrollTo } from "@/components/motion/SmoothScroll";

interface PosterTunnelSectionProps {
  templates: Template[];
  eyebrow?: string;
  title?: string;
  subtitle?: string;
  skipTargetId?: string;
  compactHeader?: boolean;
}

export function PosterTunnelSection({
  templates,
  eyebrow = "3D PERSPECTIVE CORRIDOR",
  title = "Walk The Poster Tunnel",
  subtitle = "Scroll forward to glide past curated left and right gallery walls. Click any framed edition to inspect or select it for your studio.",
  skipTargetId,
  compactHeader = false,
}: PosterTunnelSectionProps) {
  const { selectedTemplates, toggleTemplate } = useStudio();
  const containerRef = useRef<HTMLElement>(null);
  const pinRef = useRef<HTMLDivElement>(null);
  const progressBarRef = useRef<HTMLDivElement>(null);
  const leftCardsRef = useRef<(HTMLDivElement | null)[]>([]);
  const rightCardsRef = useRef<(HTMLDivElement | null)[]>([]);

  const [activePair, setActivePair] = useState(0);
  const activePairRef = useRef(0);

  // Build up to 7 pairs (14 templates) for crisp 60fps depth travel
  const usableTemplates = templates.slice(0, 14);
  const pairs: Array<{ left: Template; right?: Template; index: number }> = [];
  for (let i = 0; i < usableTemplates.length; i += 2) {
    pairs.push({
      left: usableTemplates[i],
      right: usableTemplates[i + 1],
      index: i / 2,
    });
  }

  useGSAP(
    () => {
      if (!pinRef.current || pairs.length === 0) return;

      const mm = gsap.matchMedia();

      mm.add(
        {
          isDesktop: "(min-width: 1024px)",
          isTablet: "(min-width: 640px) and (max-width: 1023px)",
          isMobile: "(max-width: 639px)",
          reduceMotion: "(prefers-reduced-motion: reduce)",
        },
        (context) => {
          const { isDesktop, isTablet, reduceMotion } = context.conditions ?? {};

          if (reduceMotion) return;

          const spacing = isDesktop ? 460 : isTablet ? 400 : 350;
          const spreadX = isDesktop ? 340 : isTablet ? 245 : 138;
          const cardTilt = isDesktop ? 44 : isTablet ? 40 : 34;
          const baseOffset = -140;
          const maxTravel = Math.max(1, (pairs.length - 1) * spacing + 120);

          const updateTunnel = (progress: number) => {
            const travel = progress * maxTravel;

            pairs.forEach((_, idx) => {
              const relZ = baseOffset - idx * spacing + travel;

              let opacity = 1;
              if (relZ < -2200) {
                opacity = 0;
              } else if (relZ < -1250) {
                opacity = (relZ + 2200) / 950;
              } else if (relZ > 160) {
                opacity = Math.max(0, 1 - (relZ - 160) / 300);
              }

              const clampedOpacity = Math.max(0, Math.min(1, opacity));
              const isInteractive = relZ >= -1100 && relZ <= 220 && clampedOpacity > 0.25;
              const zIndex = Math.max(1, Math.round(500 + relZ));

              const leftEl = leftCardsRef.current[idx];
              if (leftEl) {
                leftEl.style.transform = `translate3d(${-spreadX}px, 0px, ${relZ}px) rotateY(${cardTilt}deg)`;
                leftEl.style.opacity = String(clampedOpacity);
                leftEl.style.zIndex = String(zIndex);
                leftEl.style.pointerEvents = isInteractive ? "auto" : "none";
                leftEl.style.visibility = clampedOpacity <= 0.01 ? "hidden" : "visible";
              }

              const rightEl = rightCardsRef.current[idx];
              if (rightEl) {
                rightEl.style.transform = `translate3d(${spreadX}px, 0px, ${relZ}px) rotateY(${-cardTilt}deg)`;
                rightEl.style.opacity = String(clampedOpacity);
                rightEl.style.zIndex = String(zIndex);
                rightEl.style.pointerEvents = isInteractive ? "auto" : "none";
                rightEl.style.visibility = clampedOpacity <= 0.01 ? "hidden" : "visible";
              }
            });

            if (progressBarRef.current) {
              progressBarRef.current.style.transform = `scaleX(${Math.max(0.05, progress)})`;
            }

            const nearestPair = Math.min(
              pairs.length - 1,
              Math.max(0, Math.round(travel / spacing))
            );
            if (nearestPair !== activePairRef.current) {
              activePairRef.current = nearestPair;
              setActivePair(nearestPair);
            }
          };

          // Set initial tunnel pose immediately before scroll
          updateTunnel(0);

          const st = ScrollTrigger.create({
            trigger: pinRef.current,
            start: "top top",
            end: isDesktop ? "+=1650" : "+=1150",
            pin: true,
            scrub: true,
            anticipatePin: 1,
            invalidateOnRefresh: true,
            onUpdate: (self) => updateTunnel(self.progress),
          });

          return () => {
            st.kill();
          };
        }
      );

      return () => mm.revert();
    },
    { scope: containerRef, dependencies: [usableTemplates.length] }
  );

  const handleSkipTunnel = () => {
    if (!skipTargetId) return;
    const el = document.getElementById(skipTargetId);
    if (el) {
      smoothScrollTo(el, { offset: -72, duration: 0.85 });
    }
  };

  if (pairs.length === 0) return null;

  return (
    <section
      ref={containerRef}
      aria-label="3D Poster Tunnel"
      className="relative border-t border-b border-white/[0.06] bg-[#050608] overflow-x-clip"
    >
      <div
        ref={pinRef}
        className="relative h-screen min-h-[600px] w-full overflow-hidden flex flex-col justify-between"
      >
        {/* Architectural Tunnel Background: Vanishing Point & Perspective Rails */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden"
        >
          {/* Central horizon glow */}
          <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 h-[340px] w-[340px] sm:h-[460px] sm:w-[460px] rounded-full bg-brand/15 blur-[130px]" />
          <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 h-40 w-40 rounded-full bg-white/[0.06] blur-[70px]" />

          {/* Perspective Floor Grid converging to center */}
          <div
            className="absolute inset-x-0 bottom-0 h-1/2 opacity-30"
            style={{
              perspective: "520px",
            }}
          >
            <div
              className="w-full h-full origin-top"
              style={{
                transform: "rotateX(74deg)",
                backgroundImage:
                  "linear-gradient(to right, rgba(255,255,255,0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(217,39,46,0.22) 1px, transparent 1px)",
                backgroundSize: "72px 72px",
                maskImage:
                  "radial-gradient(ellipse at 50% 0%, black 15%, transparent 75%)",
              }}
            />
          </div>

          {/* Perspective Ceiling Subtle Lines */}
          <div
            className="absolute inset-x-0 top-0 h-1/2 opacity-20"
            style={{
              perspective: "520px",
            }}
          >
            <div
              className="w-full h-full origin-bottom"
              style={{
                transform: "rotateX(-74deg)",
                backgroundImage:
                  "linear-gradient(to right, rgba(255,255,255,0.07) 1px, transparent 1px), linear-gradient(to top, rgba(255,255,255,0.08) 1px, transparent 1px)",
                backgroundSize: "72px 72px",
                maskImage:
                  "radial-gradient(ellipse at 50% 100%, black 15%, transparent 75%)",
              }}
            />
          </div>

          {/* Side edge dark vignette */}
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_32%,#050608_92%)]" />
        </div>

        {/* Top HUD Header */}
        <div
          className={`relative z-30 mx-auto max-w-7xl w-full px-4 sm:px-6 lg:px-12 ${
            compactHeader ? "pt-18 sm:pt-24" : "pt-20 sm:pt-24"
          }`}
        >
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div className="max-w-xl">
              <div className="inline-flex items-center gap-2 mb-1">
                <span className="h-1.5 w-1.5 rounded-full bg-brand animate-pulse" />
                <span className="text-[10px] sm:text-xs font-semibold tracking-[0.22em] uppercase text-brand font-mono">
                  {eyebrow}
                </span>
              </div>
              <h2 className="text-xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-white font-heading uppercase leading-[1.08]">
                {title}
              </h2>
              <p className="mt-1 text-[11px] sm:text-xs md:text-sm text-neutral-400 leading-relaxed line-clamp-2">
                {subtitle}
              </p>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <div className="rounded-md border border-white/10 bg-black/70 px-3 py-1.5 backdrop-blur-md text-[11px] font-mono text-neutral-300">
                ROW{" "}
                <span className="text-white font-bold">
                  {String(activePair + 1).padStart(2, "0")}
                </span>
                <span className="text-neutral-500">
                  /{String(pairs.length).padStart(2, "0")}
                </span>
              </div>

              {skipTargetId && (
                <button
                  type="button"
                  onClick={handleSkipTunnel}
                  className="inline-flex items-center gap-1.5 rounded-md border border-white/15 bg-white/[0.06] hover:bg-white/15 px-3 py-1.5 text-[11px] font-semibold text-white transition-colors cursor-pointer backdrop-blur-md"
                >
                  <span>Catalog Grid</span>
                  <ArrowDown size={13} />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Center 3D Perspective Stage */}
        <div
          className="relative flex-1 w-full flex items-center justify-center"
          style={{
            perspective: "1050px",
            perspectiveOrigin: "50% 50%",
          }}
        >
          {/* Central Axis Reticle / Vanishing Horizon */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 flex flex-col items-center justify-center text-center"
          >
            <div className="h-16 w-16 sm:h-24 sm:w-24 rounded-full border border-white/[0.08] flex items-center justify-center">
              <div className="h-2 w-2 rounded-full bg-brand shadow-[0_0_16px_rgba(229,9,20,0.9)]" />
            </div>
          </div>

          {/* 3D World Container */}
          <div
            className="relative w-full h-full flex items-center justify-center"
            style={{ transformStyle: "preserve-3d" }}
          >
            {pairs.map((pair, idx) => (
              <div
                key={`pair-${pair.left.id}-${idx}`}
                className="contents"
              >
                {/* LEFT WALL POSTER */}
                <TunnelPosterCard
                  ref={(el) => {
                    leftCardsRef.current[idx] = el;
                  }}
                  template={pair.left}
                  side="left"
                  isSelected={selectedTemplates.includes(pair.left.id)}
                  onToggleSelect={() => toggleTemplate(pair.left.id)}
                />

                {/* RIGHT WALL POSTER */}
                {pair.right && (
                  <TunnelPosterCard
                    ref={(el) => {
                      rightCardsRef.current[idx] = el;
                    }}
                    template={pair.right}
                    side="right"
                    isSelected={selectedTemplates.includes(pair.right.id)}
                    onToggleSelect={() => toggleTemplate(pair.right!.id)}
                  />
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Bottom HUD Controls & Depth Telemetry */}
        <div className="relative z-30 mx-auto max-w-7xl w-full px-4 sm:px-6 lg:px-12 pb-16 md:pb-7">
          <div className="flex items-center justify-between gap-4 rounded-xl border border-white/[0.08] bg-black/75 px-4 py-2.5 backdrop-blur-xl">
            <div className="flex items-center gap-2 text-[10px] sm:text-xs font-mono text-neutral-400">
              <MoveDown className="h-3.5 w-3.5 text-brand animate-bounce shrink-0" />
              <span className="uppercase tracking-wider">
                Scroll to move through both gallery walls
              </span>
            </div>

            <div className="hidden sm:flex items-center gap-3 flex-1 max-w-xs">
              <div className="h-1 flex-1 rounded-full bg-white/10 overflow-hidden">
                <div
                  ref={progressBarRef}
                  className="h-full w-full origin-left bg-brand transition-none"
                  style={{ transform: "scaleX(0.05)" }}
                />
              </div>
            </div>

            <Link
              href="/templates"
              className="text-[11px] font-bold uppercase tracking-wider text-white hover:text-brand transition-colors shrink-0 inline-flex items-center gap-1"
            >
              <span>All Templates</span>
              <ArrowUpRight size={13} />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

interface TunnelPosterCardProps {
  template: Template;
  side: "left" | "right";
  isSelected: boolean;
  onToggleSelect: () => void;
}

const TunnelPosterCard = forwardRef<HTMLDivElement, TunnelPosterCardProps>(
  function TunnelPosterCard({ template, side, isSelected, onToggleSelect }, ref) {
    return (
      <div
        ref={ref}
        style={{
          transformStyle: "preserve-3d",
          transformOrigin: side === "left" ? "left center" : "right center",
          willChange: "transform, opacity",
        }}
        className="absolute w-[142px] sm:w-[195px] lg:w-[240px] aspect-[3/4]"
      >
        <div
          className={`group relative h-full w-full overflow-hidden rounded-xl border bg-[#0E1013] shadow-[0_24px_60px_rgba(0,0,0,0.95)] transition-colors duration-300 ${
            isSelected
              ? "border-brand ring-2 ring-brand/40"
              : "border-white/15 hover:border-brand/80"
          }`}
        >
          <Link href={`/templates/${template.slug}`} className="block h-full w-full">
            <Image
              src={template.image}
              alt={template.name}
              fill
              sizes="(max-width: 640px) 150px, (max-width: 1024px) 200px, 240px"
              className="object-cover transition-transform duration-500 group-hover:scale-105"
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/90 via-black/15 to-transparent" />
          </Link>

          {/* Top-Left Category Pill */}
          <div className="pointer-events-none absolute top-2 left-2 sm:top-2.5 sm:left-2.5 z-10">
            <span className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-black/75 px-2 py-0.5 text-[8px] sm:text-[9px] font-semibold uppercase tracking-wider text-white backdrop-blur-md">
              <span className="h-1 w-1 rounded-full bg-brand" />
              <span className="truncate max-w-[90px]">{template.category}</span>
            </span>
          </div>

          {/* Top-Right Quick Select Toggle */}
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onToggleSelect();
            }}
            aria-label={isSelected ? `Remove ${template.name}` : `Select ${template.name}`}
            className={`absolute top-2 right-2 sm:top-2.5 sm:right-2.5 z-20 flex h-6 w-6 sm:h-7 sm:w-7 items-center justify-center rounded-md border backdrop-blur-md transition-all cursor-pointer ${
              isSelected
                ? "border-brand bg-brand text-white shadow-md shadow-brand/40"
                : "border-white/25 bg-black/75 text-white hover:border-brand hover:bg-brand"
            }`}
          >
            {isSelected ? (
              <Check size={12} strokeWidth={3} />
            ) : (
              <Plus size={12} strokeWidth={2.5} />
            )}
          </button>

          {/* Center Hover Pill: "OPEN PRINT" (Inspired by Print Gallery recording) */}
          <Link
            href={`/templates/${template.slug}`}
            className="pointer-events-none group-hover:pointer-events-auto absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-20 opacity-0 group-hover:opacity-100 scale-90 group-hover:scale-100 transition-all duration-200 rounded-full border border-white/25 bg-black/85 px-3 py-1 text-[9px] sm:text-[10px] font-bold uppercase tracking-widest text-white backdrop-blur-md whitespace-nowrap shadow-xl"
          >
            OPEN PRINT
          </Link>

          {/* Bottom Title & Price */}
          <Link
            href={`/templates/${template.slug}`}
            className="absolute bottom-0 left-0 right-0 p-2 sm:p-3 z-10 flex items-end justify-between gap-1.5"
          >
            <div className="min-w-0">
              <p className="text-[8px] sm:text-[10px] font-mono text-brand font-bold">
                From {template.formattedStartingPrice || "$29"}
              </p>
              <h3 className="font-sans normal-case text-[10px] sm:text-xs font-bold text-white truncate">
                {template.name}
              </h3>
            </div>
            <ArrowUpRight className="h-3.5 w-3.5 text-neutral-300 group-hover:text-brand shrink-0 transition-colors" />
          </Link>
        </div>
      </div>
    );
  }
);
