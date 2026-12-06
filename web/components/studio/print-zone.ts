import type { StoredOptionSet } from "@/lib/settings-schema";

export const CANVAS_W = 900;
export const CANVAS_H = 1100;

export type Rect = { x: number; y: number; w: number; h: number };

export function productRect(img: HTMLImageElement): Rect {
  const scale = Math.min(CANVAS_W / img.naturalWidth, CANVAS_H / img.naturalHeight) * 0.88;
  const w = img.naturalWidth * scale;
  const h = img.naturalHeight * scale;
  return { x: (CANVAS_W - w) / 2, y: Math.max(8, (CANVAS_H - h) / 2 - CANVAS_H * 0.035), w, h };
}

export function printBox(product: Rect, zone: StoredOptionSet): Rect {
  return {
    x: product.x + zone.printX * product.w,
    y: product.y + zone.printY * product.h,
    w: zone.printW * product.w,
    h: zone.printH * product.h,
  };
}

export function layerBox(zone: Rect, layer: { x: number; y: number; w: number; h: number }): Rect {
  const w = layer.w * zone.w;
  const h = layer.h * zone.h;
  return {
    x: zone.x + layer.x * zone.w - w / 2,
    y: zone.y + layer.y * zone.h - h / 2,
    w,
    h,
  };
}

export function hitRect(rect: Rect, x: number, y: number, pad = 0) {
  return x >= rect.x - pad && x <= rect.x + rect.w + pad && y >= rect.y - pad && y <= rect.y + rect.h + pad;
}

export function insetRect(rect: Rect, amount: number): Rect {
  const pad = Math.max(0, amount);
  return { x: rect.x + pad, y: rect.y + pad, w: Math.max(1, rect.w - pad * 2), h: Math.max(1, rect.h - pad * 2) };
}

export function rectsOverlap(a: Rect, b: Rect) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export function containsRect(outer: Rect, inner: Rect, slop = 0) {
  return (
    inner.x >= outer.x - slop &&
    inner.y >= outer.y - slop &&
    inner.x + inner.w <= outer.x + outer.w + slop &&
    inner.y + inner.h <= outer.y + outer.h + slop
  );
}
