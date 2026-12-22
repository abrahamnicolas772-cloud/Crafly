import type { Rect } from "@/components/studio/print-zone";
import type { StudioLayer } from "@/components/studio/types";

export type Guide = { axis: "x" | "y"; pos: number };

export function constrainTextToZone(layer: StudioLayer, zone: Rect): StudioLayer {
  if (layer.kind !== "text") return layer;
  const angle = layer.rotation * Math.PI / 180;
  const c = Math.abs(Math.cos(angle)), s = Math.abs(Math.sin(angle));
  const w = layer.w * zone.w, h = layer.h * zone.h;
  const scale = Math.min(1, zone.w / Math.max(1, w * c + h * s), zone.h / Math.max(1, w * s + h * c));
  const halfX = (w * c + h * s) * scale / (2 * zone.w);
  const halfY = (w * s + h * c) * scale / (2 * zone.h);
  return { ...layer, w: layer.w * scale, h: layer.h * scale,
    x: Math.max(halfX, Math.min(1 - halfX, layer.x)), y: Math.max(halfY, Math.min(1 - halfY, layer.y)) };
}

// Prefer the print area's center while moving artwork, so its edges cannot
// steal the center snap when the artwork is nearly the same size as the area.
export function snapArtworkToPrintCenter(box: Rect, zone: Rect, tolerance: number) {
  const centerX = zone.x + zone.w / 2;
  const centerY = zone.y + zone.h / 2;
  const dx = centerX - (box.x + box.w / 2);
  const dy = centerY - (box.y + box.h / 2);
  const guides: Guide[] = [];
  if (Math.abs(dx) <= tolerance) guides.push({ axis: "x", pos: centerX });
  if (Math.abs(dy) <= tolerance) guides.push({ axis: "y", pos: centerY });
  return {
    x: box.x + (Math.abs(dx) <= tolerance ? dx : 0),
    y: box.y + (Math.abs(dy) <= tolerance ? dy : 0),
    guides,
  };
}

export function snapLayer(
  box: Rect,
  others: Rect[],
  zone: Rect,
  canvas: { w: number; h: number },
  tolerance: number,
): { x: number; y: number; guides: Guide[] } {
  const cx = box.x + box.w / 2;
  const cy = box.y + box.h / 2;
  const targetsX = [canvas.w / 2, zone.x, zone.x + zone.w / 2, zone.x + zone.w];
  const targetsY = [canvas.h / 2, zone.y, zone.y + zone.h / 2, zone.y + zone.h];
  for (const other of others) {
    targetsX.push(other.x, other.x + other.w / 2, other.x + other.w);
    targetsY.push(other.y, other.y + other.h / 2, other.y + other.h);
  }
  if (others.length >= 2) {
    const sortedX = [...others].sort((a, b) => a.x + a.w / 2 - (b.x + b.w / 2));
    for (let i = 0; i < sortedX.length - 1; i += 1) {
      const a = sortedX[i].x + sortedX[i].w / 2;
      const b = sortedX[i + 1].x + sortedX[i + 1].w / 2;
      targetsX.push((a + b) / 2);
    }
    const sortedY = [...others].sort((a, b) => a.y + a.h / 2 - (b.y + b.h / 2));
    for (let i = 0; i < sortedY.length - 1; i += 1) {
      const a = sortedY[i].y + sortedY[i].h / 2;
      const b = sortedY[i + 1].y + sortedY[i + 1].h / 2;
      targetsY.push((a + b) / 2);
    }
  }
  let dx = 0;
  let dy = 0;
  const guides: Guide[] = [];
  let bestX = tolerance + 1;
  let bestY = tolerance + 1;
  const sourcesX = [box.x, cx, box.x + box.w];
  const sourcesY = [box.y, cy, box.y + box.h];
  for (const source of sourcesX) {
    for (const target of targetsX) {
      const delta = target - source;
      const abs = Math.abs(delta);
      if (abs <= tolerance && abs < bestX) {
        bestX = abs;
        dx = delta;
      }
    }
  }
  for (const source of sourcesY) {
    for (const target of targetsY) {
      const delta = target - source;
      const abs = Math.abs(delta);
      if (abs <= tolerance && abs < bestY) {
        bestY = abs;
        dy = delta;
      }
    }
  }
  if (bestX <= tolerance) guides.push({ axis: "x", pos: cx + dx });
  if (bestY <= tolerance) guides.push({ axis: "y", pos: cy + dy });
  return { x: box.x + dx, y: box.y + dy, guides };
}

export function layerWorldBox(zone: Rect, layer: StudioLayer): Rect {
  const w = layer.w * zone.w;
  const h = layer.h * zone.h;
  return {
    x: zone.x + layer.x * zone.w - w / 2,
    y: zone.y + layer.y * zone.h - h / 2,
    w,
    h,
  };
}

export function boxToLayer(zone: Rect, box: Rect): { x: number; y: number; w: number; h: number } {
  return {
    w: box.w / zone.w,
    h: box.h / zone.h,
    x: (box.x + box.w / 2 - zone.x) / zone.w,
    y: (box.y + box.h / 2 - zone.y) / zone.h,
  };
}
