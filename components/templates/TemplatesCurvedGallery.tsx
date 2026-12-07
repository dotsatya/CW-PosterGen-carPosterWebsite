"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import * as THREE from "three";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Layers,
  LayoutGrid,
  Plus,
} from "lucide-react";
import { TEMPLATES } from "@/data/templates";
import { Template } from "@/types";
import { useStudio } from "@/context/StudioContext";
import { TemplateGrid } from "./TemplateGrid";
import { TemplateSelectionBar } from "./TemplateSelectionBar";
import {
  GALLERY_LAST_SLUG_KEY,
  usePosterTransition,
} from "@/components/motion/PosterTransitionProvider";

// Room geometry constants matching the curved ring gallery specification
const R_OUTER = 18;
const R_INNER = 12.2;
const WALL_H = 6.2;
const PW = 1.36;
const PH = (1.36 * 4) / 3; // 3:4 portrait poster ratio (~1.813m)
const PY = 1.95;
const OUTER_COUNT = 36;
const INNER_COUNT = 24;
const STEP_RAD = (Math.PI * 2) / OUTER_COUNT;

interface PrintSlot {
  mesh: THREE.Mesh;
  group: THREE.Group;
  template: Template;
  wall: "outer" | "inner";
  angle: number;
  index: number;
}

interface Pose {
  th: number;
  r: number;
  yaw: number;
  y: number;
  pitch: number;
}

interface GlideState {
  active: boolean;
  startTime: number;
  duration: number;
  from: Pose;
  to: Pose;
  targetSlot: PrintSlot | null;
  returningToWalk: boolean;
}

function createWallGradientTexture(stops: Array<[number, string]>) {
  const canvas = document.createElement("canvas");
  canvas.width = 4;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    stops.forEach(([pos, col]) => grad.addColorStop(pos, col));
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 4, 256);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createFloorGradientTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const innerR = (512 * R_INNER) / R_OUTER;
    const grad = ctx.createRadialGradient(512, 512, innerR, 512, 512, 512);
    grad.addColorStop(0, "#151821");
    grad.addColorStop(0.55, "#1d212c");
    grad.addColorStop(1, "#0d0f14");
    ctx.fillStyle = "#0b0d11";
    ctx.fillRect(0, 0, 1024, 1024);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(512, 512, 512, 0, Math.PI * 2);
    ctx.fill();

    // Subtle concentric corridor architectural ring lines
    ctx.strokeStyle = "rgba(255,255,255,0.045)";
    ctx.lineWidth = 2;
    [innerR + 28, 512 - 28].forEach((radius) => {
      ctx.beginPath();
      ctx.arc(512, 512, radius, 0, Math.PI * 2);
      ctx.stroke();
    });

    ctx.strokeStyle = "rgba(217,39,46,0.16)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(512, 512, (innerR + 512) / 2, 0, Math.PI * 2);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createHaloTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const grad = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
    grad.addColorStop(0, "rgba(255,248,240,0.26)");
    grad.addColorStop(0.35, "rgba(217,39,46,0.08)");
    grad.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createShadowTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const grad = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
    grad.addColorStop(0, "rgba(0,0,0,0.72)");
    grad.addColorStop(0.28, "rgba(0,0,0,0.52)");
    grad.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createCurvedWallPlane(
  width: number,
  height: number,
  radius: number,
  concave: boolean,
) {
  const geo = new THREE.PlaneGeometry(width, height, 28, 1);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const clampedX = Math.min(Math.abs(x), radius - 0.01);
    const arcOffset = radius - Math.sqrt(radius * radius - clampedX * clampedX);
    pos.setZ(i, concave ? arcOffset : -arcOffset);
  }
  geo.computeVertexNormals();
  return geo;
}

function createSpotlightTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 768;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.clearRect(0, 0, 512, 768);

    // Wide soft radial spotlight wash centered above the upper-middle frame,
    // fading smoothly to zero well inside all canvas edges (no rectangular borders)
    ctx.save();
    ctx.translate(256, 320);
    ctx.scale(1, 1.24);
    const cone = ctx.createRadialGradient(0, 0, 8, 0, 0, 222);
    cone.addColorStop(0, "rgba(255, 253, 250, 0.46)");
    cone.addColorStop(0.25, "rgba(248, 249, 252, 0.30)");
    cone.addColorStop(0.52, "rgba(240, 242, 248, 0.15)");
    cone.addColorStop(0.78, "rgba(232, 236, 244, 0.045)");
    cone.addColorStop(1, "rgba(232, 236, 244, 0)");
    ctx.fillStyle = cone;
    ctx.beginPath();
    ctx.arc(0, 0, 222, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Smooth upper-cone bridge connecting top ceiling spot to poster wash
    ctx.save();
    ctx.translate(256, 195);
    ctx.scale(0.84, 1.15);
    const bridge = ctx.createRadialGradient(0, 0, 6, 0, 0, 165);
    bridge.addColorStop(0, "rgba(255, 254, 251, 0.30)");
    bridge.addColorStop(0.45, "rgba(250, 251, 253, 0.14)");
    bridge.addColorStop(1, "rgba(245, 247, 250, 0)");
    ctx.fillStyle = bridge;
    ctx.beginPath();
    ctx.arc(0, 0, 165, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Soft pure-circular overhead spotlight bloom at top of frame (no hard bar)
    const lamp = ctx.createRadialGradient(256, 114, 0, 256, 114, 108);
    lamp.addColorStop(0, "rgba(255, 255, 255, 0.96)");
    lamp.addColorStop(0.22, "rgba(255, 254, 251, 0.68)");
    lamp.addColorStop(0.5, "rgba(248, 250, 252, 0.26)");
    lamp.addColorStop(0.8, "rgba(240, 244, 248, 0.06)");
    lamp.addColorStop(1, "rgba(240, 244, 248, 0)");
    ctx.fillStyle = lamp;
    ctx.beginPath();
    ctx.arc(256, 114, 108, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createPosterLabelTexture(template: Template) {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 420;
  const ctx = canvas.getContext("2d");

  const renderText = () => {
    if (!ctx) return;
    ctx.clearRect(0, 0, 1024, 420);

    // Category
    ctx.fillStyle = "#EF4444";
    ctx.font = '700 46px "Inter", sans-serif';
    ctx.fillText(template.category.toUpperCase(), 24, 84);

    // Title
    ctx.fillStyle = "#FFFFFF";
    ctx.font = '700 76px "Barlow Condensed", sans-serif';
    const shortTitle =
      template.name.length > 25 ? `${template.name.slice(0, 24)}…` : template.name;
    ctx.fillText(shortTitle.toUpperCase(), 24, 184);

    // Price & DPI Meta
    ctx.fillStyle = "rgba(245,245,243,0.82)";
    ctx.font = '600 44px ui-monospace, SFMono-Regular, monospace';
    ctx.fillText(
      `FROM ${template.formattedStartingPrice || "$29"}  ·  300 DPI GICLÉE`,
      24,
      276
    );
  };

  renderText();
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  if (typeof document !== "undefined" && document.fonts) {
    document.fonts.ready.then(() => {
      renderText();
      tex.needsUpdate = true;
    });
  }
  return tex;
}

function getWalkPose(isPortraitSmall: boolean, th: number): Pose {
  return isPortraitSmall
    ? { th, r: 15.4, yaw: -0.42, y: 1.9, pitch: -0.1 }
    : { th, r: 15.6, yaw: -0.3, y: 1.92, pitch: -0.12 };
}

function getFocusPose(
  slot: PrintSlot,
  currentTh: number,
  isPortraitSmall: boolean
): Pose {
  // Choose nearest angular equivalent within ±π so camera travels the short arc
  let targetTh = slot.angle;
  while (targetTh - currentTh > Math.PI) targetTh -= Math.PI * 2;
  while (targetTh - currentTh < -Math.PI) targetTh += Math.PI * 2;

  if (slot.wall === "outer") {
    return isPortraitSmall
      ? { th: targetTh, r: R_OUTER - 5.2, yaw: Math.PI / 2, y: PY - 0.85, pitch: 0 }
      : { th: targetTh, r: R_OUTER - 4.26, yaw: Math.PI / 2, y: PY - 0.32, pitch: 0 };
  }
  return isPortraitSmall
    ? { th: targetTh, r: R_INNER + 5.2, yaw: -Math.PI / 2, y: PY - 0.85, pitch: 0 }
    : { th: targetTh, r: R_INNER + 4.26, yaw: -Math.PI / 2, y: PY - 0.32, pitch: 0 };
}

function getProjectedRect(mesh: THREE.Mesh, camera: THREE.PerspectiveCamera, rect: DOMRect) {
  const halfW = PW / 2;
  const halfH = PH / 2;
  const corners = [
    new THREE.Vector3(-halfW, halfH, 0),
    new THREE.Vector3(halfW, halfH, 0),
    new THREE.Vector3(-halfW, -halfH, 0),
    new THREE.Vector3(halfW, -halfH, 0),
  ];

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  mesh.updateWorldMatrix(true, false);
  corners.forEach((c) => {
    c.applyMatrix4(mesh.matrixWorld);
    c.project(camera);
    const sx = rect.left + ((c.x + 1) / 2) * rect.width;
    const sy = rect.top + ((-c.y + 1) / 2) * rect.height;
    minX = Math.min(minX, sx);
    minY = Math.min(minY, sy);
    maxX = Math.max(maxX, sx);
    maxY = Math.max(maxY, sy);
  });

  return {
    left: minX,
    top: minY,
    width: Math.max(40, maxX - minX),
    height: Math.max(54, maxY - minY),
  };
}

export function TemplatesCurvedGallery() {
  const router = useRouter();
  const { selectedTemplates, toggleTemplate } = useStudio();
  const { startPosterTransition } = usePosterTransition();

  const [viewMode, setViewMode] = useState<"gallery" | "list">("gallery");
  const [focusedTemplate, setFocusedTemplate] = useState<Template | null>(null);
  const [activeWalkTemplate, setActiveWalkTemplate] = useState<Template>(TEMPLATES[0]);
  const [isLoaded, setIsLoaded] = useState(false);

  // Hover pill tracking over focused print
  const [pillPos, setPillPos] = useState<{ x: number; y: number; visible: boolean }>({
    x: 0,
    y: 0,
    visible: false,
  });

  // Refs for WebGL scene & controls
  const canvasHostRef = useRef<HTMLDivElement>(null);
  const gallerySectionRef = useRef<HTMLElement>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const slotsRef = useRef<PrintSlot[]>([]);
  const focusedSlotRef = useRef<PrintSlot | null>(null);
  const lastInspectedTemplateRef = useRef<Template>(TEMPLATES[0]);
  const targetThRef = useRef<number>(0.14);
  const poseRef = useRef<Pose>({
    th: 0.3,
    r: 15.25,
    yaw: -0.3,
    y: 1.92,
    pitch: -0.12,
  });
  const glideRef = useRef<GlideState>({
    active: false,
    startTime: 0,
    duration: 950,
    from: { th: 0.14, r: 15.6, yaw: -0.3, y: 1.92, pitch: -0.12 },
    to: { th: 0.14, r: 15.6, yaw: -0.3, y: 1.92, pitch: -0.12 },
    targetSlot: null,
    returningToWalk: false,
  });
  const introRef = useRef({
    started: false,
    done: false,
    startTime: 0,
  });
  const viewModeRef = useRef(viewMode);

  useEffect(() => {
    viewModeRef.current = viewMode;
  }, [viewMode]);

  useEffect(() => {
    if (typeof document === "undefined") return;
    document.body.style.overflow = viewMode === "gallery" ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [viewMode]);

  const isPortraitSmall = () => {
    if (typeof window === "undefined") return false;
    return window.matchMedia(
      "(max-width: 819px), (orientation: portrait) and (max-width: 1100px)"
    ).matches;
  };

  const prefersReducedMotion = () => {
    if (typeof window === "undefined") return false;
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  };

  // Helper: glide camera back to walking pose
  const stepBackToWalk = useCallback(() => {
    const slot = focusedSlotRef.current;
    if (!slot) return;
    focusedSlotRef.current = null;
    setFocusedTemplate(null);
    setPillPos((p) => ({ ...p, visible: false }));

    const small = isPortraitSmall();
    const walkOffset = small ? 0.14 + 0.9 * STEP_RAD : 0.14;
    const nextWalkTh = poseRef.current.th + walkOffset;
    targetThRef.current = nextWalkTh;

    const toPose = getWalkPose(small, nextWalkTh);
    if (prefersReducedMotion()) {
      poseRef.current = toPose;
      glideRef.current.active = false;
      return;
    }

    glideRef.current = {
      active: true,
      startTime: performance.now(),
      duration: 950,
      from: { ...poseRef.current },
      to: toPose,
      targetSlot: null,
      returningToWalk: true,
    };
  }, []);

  // Helper: glide camera to focus a specific print slot and prefetch its /templates/[slug] page
  const glideToSlot = useCallback(
    (slot: PrintSlot) => {
      focusedSlotRef.current = slot;
      lastInspectedTemplateRef.current = slot.template;
      setFocusedTemplate(slot.template);
      setActiveWalkTemplate(slot.template);
      router.prefetch(`/templates/${slot.template.slug}`);

      const small = isPortraitSmall();
      const toPose = getFocusPose(slot, poseRef.current.th, small);
      targetThRef.current = toPose.th;

      if (small) {
        setPillPos({
          x: window.innerWidth / 2,
          y: window.innerHeight * 0.56,
          visible: true,
        });
      }

      if (prefersReducedMotion()) {
        poseRef.current = toPose;
        glideRef.current.active = false;
        return;
      }

      glideRef.current = {
        active: true,
        startTime: performance.now(),
        duration: 950,
        from: { ...poseRef.current },
        to: toPose,
        targetSlot: slot,
        returningToWalk: false,
      };
    },
    [router],
  );

  // Navigate directly to /templates/[slug] with cross-route WAAPI flyer handoff
  const openTemplateDetailsPage = useCallback(
    (
      tpl: Template,
      sourceRect?: { left: number; top: number; width: number; height: number },
    ) => {
      lastInspectedTemplateRef.current = tpl;
      startPosterTransition({
        slug: tpl.slug,
        image: tpl.image,
        name: tpl.name,
        sourceRect,
        fromGallery: true,
      });
      router.push(`/templates/${tpl.slug}`);
    },
    [router, startPosterTransition],
  );

  // Switch back to gallery view facing the last inspected poster
  const returnToRoom = useCallback(() => {
    setViewMode("gallery");

    const targetTpl = lastInspectedTemplateRef.current;
    const outerMatches = slotsRef.current.filter(
      (s) => s.wall === "outer" && s.template.id === targetTpl.id,
    );
    if (outerMatches.length > 0) {
      let best = outerMatches[0];
      let bestDiff = Infinity;
      outerMatches.forEach((slot) => {
        let diff = Math.abs(slot.angle - poseRef.current.th);
        if (diff > Math.PI) diff = Math.PI * 2 - diff;
        if (diff < bestDiff) {
          bestDiff = diff;
          best = slot;
        }
      });
      glideToSlot(best);
    }
  }, [glideToSlot]);

  // Step gallery forward/backward to next 2π/36 slot
  const stepSlot = useCallback(
    (dir: 1 | -1) => {
      if (focusedSlotRef.current) {
        stepBackToWalk();
      }
      const small = isPortraitSmall();
      const D = small ? 0.14 + 0.9 * STEP_RAD : 0.14;
      const nextSlotIndex = Math.round((targetThRef.current - D) / STEP_RAD) - dir;
      targetThRef.current = nextSlotIndex * STEP_RAD + D;
    },
    [stepBackToWalk]
  );

  // Initialize Three.js WebGL Curved Ring Corridor
  useEffect(() => {
    const container = canvasHostRef.current;
    if (!container) return;

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: "high-performance",
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.NoToneMapping;
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x08090b);
    scene.fog = new THREE.Fog(0x08090b, 10, 46);

    const camera = new THREE.PerspectiveCamera(
      width >= height ? 56 : 70,
      width / height,
      0.05,
      100
    );
    cameraRef.current = camera;

    // Ambient setup
    scene.add(new THREE.HemisphereLight(0xfffdf6, 0x1a1c24, 1.4));
    scene.add(new THREE.AmbientLight(0xffffff, 0.5));

    // Shared geometries & canvas gradient textures
    const outerWallTex = createWallGradientTexture([
      [0, "#0b0c10"],
      [0.2, "#151821"],
      [0.6, "#191c26"],
      [0.86, "#12141c"],
      [1, "#090a0d"],
    ]);
    const innerWallTex = createWallGradientTexture([
      [0, "#0b0c10"],
      [0.2, "#151821"],
      [0.6, "#191c26"],
      [0.86, "#12141c"],
      [1, "#090a0d"],
    ]);
    const floorTex = createFloorGradientTexture();
    const haloTex = createHaloTexture();
    const shadowTex = createShadowTexture();
    const spotlightTex = createSpotlightTexture();

    const outerWallGeo = new THREE.CylinderGeometry(R_OUTER, R_OUTER, WALL_H, 160, 1, true);
    const outerWallMat = new THREE.MeshBasicMaterial({
      map: outerWallTex,
      side: THREE.BackSide,
    });
    const outerWallMesh = new THREE.Mesh(outerWallGeo, outerWallMat);
    outerWallMesh.position.y = WALL_H / 2;
    scene.add(outerWallMesh);

    const innerWallGeo = new THREE.CylinderGeometry(R_INNER, R_INNER, WALL_H, 120, 1, true);
    const innerWallMat = new THREE.MeshBasicMaterial({
      map: innerWallTex,
      side: THREE.FrontSide,
    });
    const innerWallMesh = new THREE.Mesh(innerWallGeo, innerWallMat);
    innerWallMesh.position.y = WALL_H / 2;
    scene.add(innerWallMesh);

    const floorGeo = new THREE.CircleGeometry(R_OUTER, 160);
    const floorMat = new THREE.MeshBasicMaterial({ map: floorTex });
    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.rotation.x = -Math.PI / 2;
    scene.add(floorMesh);

    const ceilingGeo = new THREE.CircleGeometry(R_OUTER, 160);
    const ceilingMat = new THREE.MeshBasicMaterial({
      color: 0x0b0d12,
      side: THREE.BackSide,
    });
    const ceilingMesh = new THREE.Mesh(ceilingGeo, ceilingMat);
    ceilingMesh.rotation.x = -Math.PI / 2;
    ceilingMesh.position.y = WALL_H;
    scene.add(ceilingMesh);

    // Load poster textures via TextureLoader, deduplicated across the 29 templates
    const manager = new THREE.LoadingManager();
    let loadedMarked = false;
    const markReady = () => {
      if (loadedMarked) return;
      loadedMarked = true;
      setIsLoaded(true);
      introRef.current = {
        started: true,
        done: prefersReducedMotion(),
        startTime: performance.now(),
      };
    };

    manager.onLoad = () => {
      if (typeof document !== "undefined" && document.fonts) {
        document.fonts.ready.then(markReady).catch(markReady);
      } else {
        markReady();
      }
    };
    const failsafeTimer = window.setTimeout(markReady, 3200);

    const loader = new THREE.TextureLoader(manager);
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const texCache = new Map<string, THREE.Texture>();
    const labelCache = new Map<string, THREE.CanvasTexture>();

    const getPosterTexture = (src: string) => {
      if (texCache.has(src)) return texCache.get(src)!;
      const tex = loader.load(src);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = maxAniso;
      texCache.set(src, tex);
      return tex;
    };

    const getLabelTexture = (tpl: Template) => {
      if (labelCache.has(tpl.id)) return labelCache.get(tpl.id)!;
      const tex = createPosterLabelTexture(tpl);
      labelCache.set(tpl.id, tex);
      return tex;
    };

    // Shared curved wall-hugging geometries so outer & inner walls have identical lighting
    const outerHaloGeo = createCurvedWallPlane(PW * 2.1, PH * 1.75, R_OUTER, true);
    const innerHaloGeo = createCurvedWallPlane(PW * 2.1, PH * 1.75, R_INNER, false);
    const haloMat = new THREE.MeshBasicMaterial({
      map: haloTex,
      transparent: true,
      depthWrite: false,
      fog: true,
    });
    const outerShadowGeo = createCurvedWallPlane(PW * 1.25, PH * 1.18, R_OUTER, true);
    const innerShadowGeo = createCurvedWallPlane(PW * 1.25, PH * 1.18, R_INNER, false);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
    });
    const frameGeo = new THREE.BoxGeometry(PW + 0.07, PH + 0.07, 0.06);
    const frameMat = new THREE.MeshBasicMaterial({ color: 0x3b3f4a });
    const printGeo = new THREE.PlaneGeometry(PW, PH);
    const labelGeo = new THREE.PlaneGeometry(1.42, (1.42 * 420) / 1024);

    // Shared curved overhead radial spotlight matching both walls identically in screen width & softness
    const outerSpotlightGeo = createCurvedWallPlane(PW * 2.55, PH * 2.18, R_OUTER, true);
    const innerSpotlightGeo = createCurvedWallPlane(PW * 2.68, PH * 2.18, R_INNER, false);
    const spotlightMat = new THREE.MeshBasicMaterial({
      map: spotlightTex,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
      fog: true,
      blending: THREE.AdditiveBlending,
    });

    const spotlightGroup = new THREE.Group();
    spotlightGroup.visible = false;
    const spotlightBeamMesh = new THREE.Mesh(outerSpotlightGeo, spotlightMat);
    spotlightBeamMesh.position.set(0, PY + 0.48, 0.015);
    spotlightBeamMesh.renderOrder = 2;
    spotlightGroup.add(spotlightBeamMesh);
    scene.add(spotlightGroup);

    const createdMaterials: THREE.Material[] = [
      outerWallMat,
      innerWallMat,
      floorMat,
      ceilingMat,
      haloMat,
      shadowMat,
      frameMat,
      spotlightMat,
    ];
    const createdSlots: PrintSlot[] = [];

    const buildPrintSlot = (
      tpl: Template,
      wall: "outer" | "inner",
      angle: number,
      idx: number
    ) => {
      const group = new THREE.Group();
      const radius = wall === "outer" ? R_OUTER - 0.02 : R_INNER + 0.02;
      const x = radius * Math.cos(angle);
      const z = radius * Math.sin(angle);
      group.position.set(x, 0, z);
      if (wall === "outer") {
        group.lookAt(0, 0, 0);
      } else {
        group.lookAt(x * 2, 0, z * 2);
      }

      const halo = new THREE.Mesh(
        wall === "outer" ? outerHaloGeo : innerHaloGeo,
        haloMat,
      );
      halo.position.set(0, PY + 0.05, 0.005);
      halo.renderOrder = 1;
      group.add(halo);

      const shadow = new THREE.Mesh(
        wall === "outer" ? outerShadowGeo : innerShadowGeo,
        shadowMat,
      );
      shadow.position.set(0.05, PY - 0.06, 0.01);
      shadow.renderOrder = 3;
      group.add(shadow);

      const frame = new THREE.Mesh(frameGeo, frameMat);
      frame.position.set(0, PY, 0.045);
      group.add(frame);

      const printMat = new THREE.MeshBasicMaterial({
        map: getPosterTexture(tpl.image),
      });
      createdMaterials.push(printMat);

      const printMesh = new THREE.Mesh(printGeo, printMat);
      printMesh.position.set(0, PY, 0.077);
      group.add(printMesh);

      const labelMat = new THREE.MeshBasicMaterial({
        map: getLabelTexture(tpl),
        transparent: true,
        depthWrite: false,
      });
      createdMaterials.push(labelMat);

      const labelMesh = new THREE.Mesh(labelGeo, labelMat);
      labelMesh.position.set(0.03, PY - PH / 2 - 0.38, 0.025);
      group.add(labelMesh);

      scene.add(group);
      const slot: PrintSlot = {
        mesh: printMesh,
        group,
        template: tpl,
        wall,
        angle,
        index: idx,
      };
      printMesh.userData.slot = slot;
      createdSlots.push(slot);
    };

    for (let s = 0; s < OUTER_COUNT; s++) {
      buildPrintSlot(
        TEMPLATES[s % TEMPLATES.length],
        "outer",
        (s * Math.PI * 2) / OUTER_COUNT,
        s
      );
    }

    for (let k = 0; k < INNER_COUNT; k++) {
      buildPrintSlot(
        TEMPLATES[(k + 12) % TEMPLATES.length],
        "inner",
        ((k + 0.5) * Math.PI * 2) / INNER_COUNT,
        k
      );
    }

    slotsRef.current = createdSlots;

    // Initial pose (restore facing last inspected poster if returning from /templates/[slug])
    const small = isPortraitSmall();
    let resumeSlug: string | null = null;
    try {
      resumeSlug = sessionStorage.getItem(GALLERY_LAST_SLUG_KEY);
      if (resumeSlug) {
        sessionStorage.removeItem(GALLERY_LAST_SLUG_KEY);
      }
    } catch {
      resumeSlug = null;
    }

    const resumeSlot = resumeSlug
      ? createdSlots.find(
          (s) => s.wall === "outer" && s.template.slug === resumeSlug,
        )
      : undefined;

    if (resumeSlot) {
      const focusPose = getFocusPose(resumeSlot, resumeSlot.angle, small);
      targetThRef.current = focusPose.th;
      poseRef.current = focusPose;
      focusedSlotRef.current = resumeSlot;
      lastInspectedTemplateRef.current = resumeSlot.template;
      queueMicrotask(() => {
        setFocusedTemplate(resumeSlot.template);
        setActiveWalkTemplate(resumeSlot.template);
      });
      router.prefetch(`/templates/${resumeSlot.template.slug}`);
      introRef.current.done = true;
    } else {
      const startD = small ? 0.14 + 0.9 * STEP_RAD : 0.14;
      const walkTarget = getWalkPose(small, startD);
      targetThRef.current = startD;
      poseRef.current = prefersReducedMotion()
        ? walkTarget
        : { ...walkTarget, th: startD + 0.16, r: walkTarget.r - 0.35 };
    }

    // Raycaster & interaction state
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const clickableMeshes = createdSlots.map((s) => s.mesh);

    let isDragging = false;
    let pointerDownPos = { x: 0, y: 0 };
    let pointerDownAngle = 0;
    let movedPastThreshold = false;
    let hoveredSlot: PrintSlot | null = null;
    let lastWalkLabelAngle = targetThRef.current;

    const raycastAt = (clientX: number, clientY: number): PrintSlot | null => {
      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return null;
      pointer.set(
        ((clientX - rect.left) / rect.width) * 2 - 1,
        -((clientY - rect.top) / rect.height) * 2 + 1
      );
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(clickableMeshes, false);
      return (hits[0]?.object?.userData?.slot as PrintSlot | undefined) || null;
    };

    const onWheel = (e: WheelEvent) => {
      if (viewModeRef.current !== "gallery") return;
      e.preventDefault();
      if (focusedSlotRef.current) {
        stepBackToWalk();
      }
      const delta = e.deltaMode === 1 ? e.deltaY * 33 : e.deltaY;
      targetThRef.current -= delta * 0.0016;
    };

    const onPointerDown = (e: PointerEvent) => {
      if (viewModeRef.current !== "gallery") return;
      isDragging = true;
      movedPastThreshold = false;
      pointerDownPos = { x: e.clientX, y: e.clientY };
      pointerDownAngle = targetThRef.current;
      container.style.cursor = "grabbing";
    };

    const onPointerMove = (e: PointerEvent) => {
      if (viewModeRef.current !== "gallery") return;

      if (isDragging) {
        const dx = e.clientX - pointerDownPos.x;
        const dy = e.clientY - pointerDownPos.y;
        if (Math.hypot(dx, dy) > 6) {
          if (!movedPastThreshold && focusedSlotRef.current) {
            stepBackToWalk();
            pointerDownAngle = targetThRef.current;
          }
          movedPastThreshold = true;
          const mult = isPortraitSmall() ? 0.0042 : 0.0022;
          const primaryDelta = Math.abs(dx) > Math.abs(dy) ? dx : dy;
          targetThRef.current = pointerDownAngle + primaryDelta * mult;
        }
        return;
      }

      // Hover feedback + OPEN THE PRINT pill when focused
      const hit = raycastAt(e.clientX, e.clientY);
      hoveredSlot = hit;
      container.style.cursor = hit ? "pointer" : "grab";

      if (
        focusedSlotRef.current &&
        hit &&
        hit === focusedSlotRef.current &&
        !isPortraitSmall()
      ) {
        setPillPos({ x: e.clientX, y: e.clientY, visible: true });
      } else if (!isPortraitSmall()) {
        setPillPos((p) => (p.visible ? { ...p, visible: false } : p));
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!isDragging) return;
      isDragging = false;
      container.style.cursor = hoveredSlot ? "pointer" : "grab";

      if (!movedPastThreshold && viewModeRef.current === "gallery") {
        const hit = raycastAt(e.clientX, e.clientY);
        if (hit) {
          if (focusedSlotRef.current && focusedSlotRef.current === hit) {
            const rect = renderer.domElement.getBoundingClientRect();
            const projected = getProjectedRect(hit.mesh, camera, rect);
            openTemplateDetailsPage(hit.template, projected);
          } else {
            glideToSlot(hit);
          }
        } else if (focusedSlotRef.current) {
          stepBackToWalk();
        }
      }
    };

    const canvasEl = renderer.domElement;
    canvasEl.addEventListener("wheel", onWheel, { passive: false });
    canvasEl.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);

    // Resize handling
    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.fov = w >= h ? 56 : 70;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(w, h);
    };
    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);

    // Animation loop
    let rafId = 0;
    let lastTime = performance.now();
    const posVec = new THREE.Vector3();
    const lookVec = new THREE.Vector3();

    const applyCameraPose = (p: Pose) => {
      const cosTh = Math.cos(p.th);
      const sinTh = Math.sin(p.th);
      posVec.set(p.r * cosTh, p.y, p.r * sinTh);

      const tanX = sinTh;
      const tanZ = -cosTh;
      const dirX = Math.cos(p.yaw) * tanX + Math.sin(p.yaw) * cosTh;
      const dirZ = Math.cos(p.yaw) * tanZ + Math.sin(p.yaw) * sinTh;

      camera.position.copy(posVec);
      lookVec.set(posVec.x + dirX, posVec.y + p.pitch, posVec.z + dirZ);
      camera.lookAt(lookVec);
    };

    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      if (viewModeRef.current !== "gallery") return;

      const curSmall = isPortraitSmall();
      const targetWalk = getWalkPose(curSmall, targetThRef.current);

      // Opening camera intro (1400ms expo out)
      if (introRef.current.started && !introRef.current.done) {
        const t = Math.min(1, (now - introRef.current.startTime) / 1400);
        const easeExpo = t === 1 ? 1 : 1 - Math.pow(2, -10 * t);
        const introStartTh = targetThRef.current + 0.16;
        const introStartR = targetWalk.r - 0.35;
        poseRef.current = {
          th: introStartTh + (targetWalk.th - introStartTh) * easeExpo,
          r: introStartR + (targetWalk.r - introStartR) * easeExpo,
          yaw: targetWalk.yaw,
          y: targetWalk.y,
          pitch: targetWalk.pitch,
        };
        if (t >= 1) introRef.current.done = true;
      } else if (glideRef.current.active) {
        // Focus or Step-back glide (0.95s with custom per-component curves)
        const rawT = Math.min(
          1,
          (now - glideRef.current.startTime) / glideRef.current.duration
        );
        const easeTh = 1 - Math.pow(1 - rawT, 4);
        const easeYaw = 1 - Math.pow(1 - rawT, 2);
        const easeRest = 1 - Math.pow(1 - rawT, 3);

        const from = glideRef.current.from;
        const to = glideRef.current.to;

        poseRef.current = {
          th: from.th + (to.th - from.th) * easeTh,
          yaw: from.yaw + (to.yaw - from.yaw) * easeYaw,
          r: from.r + (to.r - from.r) * easeRest,
          y: from.y + (to.y - from.y) * easeRest,
          pitch: from.pitch + (to.pitch - from.pitch) * easeRest,
        };

        if (rawT >= 1) {
          glideRef.current.active = false;
        }
      } else if (!focusedSlotRef.current) {
        // Exponential walking smoothing (~0.36s time constant)
        const lerpAlpha = prefersReducedMotion()
          ? 1
          : 1 - Math.exp(-dt / 0.36);
        poseRef.current.th += (targetThRef.current - poseRef.current.th) * lerpAlpha;
        poseRef.current.r += (targetWalk.r - poseRef.current.r) * lerpAlpha;
        poseRef.current.yaw += (targetWalk.yaw - poseRef.current.yaw) * lerpAlpha;
        poseRef.current.y += (targetWalk.y - poseRef.current.y) * lerpAlpha;
        poseRef.current.pitch += (targetWalk.pitch - poseRef.current.pitch) * lerpAlpha;

        // Track nearest outer poster for caption sync when moving significantly
        if (Math.abs(poseRef.current.th - lastWalkLabelAngle) > STEP_RAD * 0.6) {
          lastWalkLabelAngle = poseRef.current.th;
          const idx =
            ((Math.round(poseRef.current.th / STEP_RAD) % TEMPLATES.length) +
              TEMPLATES.length) %
            TEMPLATES.length;
          const nearest = TEMPLATES[idx];
          if (nearest) setActiveWalkTemplate(nearest);
        }
      }

      applyCameraPose(poseRef.current);

      // Show identical curved overhead gallery lamp on active middle poster (outer or inner wall)
      const activeSlot = focusedSlotRef.current;
      if (activeSlot && viewModeRef.current === "gallery") {
        const targetGeo =
          activeSlot.wall === "outer" ? outerSpotlightGeo : innerSpotlightGeo;
        if (spotlightBeamMesh.geometry !== targetGeo) {
          spotlightBeamMesh.geometry = targetGeo;
        }
        spotlightGroup.position.copy(activeSlot.group.position);
        spotlightGroup.quaternion.copy(activeSlot.group.quaternion);
        spotlightGroup.visible = true;
      } else {
        spotlightGroup.visible = false;
      }

      renderer.render(scene, camera);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      window.clearTimeout(failsafeTimer);
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      canvasEl.removeEventListener("wheel", onWheel);
      canvasEl.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);

      [
        outerWallGeo,
        innerWallGeo,
        floorGeo,
        ceilingGeo,
        outerHaloGeo,
        innerHaloGeo,
        outerShadowGeo,
        innerShadowGeo,
        frameGeo,
        printGeo,
        labelGeo,
        outerSpotlightGeo,
        innerSpotlightGeo,
      ].forEach((g) => g.dispose());
      [
        outerWallTex,
        innerWallTex,
        floorTex,
        haloTex,
        shadowTex,
        spotlightTex,
      ].forEach((t) => t.dispose());
      texCache.forEach((t) => t.dispose());
      labelCache.forEach((t) => t.dispose());
      createdMaterials.forEach((m) => m.dispose());

      renderer.dispose();
      if (canvasEl.parentNode === container) {
        container.removeChild(canvasEl);
      }
    };
  }, [glideToSlot, openTemplateDetailsPage, router, stepBackToWalk]);

  // Keyboard navigation (Arrow keys + Escape)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }

      if (e.key === "Escape") {
        if (focusedSlotRef.current) {
          stepBackToWalk();
        }
        return;
      }

      if (viewMode === "gallery") {
        if (e.key === "ArrowRight" || e.key === "ArrowDown") {
          e.preventDefault();
          stepSlot(1);
        } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
          e.preventDefault();
          stepSlot(-1);
        }
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [stepBackToWalk, stepSlot, viewMode]);

  const displayCaption = focusedTemplate || activeWalkTemplate;

  return (
    <div className="relative">
      {/* ============================================================== */}
      {/* 1. WEBGL 3D CURVED GALLERY PASSAGE (GALLERY MODE) */}
      {/* ============================================================== */}
      <section
        ref={gallerySectionRef}
        aria-label="3D Curved Poster Gallery Passage"
        className={`fixed inset-x-0 top-16 sm:top-20 bottom-[56px] md:bottom-0 z-20 overflow-hidden bg-[#08090B] transition-opacity duration-300 ${
          viewMode === "gallery"
            ? "opacity-100 pointer-events-auto"
            : "opacity-0 pointer-events-none invisible"
        }`}
      >
        {/* Three.js Canvas Mount */}
        <div
          ref={canvasHostRef}
          className="absolute inset-0 w-full h-full touch-none cursor-grab select-none"
        />

        {/* Loading Veil */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 z-30 bg-[#08090B] transition-opacity duration-900 ease-out flex flex-col items-center justify-center gap-3 ${
            isLoaded ? "opacity-0" : "opacity-100"
          }`}
        >
          <div className="h-8 w-8 rounded-full border-2 border-brand border-t-transparent animate-spin" />
          <span className="text-[11px] font-mono uppercase tracking-[0.25em] text-neutral-400">
            Entering Atelier Gallery…
          </span>
        </div>

        {/* Gallery Overlay UI (.gui) */}
        <div className="pointer-events-none absolute inset-0 z-20">
          {/* Left Navigation Arrows */}
          <div className="pointer-events-auto absolute left-4 bottom-4 sm:left-7 sm:top-[38%] sm:bottom-auto flex flex-row sm:flex-col gap-2.5">
            <button
              type="button"
              onClick={() => stepSlot(-1)}
              aria-label="Previous Poster"
              className="flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-full border border-white/25 bg-black/60 text-white backdrop-blur-md transition-all duration-250 hover:bg-brand hover:border-brand cursor-pointer shadow-lg"
            >
              <ArrowLeft size={18} />
            </button>
            <button
              type="button"
              onClick={() => stepSlot(1)}
              aria-label="Next Poster"
              className="flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-full border border-white/25 bg-black/60 text-white backdrop-blur-md transition-all duration-250 hover:bg-brand hover:border-brand cursor-pointer shadow-lg"
            >
              <ArrowRight size={18} />
            </button>
          </div>

          {/* Right Hint Lines + Quick Focus Action (constrained left of top-right mobile pill) */}
          <div className="absolute top-3 left-4 sm:top-auto sm:left-auto sm:right-7 sm:bottom-44 text-left sm:text-right max-w-[52vw] sm:max-w-xs space-y-1 sm:space-y-0.5">
            <div className="overflow-hidden">
              <p className="text-[10px] font-mono uppercase tracking-[0.12em] sm:tracking-[0.14em] text-neutral-300 leading-snug sm:leading-relaxed">
                {focusedTemplate
                  ? "Tap poster to open"
                  : "Drag or scroll to walk"}
              </p>
            </div>
            <div className="overflow-hidden">
              <p className="text-[10px] font-mono uppercase tracking-[0.12em] sm:tracking-[0.14em] text-neutral-400 leading-snug sm:leading-relaxed">
                {focusedTemplate
                  ? "Tap empty space to back"
                  : "Tap any template to zoom"}
              </p>
            </div>

            {focusedTemplate && (
              <div className="pointer-events-auto pt-1 flex sm:justify-end gap-2">
                <button
                  type="button"
                  onClick={() => toggleTemplate(focusedTemplate.id)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[10px] font-mono font-bold uppercase tracking-wider transition-all cursor-pointer shadow-lg ${
                    selectedTemplates.includes(focusedTemplate.id)
                      ? "bg-emerald-500 text-black"
                      : "bg-brand text-white hover:bg-brand-hover"
                  }`}
                >
                  {selectedTemplates.includes(focusedTemplate.id) ? (
                    <>
                      <Check size={12} strokeWidth={3} />
                      <span>Selected</span>
                    </>
                  ) : (
                    <>
                      <Plus size={12} strokeWidth={2.5} />
                      <span>Select for Studio</span>
                    </>
                  )}
                </button>
              </div>
            )}
          </div>

          {/* Desktop Bottom-Right GALLERY / LIST Toggle Pill */}
          <div className="hidden sm:block pointer-events-auto absolute right-7 bottom-32">
            <div className="inline-flex items-center gap-1 rounded-full border border-white/25 bg-black/75 p-1 backdrop-blur-xl shadow-xl">
              <button
                type="button"
                onClick={() => setViewMode("gallery")}
                className="inline-flex items-center gap-1.5 rounded-full bg-brand px-3.5 py-1.5 text-[10px] font-mono font-bold uppercase tracking-[0.14em] text-white cursor-pointer transition-colors"
              >
                <Layers size={11} />
                <span>Gallery</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode("list")}
                className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[10px] font-mono font-semibold uppercase tracking-[0.14em] text-neutral-300 hover:text-white cursor-pointer transition-colors"
              >
                <LayoutGrid size={11} />
                <span>List</span>
              </button>
            </div>
          </div>

          {/* Bottom-Left Editorial Caption Block */}
          <div className="hidden sm:block absolute left-7 bottom-7 max-w-[78vw] pointer-events-none">
            <div className="overflow-hidden mb-1">
              <p className="text-[11px] font-mono uppercase tracking-[0.16em] text-brand font-semibold">
                {focusedTemplate ? "FOCUSED EDITION" : "YOU ARE WALKING PAST"} ·{" "}
                <span className="text-neutral-300">{displayCaption.category}</span>
              </p>
            </div>

            <div className="flex items-end gap-6">
              <h1 className="font-heading font-bold uppercase text-white leading-[0.84] tracking-tight text-5xl md:text-7xl lg:text-[6.2rem] drop-shadow-[0_10px_30px_rgba(0,0,0,0.8)]">
                CAR GALLERY
              </h1>

              {/* <button
                type="button"
                onClick={() => setViewMode("list")}
                className="pointer-events-auto mb-2 pb-1 border-b border-white/60 hover:border-brand text-[11px] font-mono uppercase tracking-[0.14em] text-white hover:text-brand transition-colors cursor-pointer whitespace-nowrap"
              >
                ENTER THE COLLECTION →
              </button> */}
            </div>
          </div>

          {/* Mobile Compact Caption Bar */}
          <div className="sm:hidden absolute left-4 right-4 bottom-20 pointer-events-none">
            <p className="text-[10px] font-mono uppercase tracking-[0.14em] text-brand font-semibold truncate">
              {displayCaption.category}
            </p>
            <h2 className="font-heading text-3xl font-bold uppercase text-white leading-[0.88] tracking-tight mt-0.5 truncate">
              {displayCaption.name}
            </h2>
            <button
              type="button"
              onClick={() => setViewMode("list")}
              className="pointer-events-auto mt-2 inline-block pb-0.5 border-b border-white/60 text-[10px] font-mono uppercase tracking-[0.14em] text-white"
            >
              ENTER THE COLLECTION →
            </button>
          </div>
        </div>

        {/* Floating Cursor Pill: OPEN THE PRINT */}
        {focusedTemplate && (
          <div
            aria-hidden="true"
            style={{
              left: `${pillPos.x}px`,
              top: `${pillPos.y}px`,
            }}
            className={`pointer-events-none fixed -translate-x-1/2 -translate-y-1/2 z-40 rounded-full border border-white/25 bg-[#0E1015]/95 px-3.5 py-1.5 text-[10px] font-mono font-bold uppercase tracking-[0.16em] text-white backdrop-blur-md shadow-2xl transition-opacity duration-150 ${
              pillPos.visible ? "opacity-100" : "opacity-0"
            }`}
          >
            OPEN THE PRINT
          </div>
        )}
      </section>

      {/* Mobile Consistent Fixed GALLERY | LIST Pill Toggle (stays anchored top-right in both views) */}
      <div className="sm:hidden fixed top-[76px] right-4 z-30 pointer-events-auto">
        <div className="inline-flex items-center gap-1 rounded-full border border-white/25 bg-black/80 p-1 backdrop-blur-xl shadow-xl">
          <button
            type="button"
            onClick={returnToRoom}
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[10px] font-mono uppercase tracking-[0.14em] cursor-pointer transition-colors ${
              viewMode === "gallery"
                ? "bg-brand font-bold text-white"
                : "font-semibold text-neutral-300 hover:text-white"
            }`}
          >
            <Layers size={11} />
            <span>Gallery</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode("list")}
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[10px] font-mono uppercase tracking-[0.14em] cursor-pointer transition-colors ${
              viewMode === "list"
                ? "bg-brand font-bold text-white"
                : "font-semibold text-neutral-300 hover:text-white"
            }`}
          >
            <LayoutGrid size={11} />
            <span>List</span>
          </button>
        </div>
      </div>

      {/* ============================================================== */}
      {/* 2. LIST VIEW (ALL 29 TEMPLATES FILTERABLE GRID)                */}
      {/* ============================================================== */}
      {viewMode === "list" && (
        <div className="py-6 sm:py-8 lg:py-12 animate-in fade-in duration-300">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-12">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6 sm:mb-8 lg:mb-10">
              <div className="pr-40 sm:pr-0">
                <h1 className="text-2xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-white font-heading uppercase leading-[1.08]">
                  Poster Templates
                </h1>
                <p className="mt-2 text-xs sm:text-sm md:text-base text-neutral-400 max-w-3xl leading-relaxed">
                  Choose from our premium automotive poster designs. Turn your machine photograph into a museum-grade archival edition.
                </p>
              </div>

              {/* Desktop Persistent GALLERY | LIST Pill Toggle */}
              <div className="hidden sm:inline-flex items-center gap-1 rounded-full border border-white/25 bg-black/75 p-1 backdrop-blur-xl shadow-xl self-auto shrink-0">
                <button
                  type="button"
                  onClick={returnToRoom}
                  className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[10px] font-mono font-semibold uppercase tracking-[0.14em] text-neutral-300 hover:text-white cursor-pointer transition-colors"
                >
                  <Layers size={11} />
                  <span>Gallery</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("list")}
                  className="inline-flex items-center gap-1.5 rounded-full bg-brand px-3.5 py-1.5 text-[10px] font-mono font-bold uppercase tracking-[0.14em] text-white cursor-pointer transition-colors"
                >
                  <LayoutGrid size={11} />
                  <span>List</span>
                </button>
              </div>
            </div>

            <TemplateGrid hideTunnelBanner />
          </div>
        </div>
      )}

      {/* Keep Studio Selection Bar accessible in Gallery mode too */}
      {viewMode === "gallery" && <TemplateSelectionBar />}
    </div>
  );
}
