"use client";

import { HeroSection } from "@/components/home/HeroSection";
import { PhotoToFrameSection } from "@/components/home/PhotoToFrameSection";
import { PosterTunnelSection } from "@/components/templates/PosterTunnelSection";
import { TemplatesShowcaseSection } from "@/components/home/TemplatesShowcaseSection";
import { CraftsmanshipSection } from "@/components/home/CraftsmanshipSection";
import { TEMPLATES } from "@/data/templates";

export default function Home() {
  return (
    <div>
      {/* 1. Kinetic Hero with 3D Pointer Parallax & Scrubbed Depth */}
      <HeroSection />

      {/* 2. Scroll-Choreographed Phone Photo -> AI Poster -> Framed Deliverable */}
      <PhotoToFrameSection />

      {/* 3. 3D Dual-Wall Poster Tunnel (Both sides advance past viewer on scroll) */}
      <PosterTunnelSection
        templates={TEMPLATES.slice(6, 18)}
        eyebrow="ATELIER 3D GALLERY CORRIDOR"
        title="Dual-Wall Poster Tunnel"
        subtitle="Keep scrolling to travel forward through our curated dark gallery corridor — left and right wall editions emerge from the horizon."
        skipTargetId="templates-marquee"
      />

      {/* 4. Scroll-Velocity Reactive Infinite Horizontal Showcase */}
      <div id="templates-marquee">
        <TemplatesShowcaseSection />
      </div>

      {/* 5. 3D Fan-Out Print Sizes & Archival Craftsmanship */}
      <CraftsmanshipSection />
    </div>
  );
}
