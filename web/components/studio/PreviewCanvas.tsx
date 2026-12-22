"use client";

import type { StudioConfig } from "@/components/studio/studio-config";
import { apparelViewSrc, hasApparelSideView } from "@/components/studio/apparel-views";
import { availablePrintSides, printSideLabel } from "@/components/studio/print-sides";
import {
  CANVAS_H,
  CANVAS_W,
  containsRect,
  clipPrintSurface,
  hitRect,
  insetRect,
  printBox,
  productRect,
  productSurface,
  rectsOverlap,
  type Rect,
} from "@/components/studio/print-zone";
import { drawEditedImage } from "@/components/studio/image-edit";
import { changePrintSide, patchLayers, removeLayers, sideLayers, syncLegacyFields } from "@/components/studio/layers";
import { boxToLayer, constrainTextToZone, layerWorldBox, snapArtworkToPrintCenter, snapLayer, type Guide } from "@/components/studio/snap";
import { fontFamily, STUDIO_PRODUCT_SRC, VIEW_ZOOM_MAX, VIEW_ZOOM_MIN, type StudioLayer, type StudioState } from "@/components/studio/types";
import { useAppCopy } from "@/components/landing/LandingLocale";
import { Eye, Grid3X3, Maximize2, MousePointer2, Redo2, RotateCcw, Undo2, ZoomIn, ZoomOut } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type MutableRefObject } from "react";

type Props = {
  state: StudioState;
  config: StudioConfig;
  mode: "edit" | "customer";
  onModeChange: (mode: "edit" | "customer") => void;
  onChange: (fn: (current: StudioState) => StudioState, record?: boolean) => void;
  onBeginHistory: () => void;
  onUndo: () => void;
  onRedo: () => void;
  canUndo: boolean;
  canRedo: boolean;
  snapshotRef: MutableRefObject<(() => string | null) | null>;
  mockupRef: MutableRefObject<((side: StudioState["printSide"]) => Promise<Blob | null>) | null>;
};

type Handle = "nw" | "ne" | "sw" | "se" | "rot";
type DragMode =
  | { type: "none" }
  | { type: "pan"; x: number; y: number; panX: number; panY: number }
  | { type: "move"; ids: string[]; ox: number; oy: number; origins: Record<string, { x: number; y: number }> }
  | { type: "resize"; id: string; handle: Handle; origin: StudioLayer; start: { x: number; y: number } }
  | { type: "rotate"; id: string; cx: number; cy: number; startAng: number; origin: number }
  | { type: "marquee"; x: number; y: number; cx: number; cy: number };

const HANDLE = 8;

function backMockupSrc(frontSrc: string) { return apparelViewSrc(frontSrc, "back"); }

function wrapCanvasText(ctx: CanvasRenderingContext2D, value: string, maxWidth: number) {
  const words = value.trim().split(/\s+/).filter(Boolean).flatMap(word => {
    const pieces: string[] = [];
    let part = "";
    for (const char of Array.from(word)) {
      if (part && ctx.measureText(part + char).width > maxWidth) { pieces.push(part); part = ""; }
      part += char;
    }
    if (part) pieces.push(part);
    return pieces;
  });
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word;
    if (line && ctx.measureText(candidate).width > maxWidth) {
      lines.push(line);
      line = word;
    } else {
      line = candidate;
    }
  }
  if (line) lines.push(line);
  return lines;
}

// Transfer the photograph's local luminance onto the artwork only. Keeping the
// photo outside the artwork mask preserves clean edges and avoids ghost seams.
function applySurfaceTexture(art: HTMLCanvasElement, image: HTMLImageElement, zone: Rect, product: Rect) {
  // Limit the texture pass to preview resolution to keep dragging responsive.
  const ratio = Math.min(1, 720 / Math.max(art.width, art.height));
  const layer = document.createElement("canvas");
  layer.width = Math.max(1, Math.round(art.width * ratio));
  layer.height = Math.max(1, Math.round(art.height * ratio));
  const layerContext = layer.getContext("2d", { willReadFrequently: true });
  if (!layerContext) return;
  layerContext.drawImage(art, 0, 0, layer.width, layer.height);
  const ctx = art.getContext("2d");
  const sample = document.createElement("canvas");
  sample.width = layer.width;
  sample.height = layer.height;
  const light = sample.getContext("2d", { willReadFrequently: true });
  if (!ctx || !light) return;
  try {
    light.drawImage(image, (zone.x - product.x) / product.w * image.naturalWidth,
      (zone.y - product.y) / product.h * image.naturalHeight,
      zone.w / product.w * image.naturalWidth, zone.h / product.h * image.naturalHeight,
      0, 0, layer.width, layer.height);
    const source = light.getImageData(0, 0, layer.width, layer.height).data;
    const pixels = layerContext.getImageData(0, 0, layer.width, layer.height);
    let sum = 0, count = 0;
    for (let i = 0; i < source.length; i += 16) {
      if (source[i + 3] < 128) continue;
      sum += source[i] * .2126 + source[i + 1] * .7152 + source[i + 2] * .0722;
      count++;
    }
    const mean = Math.max(35, count ? sum / count : 180);
    for (let i = 0; i < pixels.data.length; i += 4) {
      if (!pixels.data[i + 3] || source[i + 3] < 128) continue;
      const lum = source[i] * .2126 + source[i + 1] * .7152 + source[i + 2] * .0722;
      const shade = Math.max(.72, Math.min(1.14, 1 + (lum / mean - 1) * .55));
      for (let c = 0; c < 3; c++) pixels.data[i + c] = Math.min(255, pixels.data[i + c] * shade);
    }
    layerContext.putImageData(pixels, 0, 0);
    ctx.clearRect(0, 0, art.width, art.height);
    ctx.drawImage(layer, 0, 0, art.width, art.height);
  } catch {
    // Cross-origin product photos may not permit pixel access.
  }
}

// Fade only the outer print edges in the preview. The production artwork
// remains untouched. Rounded products need a wider lateral falloff.
function featherPreviewEdges(art: HTMLCanvasElement, surface: ReturnType<typeof productSurface>) {
  const ctx = art.getContext("2d");
  if (!ctx) return;
  const curved = surface === "cylinder" || surface === "tapered" || surface === "cap";
  const side = curved ? 0.075 : 0.035;
  const vertical = curved ? 0.035 : 0.025;
  const { width, height } = art;
  ctx.save();
  ctx.globalCompositeOperation = "destination-in";
  const horizontalFade = ctx.createLinearGradient(0, 0, width, 0);
  horizontalFade.addColorStop(0, "rgba(0,0,0,0)");
  horizontalFade.addColorStop(side * .35, "rgba(0,0,0,0.45)");
  horizontalFade.addColorStop(side, "rgba(0,0,0,1)");
  horizontalFade.addColorStop(1 - side, "rgba(0,0,0,1)");
  horizontalFade.addColorStop(1 - side * .35, "rgba(0,0,0,0.45)");
  horizontalFade.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = horizontalFade;
  ctx.fillRect(0, 0, width, height);
  const verticalFade = ctx.createLinearGradient(0, 0, 0, height);
  verticalFade.addColorStop(0, "rgba(0,0,0,0)");
  verticalFade.addColorStop(vertical, "rgba(0,0,0,1)");
  verticalFade.addColorStop(1 - vertical, "rgba(0,0,0,1)");
  verticalFade.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = verticalFade;
  ctx.fillRect(0, 0, width, height);
  ctx.restore();
}

// Composite in a local buffer so the product's alpha silhouette also masks
// curved projections. This keeps ink off transparent handles and cutouts.
function compositeProductArtwork(
  ctx: CanvasRenderingContext2D, art: HTMLCanvasElement, image: HTMLImageElement,
  zone: Rect, product: Rect, surface: ReturnType<typeof productSurface>,
) {
  const buffer = document.createElement("canvas");
  const scale = Math.min(2, 1600 / Math.max(zone.w, zone.h));
  buffer.width = Math.max(1, Math.ceil(zone.w * scale));
  buffer.height = Math.max(1, Math.ceil(zone.h * scale));
  const local = buffer.getContext("2d");
  if (!local) return;
  local.setTransform(buffer.width / zone.w, 0, 0, buffer.height / zone.h,
    -zone.x * buffer.width / zone.w, -zone.y * buffer.height / zone.h);
  local.save();
  if (/\/mug-photo\.png(?:\?.*)?$/i.test(image.src)) clipCatalogBody(local, image.src, product);
  else clipPrintSurface(local, zone, surface);
  if (["cylinder", "tapered", "cap"].includes(surface)) projectSurface(local, art, zone, surface);
  else local.drawImage(art, zone.x, zone.y, zone.w, zone.h);
  local.restore();
  local.globalCompositeOperation = "destination-in";
  local.drawImage(image, product.x, product.y, product.w, product.h);
  ctx.drawImage(buffer, zone.x, zone.y, zone.w, zone.h);
}

// Project the flat artwork around the visible cylindrical surface for the
// customer preview. The editing canvas remains in flat print coordinates.
function projectSurface(ctx: CanvasRenderingContext2D, artwork: HTMLCanvasElement, zone: Rect, surface: ReturnType<typeof productSurface>) {
  const slices = 160;
  const curve = surface === "tapered" ? 1.18 : surface === "cap" ? 0.95 : 1.3;
  const denominator = Math.sin(curve);
  // Horizontal bands let the print narrow toward the base of a pot or cap.
  const bands = surface === "cylinder" ? 1 : 12;
  for (let band = 0; band < bands; band++) for (let i = 0; i < slices; i++) {
    const a = i / slices, b = (i + 1) / slices;
    const project = (u: number) => (Math.sin((u * 2 - 1) * curve) / denominator + 1) / 2;
    const v = (band + 0.5) / bands;
    const scale = surface === "tapered" ? 1 - 0.22 * v : surface === "cap" ? 0.74 + 0.25 * Math.sin(v * Math.PI * 0.8) : 1 - 0.035 * v;
    const width = zone.w * scale;
    const left = zone.x + (zone.w - width) / 2 + project(a) * width;
    const right = zone.x + (zone.w - width) / 2 + project(b) * width;
    const bow = (1 - Math.pow((a + b) - 1, 2)) * zone.h * 0.025;
    ctx.drawImage(artwork, a * artwork.width, band * artwork.height / bands, artwork.width / slices, artwork.height / bands,
      left, zone.y + band * zone.h / bands + bow, right - left + 0.6, zone.h / bands + 0.6);
  }
}

// The mug's handle and rim are outside the printable ceramic body. Coordinates
// refer to the catalog photograph, including its transparent padding.
function clipCatalogBody(ctx: CanvasRenderingContext2D, src: string, product: Rect) {
  if (!/\/mug-photo\.png(?:\?.*)?$/i.test(src)) return;
  const x = (n: number) => product.x + n * product.w;
  const y = (n: number) => product.y + n * product.h;
  ctx.beginPath();
  ctx.moveTo(x(.145), y(.166));
  ctx.bezierCurveTo(x(.27), y(.197), x(.56), y(.197), x(.696), y(.166));
  ctx.lineTo(x(.687), y(.792));
  ctx.bezierCurveTo(x(.68), y(.855), x(.59), y(.864), x(.42), y(.867));
  ctx.bezierCurveTo(x(.25), y(.864), x(.15), y(.854), x(.145), y(.792));
  ctx.closePath();
  ctx.clip();
}

const photoBounds = new WeakMap<HTMLImageElement, Rect>();
function visiblePhotoBounds(image: HTMLImageElement): Rect {
  const cached = photoBounds.get(image);
  if (cached) return cached;
  const size = 128;
  const sample = document.createElement("canvas");
  sample.width = sample.height = size;
  const context = sample.getContext("2d");
  let bounds: Rect = { x: 0, y: 0, w: 1, h: 1 };
  if (context) {
    try {
      context.drawImage(image, 0, 0, size, size);
      const pixels = context.getImageData(0, 0, size, size).data;
      let left = size, top = size, right = -1, bottom = -1;
      for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
        if (pixels[(y * size + x) * 4 + 3] < 32) continue;
        left = Math.min(left, x); top = Math.min(top, y);
        right = Math.max(right, x); bottom = Math.max(bottom, y);
      }
      if (right >= left) bounds = { x: left / size, y: top / size, w: (right - left + 1) / size, h: (bottom - top + 1) / size };
    } catch { /* Remote images may not allow pixel access. */ }
  }
  photoBounds.set(image, bounds);
  return bounds;
}

export function PreviewCanvas({ state, config, mode, onModeChange, onChange, onBeginHistory, onUndo, onRedo, canUndo, canRedo, snapshotRef, mockupRef }: Props) {
  const t = useAppCopy();
  const [showGrid, setShowGrid] = useState(false);
  const gridRef = useRef(showGrid);
  gridRef.current = showGrid;
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const productRef = useRef<HTMLImageElement | null>(null);
  const imageCache = useRef(new Map<string, HTMLImageElement>());
  const dragRef = useRef<DragMode>({ type: "none" });
  const guidesRef = useRef<Guide[]>([]);
  const pinchRef = useRef<number | null>(null);
  const spaceRef = useRef(false);
  const rafRef = useRef<number>(0);
  const liveRef = useRef(state);
  liveRef.current = state;
  const stateRef = useRef(state);
  stateRef.current = state;
  const configRef = useRef(config);
  configRef.current = config;
  const exportModeRef = useRef(false);
  const mockupExportRef = useRef(false);
  const displayedMockupSrc = apparelViewSrc(config.optionSet.mockupSrc || STUDIO_PRODUCT_SRC, state.printSide);

  const ensureSize = useCallback((ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement) => {
    const dpr = window.devicePixelRatio || 1;
    const nextW = Math.round(CANVAS_W * dpr);
    const nextH = Math.round(CANVAS_H * dpr);
    if (canvas.width !== nextW || canvas.height !== nextH) {
      canvas.width = nextW;
      canvas.height = nextH;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }, []);

  function worldFromClient(clientX: number, clientY: number, current = stateRef.current) {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const sx = ((clientX - rect.left) / rect.width) * CANVAS_W;
    const sy = ((clientY - rect.top) / rect.height) * CANVAS_H;
    return {
      x: (sx - CANVAS_W / 2 - current.panX) / current.zoom + CANVAS_W / 2,
      y: (sy - CANVAS_H / 2 - current.panY) / current.zoom + CANVAS_H / 2,
    };
  }

  function currentZone(): Rect | null {
    const productImg = productRef.current;
    if (!productImg?.complete || !productImg.naturalWidth) return null;
    return printBox(productRect(productImg), configRef.current.optionSet, stateRef.current.printSide);
  }

  function livePatch(fn: (current: StudioState) => StudioState) {
    liveRef.current = syncLegacyFields(fn(liveRef.current));
    stateRef.current = liveRef.current;
    draw();
    if (!rafRef.current) {
      rafRef.current = window.requestAnimationFrame(() => {
        rafRef.current = 0;
        onChange(() => liveRef.current, false);
      });
    }
  }

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    const initialContext = canvas?.getContext("2d");
    if (!canvas || !initialContext) return;
    let ctx: CanvasRenderingContext2D = initialContext;
    ensureSize(ctx, canvas);
    const current = stateRef.current;
    const cfg = configRef.current;
    ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
    if (mockupExportRef.current) {
      const bg = ctx.createLinearGradient(0, 0, CANVAS_W, CANVAS_H);
      bg.addColorStop(0, "#f6f3ef"); bg.addColorStop(1, "#e5e0d9");
      ctx.fillStyle = bg; ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    } else if (!cfg.settings.transparentBg && exportModeRef.current) {
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    }

    ctx.save();
    ctx.translate(CANVAS_W / 2 + current.panX, CANVAS_H / 2 + current.panY);
    ctx.scale(current.zoom, current.zoom);
    ctx.translate(-CANVAS_W / 2, -CANVAS_H / 2);

    const productImg = productRef.current;
    let product: Rect | null = null;
    if (productImg?.complete && productImg.naturalWidth) {
      product = productRect(productImg);
      {
        const bounds = visiblePhotoBounds(productImg);
        // Fit the visible product, excluding transparent padding in the PNG.
        const scale = Math.min(
          (CANVAS_W * 0.91) / (product.w * bounds.w),
          (CANVAS_H * 0.92) / (product.h * bounds.h),
        );
        const w = product.w * scale, h = product.h * scale;
        product = { x: CANVAS_W / 2 - (bounds.x + bounds.w / 2) * w,
          y: CANVAS_H / 2 - (bounds.y + bounds.h / 2) * h, w, h };
      }
      ctx.save();
      if (!exportModeRef.current || mockupExportRef.current) {
        ctx.shadowColor = "rgba(16, 39, 26, 0.30)";
        ctx.shadowBlur = 28;
        ctx.shadowOffsetX = 8;
        ctx.shadowOffsetY = 17;
      }
      ctx.drawImage(productImg, product.x, product.y, product.w, product.h);
      ctx.restore();
    }
    const zone = product ? printBox(product, cfg.optionSet, current.printSide) : null;
    const surface = productSurface(cfg.optionSet.mockupSrc);
    if (zone && !exportModeRef.current && mode === "edit") {
      if (gridRef.current) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(zone.x, zone.y, zone.w, zone.h);
        ctx.clip();
        ctx.strokeStyle = "rgba(34,197,94,.42)";
        ctx.lineWidth = 1;
        for (let i = 1; i < 10; i++) {
          ctx.beginPath();
          ctx.moveTo(zone.x + zone.w * i / 10, zone.y);
          ctx.lineTo(zone.x + zone.w * i / 10, zone.y + zone.h);
          ctx.moveTo(zone.x, zone.y + zone.h * i / 10);
          ctx.lineTo(zone.x + zone.w, zone.y + zone.h * i / 10);
          ctx.stroke();
        }
        ctx.restore();
      }
      ctx.save();
      ctx.setLineDash([8, 6]);
      ctx.strokeStyle = current.selectedIds.length ? "rgba(255,255,255,0.35)" : "rgba(34,197,94,0.7)";
      ctx.lineWidth = 2;
      ctx.strokeRect(zone.x, zone.y, zone.w, zone.h);
      ctx.restore();
      const safe = insetRect(zone, Math.min(zone.w, zone.h) * (cfg.settings.safetyMm / 80));
      ctx.save();
      ctx.setLineDash([4, 6]);
      ctx.strokeStyle = "rgba(16,185,129,0.45)";
      ctx.strokeRect(safe.x, safe.y, safe.w, safe.h);
      ctx.restore();
    }

    if (zone) {
      const destination = ctx;
      let artwork: HTMLCanvasElement | null = null;
      if ((!exportModeRef.current || mockupExportRef.current) && productImg && product) {
        artwork = document.createElement("canvas");
        artwork.width = Math.ceil(zone.w * 2);
        artwork.height = Math.ceil(zone.h * 2);
        const artContext = artwork.getContext("2d");
        if (artContext) {
          artContext.scale(2, 2);
          artContext.translate(-zone.x, -zone.y);
          ctx = artContext;
        } else artwork = null;
      }
      for (const layer of sideLayers(current)) {
        if (!layer.visible) continue;
        const box = layerWorldBox(zone, layer);
        ctx.save();
        if (layer.kind !== "image") ctx.globalAlpha = Math.max(0, Math.min(1, layer.opacity));
        clipPrintSurface(ctx, zone, surface);
        ctx.translate(box.x + box.w / 2, box.y + box.h / 2);
        if (cfg.optionSet.rotateEnabled) ctx.rotate((layer.rotation * Math.PI) / 180);
        if (layer.kind === "image" && (layer.originalSrc || layer.src)) {
          const url = layer.originalSrc || layer.src || "";
          const img = imageCache.current.get(url);
          if (img?.complete) {
            ctx.globalCompositeOperation = "source-over";
            drawEditedImage(ctx, img, layer, { x: -box.w / 2, y: -box.h / 2, w: box.w, h: box.h });
          }
        } else if (layer.kind === "clipart" && layer.clipartId) {
          const src = cfg.settings.cliparts.find((item) => item.id === layer.clipartId)?.dataUrl;
          const img = src ? imageCache.current.get(src) : null;
          if (img?.complete) {
            ctx.globalCompositeOperation = "source-over";
            ctx.drawImage(img, -box.w / 2, -box.h / 2, box.w, box.h);
          }
        } else if (layer.kind === "text" && layer.text.trim()) {
          const custom = cfg.settings.customFonts.find((font) => font.id === layer.customFontId);
          let px = Math.max(cfg.settings.minFontPx, layer.fontSize);
          ctx.globalCompositeOperation = "source-over";
          ctx.fillStyle = layer.color;
          const configuredFamily = fontFamily(layer.fontId, custom?.name ?? null);
          const familyVariable = /^var\((--[\w-]+)/.exec(configuredFamily)?.[1];
          const canvasFamily = familyVariable ? getComputedStyle(document.body).getPropertyValue(familyVariable).trim() : configuredFamily;
          const weight = layer.bold ? Math.max(layer.fontWeight, 700) : layer.fontWeight;
          const maxWidth = Math.max(1, box.w - Math.min(12, box.w * 0.1));
          const maxHeight = Math.max(1, box.h - Math.min(8, box.h * 0.1));
          let lines: string[] = [];
          let lineHeight = px * 1.16;
          do {
            ctx.font = `${layer.italic ? "italic " : ""}${weight} ${px}px ${canvasFamily || "sans-serif"}`;
            lines = wrapCanvasText(ctx, layer.text, maxWidth);
            lineHeight = px * 1.16;
            if (lines.length * lineHeight <= maxHeight || px <= 1) break;
            px = Math.max(1, px - 1);
          } while (true);
          ctx.font = `${layer.italic ? "italic " : ""}${weight} ${px}px ${canvasFamily || "sans-serif"}`;
          ctx.textAlign = layer.align;
          ctx.textBaseline = "middle";
          ctx.shadowBlur = 0;
          if (cfg.optionSet.curvedText && layer.text.length <= 12 && box.h >= 150 && box.w >= 150) {
            const chars = Array.from(layer.text);
            chars.forEach((char, index) => {
              const angle = (index - chars.length / 2) * 0.18;
              ctx.save();
              ctx.rotate(angle);
              ctx.fillText(char, 0, -70);
              ctx.restore();
            });
          } else {
            const startY = -((lines.length - 1) * lineHeight) / 2;
            const x = layer.align === "left" ? -box.w / 2 + 6 : layer.align === "right" ? box.w / 2 - 6 : 0;
            lines.forEach((line, index) => ctx.fillText(line, x, startY + index * lineHeight, maxWidth));
          }
          ctx.shadowBlur = 0;
        } else if (layer.kind === "shape") {
          ctx.globalCompositeOperation = "source-over";
          ctx.fillStyle = layer.color;
          if (layer.clipartId === "circle") {
            ctx.beginPath();
            ctx.ellipse(0, 0, box.w / 2, box.h / 2, 0, 0, Math.PI * 2);
            ctx.fill();
          } else if (layer.clipartId === "triangle") {
            ctx.beginPath();
            ctx.moveTo(0, -box.h / 2);
            ctx.lineTo(box.w / 2, box.h / 2);
            ctx.lineTo(-box.w / 2, box.h / 2);
            ctx.closePath();
            ctx.fill();
          } else ctx.fillRect(-box.w / 2, -box.h / 2, box.w, box.h);
        }
        ctx.restore();

      }

      if (artwork) {
        ctx = destination;
        let composited = false;
        try {
          if (productImg && product) applySurfaceTexture(artwork, productImg, zone, product);
          featherPreviewEdges(artwork, surface);
          if (productImg?.complete && productImg.naturalWidth && product &&
            Number.isFinite(zone.w) && Number.isFinite(zone.h) && zone.w > 0 && zone.h > 0) {
            compositeProductArtwork(ctx, artwork, productImg, zone, product, surface);
            composited = true;
          }
        } catch (error) {
          console.warn("Studio preview compositing failed; using simple rendering.", error);
        }
        if (!composited) {
          ctx.save();
          clipPrintSurface(ctx, zone, surface);
          ctx.drawImage(artwork, zone.x, zone.y, zone.w, zone.h);
          ctx.restore();
        }
      }

      // Lighting is already transferred to artwork before compositing. Avoid
      // painting a rectangular lighting layer over the photograph.

      // Draw selection controls after the lighting pass so handles stay crisp.
      if (!exportModeRef.current && mode === "edit") {
        for (const layer of sideLayers(current)) {
          if (!layer.visible) continue;
          const box = layerWorldBox(zone, layer);
          const selected = current.selectedIds.includes(layer.id);
          const overflow = !containsRect(zone, box, 2);
          if (!(selected || overflow)) continue;
          ctx.save();
          ctx.strokeStyle = overflow ? "#F59E0B" : "#22c55e";
          ctx.lineWidth = 2;
          ctx.strokeRect(box.x, box.y, box.w, box.h);
          if (selected && !layer.locked && !cfg.optionSet.lockLayers) {
            ctx.fillStyle = "#fff";
            const corners: Array<[number, number]> = [
              [box.x, box.y],
              [box.x + box.w, box.y],
              [box.x, box.y + box.h],
              [box.x + box.w, box.y + box.h],
            ];
            for (const [hx, hy] of corners) {
              ctx.fillRect(hx - HANDLE / 2, hy - HANDLE / 2, HANDLE, HANDLE);
              ctx.strokeRect(hx - HANDLE / 2, hy - HANDLE / 2, HANDLE, HANDLE);
            }
            if (cfg.optionSet.rotateEnabled) {
              ctx.beginPath();
              ctx.moveTo(box.x + box.w / 2, box.y);
              ctx.lineTo(box.x + box.w / 2, box.y - 22);
              ctx.stroke();
              ctx.beginPath();
              ctx.arc(box.x + box.w / 2, box.y - 22, 5, 0, Math.PI * 2);
              ctx.fill();
              ctx.stroke();
            }
            ctx.beginPath();
            ctx.arc(box.x + box.w / 2, box.y + box.h / 2, 3, 0, Math.PI * 2);
            ctx.fillStyle = "#22c55e";
            ctx.fill();
          }
          ctx.restore();
        }
      }
    }

    for (const guide of exportModeRef.current || mode === "customer" ? [] : guidesRef.current) {
      ctx.save();
      ctx.strokeStyle = "rgba(56,189,248,0.85)";
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      if (guide.axis === "x") {
        ctx.moveTo(guide.pos, 0);
        ctx.lineTo(guide.pos, CANVAS_H);
      } else {
        ctx.moveTo(0, guide.pos);
        ctx.lineTo(CANVAS_W, guide.pos);
      }
      ctx.stroke();
      ctx.restore();
    }

    const drag = dragRef.current;
    if (!exportModeRef.current && mode === "edit" && drag.type === "marquee") {
      const x = Math.min(drag.x, drag.cx);
      const y = Math.min(drag.y, drag.cy);
      ctx.save();
      ctx.strokeStyle = "rgba(34,197,94,0.8)";
      ctx.fillStyle = "rgba(34,197,94,0.12)";
      ctx.strokeRect(x, y, Math.abs(drag.cx - drag.x), Math.abs(drag.cy - drag.y));
      ctx.fillRect(x, y, Math.abs(drag.cx - drag.x), Math.abs(drag.cy - drag.y));
      ctx.restore();
    }

    ctx.restore();
  }, [ensureSize, mode]);

  const captureSnapshot = useCallback(() => {
    const source = canvasRef.current;
    if (!source) return null;
    const previousState = stateRef.current;
    const previousGuides = guidesRef.current;
    const previousConfig = configRef.current;
    try {
      stateRef.current = { ...previousState, selectedIds: [] };
      guidesRef.current = [];
      configRef.current = { ...previousConfig, settings: { ...previousConfig.settings, watermarkPreview: false } };
      exportModeRef.current = true;
      draw();
      const preview = document.createElement("canvas");
      preview.width = 360;
      preview.height = 440;
      const context = preview.getContext("2d");
      return context ? (context.drawImage(source, 0, 0, preview.width, preview.height), preview.toDataURL("image/jpeg", 0.55)) : null;
    } catch {
      return null;
    } finally {
      stateRef.current = previousState;
      guidesRef.current = previousGuides;
      configRef.current = previousConfig;
      exportModeRef.current = false;
      draw();
    }
  }, [draw]);

  useEffect(() => {
    snapshotRef.current = captureSnapshot;
    return () => {
      snapshotRef.current = null;
    };
  }, [captureSnapshot, snapshotRef]);

  useEffect(() => {
    mockupRef.current = async (side) => {
      const src = apparelViewSrc(configRef.current.optionSet.mockupSrc || STUDIO_PRODUCT_SRC, side);
      const image = new Image();
      image.src = src;
      try { await image.decode(); } catch { throw new Error("Product preview could not be loaded."); }
      await Promise.all(stateRef.current.layers.filter(l => l.visible && l.side === side && l.kind === "image").map(async l => {
        const url = l.originalSrc || l.src;
        if (!url) return;
        let asset = imageCache.current.get(url);
        if (!asset) { asset = new Image(); asset.src = url; imageCache.current.set(url, asset); }
        try { await asset.decode(); } catch { throw new Error("Your uploaded image could not be loaded. Upload it again before exporting."); }
      }));
      const canvas = canvasRef.current;
      if (!canvas) return null;
      const previous = stateRef.current, previousImage = productRef.current;
      try {
        stateRef.current = { ...previous, printSide: side, selectedIds: [], zoom: 1, panX: 0, panY: 0 };
        productRef.current = image;
        exportModeRef.current = true;
        mockupExportRef.current = true;
        draw();
        // Copy synchronously before restoring the editor canvas.
        const copy = document.createElement("canvas");
        copy.width = canvas.width; copy.height = canvas.height;
        const context = copy.getContext("2d");
        if (!context) return null;
        context.drawImage(canvas, 0, 0);
        return new Promise<Blob | null>(resolve => copy.toBlob(resolve, "image/png"));
      } finally {
        stateRef.current = previous; productRef.current = previousImage;
        exportModeRef.current = false; mockupExportRef.current = false; draw();
      }
    };
    return () => { mockupRef.current = null; };
  }, [draw, mockupRef]);

  useEffect(() => {
    const img = new Image();
    let cancelled = false;
    productRef.current = null;
    draw();
    img.onload = () => {
      if (cancelled) return;
      productRef.current = img;
      draw();
    };
    img.onerror = () => {
      if (cancelled) return;
      productRef.current = null;
      draw();
    };
    img.src = displayedMockupSrc;
    return () => { cancelled = true; };
  }, [draw, displayedMockupSrc]);

  useEffect(() => {
    const urls = new Set<string>();
    for (const layer of state.layers) {
      if (layer.kind === "image") {
        if (layer.originalSrc) urls.add(layer.originalSrc);
        else if (layer.src) urls.add(layer.src);
      }
      if (layer.kind === "clipart" && layer.clipartId) {
        const src = config.settings.cliparts.find((item) => item.id === layer.clipartId)?.dataUrl;
        if (src) urls.add(src);
      }
    }
    for (const url of Array.from(urls)) {
      if (imageCache.current.has(url)) continue;
      const img = new Image();
      img.onload = () => draw();
      img.src = url;
      imageCache.current.set(url, img);
    }
  }, [state.layers, config.settings.cliparts, draw]);

  useEffect(() => {
    liveRef.current = state;
    stateRef.current = state;
    draw();
  }, [state, config.optionSet, draw, showGrid]);

  useEffect(() => {
    const root = document.querySelector("[data-preview-access]");
    if (!root) return;
    const observer = new MutationObserver(() => draw());
    observer.observe(root, { attributes: true, attributeFilter: ["data-preview-access"] });
    return () => observer.disconnect();
  }, [draw]);

  function handleAt(box: Rect, wx: number, wy: number, rotateEnabled: boolean): Handle | null {
    const pts: Array<[Handle, number, number]> = [
      ["nw", box.x, box.y],
      ["ne", box.x + box.w, box.y],
      ["sw", box.x, box.y + box.h],
      ["se", box.x + box.w, box.y + box.h],
    ];
    for (const [id, x, y] of pts) {
      if (Math.abs(wx - x) <= HANDLE && Math.abs(wy - y) <= HANDLE) return id;
    }
    if (rotateEnabled && Math.abs(wx - (box.x + box.w / 2)) <= 8 && Math.abs(wy - (box.y - 22)) <= 8) return "rot";
    return null;
  }

  function pickLayer(wx: number, wy: number) {
    const zone = currentZone();
    const current = stateRef.current;
    const cfg = configRef.current;
    if (!zone) return null;
    for (let i = current.layers.length - 1; i >= 0; i -= 1) {
      const layer = current.layers[i];
      if (!layer.visible || layer.side !== current.printSide) continue;
      const box = layerWorldBox(zone, layer);
      if (hitRect(box, wx, wy, 6)) return layer;
    }
    void cfg;
    return null;
  }

  function startDrag(event: { clientX: number; clientY: number; shiftKey: boolean; button: number }) {
    if (event.button !== 0) return;
    const world = worldFromClient(event.clientX, event.clientY);
    const current = stateRef.current;
    const cfg = configRef.current;
    const zone = currentZone();
    if (spaceRef.current) {
      dragRef.current = { type: "pan", x: event.clientX, y: event.clientY, panX: current.panX, panY: current.panY };
      return;
    }
    if (zone && current.selectedIds.length === 1 && !cfg.optionSet.lockLayers) {
      const selected = current.layers.find((layer) => layer.id === current.selectedIds[0]);
      if (selected && !selected.locked) {
        const box = layerWorldBox(zone, selected);
        const handle = handleAt(box, world.x, world.y, cfg.optionSet.rotateEnabled);
        if (handle === "rot") {
          onBeginHistory();
          dragRef.current = {
            type: "rotate",
            id: selected.id,
            cx: box.x + box.w / 2,
            cy: box.y + box.h / 2,
            startAng: Math.atan2(world.y - (box.y + box.h / 2), world.x - (box.x + box.w / 2)),
            origin: selected.rotation,
          };
          return;
        }
        if (handle) {
          onBeginHistory();
          dragRef.current = { type: "resize", id: selected.id, handle, origin: selected, start: world };
          return;
        }
      }
    }
    const hit = pickLayer(world.x, world.y);
    if (!hit) {
      dragRef.current = { type: "marquee", x: world.x, y: world.y, cx: world.x, cy: world.y };
      if (!event.shiftKey) livePatch((item) => ({ ...item, selectedIds: [] }));
      return;
    }
    if (hit.locked || cfg.optionSet.lockLayers) {
      livePatch((item) => ({ ...item, selectedIds: [hit.id] }));
      dragRef.current = { type: "none" };
      return;
    }
    onBeginHistory();
    let ids = current.selectedIds.includes(hit.id) ? current.selectedIds : [hit.id];
    if (event.shiftKey) {
      ids = current.selectedIds.includes(hit.id) ? current.selectedIds.filter((id) => id !== hit.id) : [...current.selectedIds, hit.id];
    }
    const grouped = new Set(ids);
    for (const layer of current.layers) {
      if (ids.includes(layer.id) && layer.groupId) {
        for (const other of current.layers) if (other.groupId === layer.groupId) grouped.add(other.id);
      }
    }
    const selected = Array.from(grouped);
    livePatch((item) => ({ ...item, selectedIds: selected }));
    const origins: Record<string, { x: number; y: number }> = {};
    for (const layer of current.layers) {
      if (selected.includes(layer.id)) origins[layer.id] = { x: layer.x, y: layer.y };
    }
    dragRef.current = { type: "move", ids: selected, ox: world.x, oy: world.y, origins };
  }

  function moveDrag(clientX: number, clientY: number, shiftKey: boolean) {
    const drag = dragRef.current;
    const zone = currentZone();
    const world = worldFromClient(clientX, clientY);
    if (drag.type === "pan") {
      const canvas = canvasRef.current;
      const scale = canvas ? CANVAS_W / canvas.getBoundingClientRect().width : 1;
      livePatch((item) => ({
        ...item,
        panX: drag.panX + (clientX - drag.x) * scale,
        panY: drag.panY + (clientY - drag.y) * scale,
      }));
      return;
    }
    if (drag.type === "marquee") {
      drag.cx = world.x;
      drag.cy = world.y;
      draw();
      return;
    }
    if (!zone) return;
    const cfg = configRef.current;
    if (drag.type === "move") {
      const dx = (world.x - drag.ox) / zone.w;
      const dy = (world.y - drag.oy) / zone.h;
      livePatch((item) => {
        let next = {
          ...item,
          layers: item.layers.map((layer) => {
            const origin = drag.origins[layer.id];
            if (!origin || layer.locked) return layer;
            return constrainTextToZone({ ...layer, x: origin.x + dx, y: origin.y + dy }, zone);
          }),
        };
        const moving = next.layers.find((layer) => layer.id === drag.ids[0]);
        if (moving && drag.ids.length === 1) {
          const box = layerWorldBox(zone, moving);
          const others = sideLayers(next).filter((layer) => layer.id !== moving.id && layer.visible).map((layer) => layerWorldBox(zone, layer));
          const snapped = moving.kind === "image"
            ? snapArtworkToPrintCenter(box, zone, Math.max(12, item.snapTolerance))
            : snapLayer(box, others, zone, { w: CANVAS_W, h: CANVAS_H }, item.snapTolerance);
          guidesRef.current = snapped.guides;
          const mapped = boxToLayer(zone, { ...box, x: snapped.x, y: snapped.y });
          const constrained = constrainTextToZone({ ...moving, x: mapped.x, y: mapped.y }, zone);
          next = patchLayers(next, [moving.id], constrained);
        } else {
          guidesRef.current = [];
        }
        return next;
      });
      return;
    }
    if (drag.type === "resize") {
      const origin = drag.origin;
      const box = layerWorldBox(zone, origin);
      let { x, y, w, h } = box;
      const maxW = cfg.optionSet.scaleMax * zone.w;
      const maxH = cfg.optionSet.scaleMax * zone.h;
      const minW = cfg.optionSet.scaleMin * zone.w * 0.2;
      const minH = cfg.optionSet.scaleMin * zone.h * 0.2;
      if (drag.handle.includes("e")) w = Math.min(maxW, Math.max(minW, world.x - x));
      if (drag.handle.includes("s")) h = Math.min(maxH, Math.max(minH, world.y - y));
      if (drag.handle.includes("w")) {
        const right = x + w;
        x = Math.min(right - minW, world.x);
        w = right - x;
      }
      if (drag.handle.includes("n")) {
        const bottom = y + h;
        y = Math.max(bottom - maxH, Math.min(bottom - minH, world.y));
        h = bottom - y;
      }
      if ((origin.kind === "image" && origin.keepAspect) || shiftKey) {
        const ratio = box.w / Math.max(box.h, 1);
        const anchorX = drag.handle.includes("w") ? box.x + box.w : box.x;
        const anchorY = drag.handle.includes("n") ? box.y + box.h : box.y;
        let nextW = Math.max(minW, Math.abs(world.x - anchorX));
        let nextH = Math.max(minH, Math.abs(world.y - anchorY));
        if (nextW / nextH > ratio) nextH = nextW / ratio;
        else nextW = nextH * ratio;
        const scale = Math.min(1, maxW / nextW, maxH / nextH);
        w = Math.max(minW, nextW * scale);
        h = Math.max(minH, nextH * scale);
        x = drag.handle.includes("w") ? anchorX - w : anchorX;
        y = drag.handle.includes("n") ? anchorY - h : anchorY;
      }
      const mapped = boxToLayer(zone, { x, y, w, h });
      livePatch((item) => patchLayers(item, [drag.id], constrainTextToZone({ ...origin, ...mapped }, zone)));
      return;
    }
    if (drag.type === "rotate") {
      const ang = Math.atan2(world.y - drag.cy, world.x - drag.cx);
      const deg = drag.origin + ((ang - drag.startAng) * 180) / Math.PI;
      livePatch((item) => {
        const layer = item.layers.find(l => l.id === drag.id);
        return layer ? patchLayers(item, [drag.id], constrainTextToZone({ ...layer, rotation: Math.round(deg) }, zone)) : item;
      });
    }
  }

  function endDrag() {
    const drag = dragRef.current;
    const zone = currentZone();
    if (drag.type === "marquee" && zone) {
      const marquee: Rect = {
        x: Math.min(drag.x, drag.cx),
        y: Math.min(drag.y, drag.cy),
        w: Math.abs(drag.cx - drag.x),
        h: Math.abs(drag.cy - drag.y),
      };
      if (marquee.w > 4 && marquee.h > 4) {
        const ids = sideLayers(stateRef.current)
          .filter((layer) => layer.visible && rectsOverlap(layerWorldBox(zone, layer), marquee))
          .map((layer) => layer.id);
        livePatch((item) => ({ ...item, selectedIds: ids }));
      }
    }
    dragRef.current = { type: "none" };
    guidesRef.current = [];
    onChange(() => liveRef.current, false);
    draw();
  }

  function bumpZoom(next: number, record = false, around?: { x: number; y: number }) {
    const zoom = Math.min(VIEW_ZOOM_MAX, Math.max(VIEW_ZOOM_MIN, next));
    onChange((current) => {
      if (!around) return { ...current, zoom };
      const sx = around.x;
      const sy = around.y;
      const wx = (sx - CANVAS_W / 2 - current.panX) / current.zoom + CANVAS_W / 2;
      const wy = (sy - CANVAS_H / 2 - current.panY) / current.zoom + CANVAS_H / 2;
      return {
        ...current,
        zoom,
        panX: sx - CANVAS_W / 2 - (wx - CANVAS_W / 2) * zoom,
        panY: sy - CANVAS_H / 2 - (wy - CANVAS_H / 2) * zoom,
      };
    }, record);
  }

  useEffect(() => {
    const el = canvasRef.current;
    if (!el) return;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      const rect = el.getBoundingClientRect();
      const sx = ((event.clientX - rect.left) / rect.width) * CANVAS_W;
      const sy = ((event.clientY - rect.top) / rect.height) * CANVAS_H;
      const factor = event.deltaY > 0 ? 0.92 : 1.08;
      bumpZoom(stateRef.current.zoom * factor, false, { x: sx, y: sy });
    };
    const onTouchStart = (event: TouchEvent) => {
      if (event.touches.length === 2) {
        event.preventDefault();
        pinchRef.current = Math.hypot(
          event.touches[0].clientX - event.touches[1].clientX,
          event.touches[0].clientY - event.touches[1].clientY,
        );
        return;
      }
      if (mode === "edit" && event.touches.length === 1) {
        startDrag({ clientX: event.touches[0].clientX, clientY: event.touches[0].clientY, shiftKey: false, button: 0 });
        if (dragRef.current.type !== "none" && dragRef.current.type !== "marquee") event.preventDefault();
      }
    };
    const onTouchMove = (event: TouchEvent) => {
      if (event.touches.length === 2 && pinchRef.current) {
        event.preventDefault();
        const dist = Math.hypot(
          event.touches[0].clientX - event.touches[1].clientX,
          event.touches[0].clientY - event.touches[1].clientY,
        );
        const factor = dist / pinchRef.current;
        pinchRef.current = dist;
        bumpZoom(stateRef.current.zoom * factor);
        return;
      }
      if (mode === "edit" && event.touches.length === 1 && dragRef.current.type !== "none") {
        event.preventDefault();
        moveDrag(event.touches[0].clientX, event.touches[0].clientY, false);
      }
    };
    const onTouchEnd = () => {
      pinchRef.current = null;
      endDrag();
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    el.addEventListener("touchstart", onTouchStart, { passive: false });
    el.addEventListener("touchmove", onTouchMove, { passive: false });
    el.addEventListener("touchend", onTouchEnd);
    el.addEventListener("touchcancel", onTouchEnd);
    return () => {
      el.removeEventListener("wheel", onWheel);
      el.removeEventListener("touchstart", onTouchStart);
      el.removeEventListener("touchmove", onTouchMove);
      el.removeEventListener("touchend", onTouchEnd);
      el.removeEventListener("touchcancel", onTouchEnd);
    };
    // Pointer handlers read live refs; rebinding on each render would drop touches.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, onBeginHistory, onChange]);

  useEffect(() => {
    const down = (event: KeyboardEvent) => {
      if (event.code === "Space") {
        spaceRef.current = true;
        if (document.activeElement === canvasRef.current) event.preventDefault();
      }
    };
    const up = (event: KeyboardEvent) => {
      if (event.code === "Space") spaceRef.current = false;
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
  }, []);

  useEffect(() => () => {
    if (rafRef.current) window.cancelAnimationFrame(rafRef.current);
  }, []);

  const overflow = sideLayers(state).some((layer) => {
    const zone = currentZone();
    if (!zone || !layer.visible) return false;
    return !containsRect(zone, layerWorldBox(zone, layer), 2);
  });

  const toolBtn = "grid h-8 w-8 place-items-center rounded-lg border border-transparent text-[#59645d]/70 transition hover:border-[#22c55e]/25 hover:bg-[#22c55e]/[0.08] hover:text-[#18221b] disabled:opacity-30";

  return (
    <section className="studio-canvas-workspace flex min-w-0 flex-col gap-2 xl:min-h-0 xl:flex-1">
      <div className="studio-canvas-toolbar flex min-h-10 flex-wrap items-center justify-center gap-2 px-1">
        <div className="flex flex-wrap items-center justify-center gap-2">
          <div className="mr-0.5 inline-flex h-9 rounded-xl border border-[#dce2dd] bg-[#f5f7f5] p-0.5" role="group" aria-label={t.studio.previewMode}>
            <button type="button" onClick={() => onModeChange("edit")} aria-pressed={mode === "edit"} className={`inline-flex items-center gap-1.5 rounded-md px-2 text-[11px] transition ${mode === "edit" ? "bg-[#e9ede9] text-[#18221b]" : "text-[#59645d]/55 hover:text-[#3c473f]/85"}`}>
              <MousePointer2 size={13} /><span>{t.studio.editDesign}</span>
            </button>
            <button type="button" onClick={() => onModeChange("customer")} aria-pressed={mode === "customer"} className={`inline-flex items-center gap-1.5 rounded-md px-2 text-[11px] transition ${mode === "customer" ? "bg-[#22c55e]/20 text-[#147a35]" : "text-[#59645d]/55 hover:text-[#3c473f]/85"}`}>
              <Eye size={13} /><span>{t.studio.customerPreview}</span>
            </button>
          </div>
          <div className="inline-flex h-9 items-center rounded-xl border border-[#dce2dd] bg-[#f5f7f5] p-0.5">
            <button type="button" className={toolBtn} onClick={() => setShowGrid((value) => !value)} aria-pressed={showGrid} aria-label="Toggle print grid" title="Print grid"><Grid3X3 className={showGrid ? "h-4 w-4 text-emerald-700" : "h-4 w-4"} /></button>
            <button type="button" className={toolBtn} onClick={onUndo} disabled={!canUndo} aria-label={t.studio.undo} title={t.studio.undo}><Undo2 className="h-4 w-4" /></button>
            <button type="button" className={toolBtn} onClick={onRedo} disabled={!canRedo} aria-label={t.studio.redo} title={t.studio.redo}><Redo2 className="h-4 w-4" /></button>
          </div>
          <div className="inline-flex h-9 items-center rounded-xl border border-[#dce2dd] bg-[#f5f7f5] p-0.5">
            <button type="button" className={toolBtn} onClick={() => bumpZoom(state.zoom - 0.15, true)} aria-label={t.studio.zoomOut} title={t.studio.zoomOut}><ZoomOut className="h-4 w-4" /></button>
            <span aria-live="polite" className="grid h-8 min-w-11 place-items-center px-1 text-[11px] tabular-nums text-[#59645d]/75">{Math.round(state.zoom * 100)}%</span>
            <button type="button" className={toolBtn} onClick={() => bumpZoom(state.zoom + 0.15, true)} aria-label={t.studio.zoomIn} title={t.studio.zoomIn}><ZoomIn className="h-4 w-4" /></button>
            <button type="button" className={toolBtn} onClick={() => onChange((current) => ({ ...current, zoom: 1, panX: 0, panY: 0 }))} aria-label={t.studio.fitView} title={t.studio.fitView}><Maximize2 className="h-4 w-4" /></button>
          </div>
          <button
            type="button"
            onClick={() => onChange((current) => ({ ...current, zoom: 1 }))}
            className="inline-flex h-9 items-center gap-2 rounded-xl border border-[#dce2dd] bg-[#f5f7f5] px-2.5 text-[11px] text-[#59645d]/75 transition hover:border-[#22c55e]/25 hover:bg-[#22c55e]/[0.06] hover:text-[#18221b]"
            aria-label={t.studio.resetZoom}
          >
            <RotateCcw className="h-4 w-4" />
            <span className="hidden sm:inline">{t.studio.resetZoom}</span>
          </button>
        </div>
      </div>
      <div className="studio-side-switch flex flex-wrap items-center justify-center gap-1 rounded-xl bg-[#eaf2ec] p-1 self-center" role="group" aria-label={t.studio.zone}>
        {availablePrintSides(config.settings, config.optionSet).map((side) => (
            <button key={side} type="button" aria-pressed={state.printSide === side}
              onClick={() => onChange((current) => changePrintSide(current, side))}
              className={`rounded-lg px-4 py-1.5 text-xs font-semibold transition ${state.printSide === side ? "bg-[#17643b] text-white shadow-sm" : "text-[#45634f] hover:bg-white"}`}>
              {printSideLabel(side, t.studio)}
            </button>
          ))}
      </div>
      {mode === "edit" && state.printSide === "back" && backMockupSrc(config.optionSet.mockupSrc) === config.optionSet.mockupSrc ? (
        <p role="status" className="text-xs text-[#52665a]">
          {t.studio.backPhotoNotice}
        </p>
      ) : null}
      {mode === "edit" && (state.printSide === "sleeve-left" || state.printSide === "sleeve-right") && !hasApparelSideView(config.optionSet.mockupSrc) ? (
        <p role="status" className="text-xs text-[#52665a]">{t.studio.backPhotoNotice}</p>
      ) : null}
      <div
        role={mode === "edit" ? "application" : "img"}
        aria-label={mode === "customer" ? `${t.studio.customerPreview}: ${config.optionSet.name}` : t.studio.canvasAria}
        className={`studio-preview-stage relative isolate mx-auto grid min-h-0 w-full max-w-full place-items-center overflow-hidden rounded-[24px] border border-[#d4ded6] bg-[radial-gradient(ellipse_at_50%_38%,#ffffff_0%,#f5f4f0_48%,#e1e8e1_100%)] shadow-[inset_0_1px_0_white,0_14px_40px_rgba(24,55,35,.08)] xl:flex-1`}
        style={{ minHeight: "min(52vw, 340px)", maxHeight: "calc(100dvh - 205px)" }}
      >
        <canvas
          ref={canvasRef}
          tabIndex={mode === "edit" ? 0 : undefined}
          width={CANVAS_W}
          height={CANVAS_H}
          className={`relative z-10 mx-auto block h-full min-h-0 w-auto min-w-0 max-h-full max-w-full outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#4ade80] ${mode === "edit" ? "cursor-grab touch-none active:cursor-grabbing" : "cursor-default"}`}
          onMouseDown={(event) => { if (mode === "edit") startDrag(event); }}
          onMouseMove={(event) => {
            if (mode === "edit" && event.buttons === 1) moveDrag(event.clientX, event.clientY, event.shiftKey);
          }}
          onMouseUp={() => { if (mode === "edit") endDrag(); }}
          onMouseLeave={() => { if (mode === "edit") endDrag(); }}
          onKeyDown={(event) => {
            if (mode !== "edit") return;
            const key = event.key.toLowerCase();
            if ((event.ctrlKey || event.metaKey) && key === "z") {
              event.preventDefault();
              if (event.shiftKey) onRedo();
              else onUndo();
              return;
            }
            if ((event.ctrlKey || event.metaKey) && key === "y") {
              event.preventDefault();
              onRedo();
              return;
            }
            if (key === "escape") {
              onChange((current) => ({ ...current, selectedIds: [] }));
              return;
            }
            if (key === "delete" || key === "backspace") {
              event.preventDefault();
              if (config.optionSet.lockLayers) return;
              const ids = stateRef.current.selectedIds;
              const selected = stateRef.current.layers.filter((layer) => ids.includes(layer.id));
              if (selected.length && selected.every((layer) => !layer.locked)) {
                onChange((current) => removeLayers(current, ids));
              }
            }
          }}
        />
      </div>
      {mode === "edit" && overflow ? <p className="text-center text-xs text-amber-800">{t.studio.overflowWarn}</p> : null}
      {mode === "edit" ? <p className="hidden text-center text-xs text-[#59645d]/50 sm:block">{t.studio.dragHint}</p> : <p className="hidden text-center text-xs text-[#59645d]/50 sm:block">{t.studio.customerPreviewHint}</p>}
    </section>
  );
}
