import type { StoredOptionSet } from "@/lib/settings-schema";

export const CANVAS_W = 900;
export const CANVAS_H = 1100;

export type Rect = { x: number; y: number; w: number; h: number };

export type ProductSurface = "flat" | "rounded" | "cylinder" | "tapered" | "cap";

export function productSurface(src: string): ProductSurface {
  if (/mug|tumbler|bottle/.test(src)) return "cylinder";
  if (/flower-pot/.test(src)) return "tapered";
  if (/cap/.test(src)) return "cap";
  if (/phone-case|keychain|pillow|necklace/.test(src)) return "rounded";
  return "flat";
}

export function clipPrintSurface(ctx: CanvasRenderingContext2D, rect: Rect, surface: ProductSurface) {
  const { x, y, w, h } = rect;
  ctx.beginPath();
  if (surface === "cylinder") {
    ctx.moveTo(x, y + h * 0.06);
    ctx.quadraticCurveTo(x + w * 0.5, y + h * 0.01, x + w, y + h * 0.06);
    ctx.lineTo(x + w, y + h * 0.94);
    ctx.quadraticCurveTo(x + w * 0.5, y + h * 0.99, x, y + h * 0.94);
    ctx.closePath();
  } else if (surface === "tapered") {
    ctx.moveTo(x + w * 0.025, y);
    ctx.lineTo(x + w * 0.975, y);
    ctx.lineTo(x + w * 0.88, y + h);
    ctx.quadraticCurveTo(x + w * 0.5, y + h * 1.025, x + w * 0.12, y + h);
    ctx.closePath();
  } else if (surface === "cap") {
    ctx.moveTo(x + w * 0.14, y);
    ctx.quadraticCurveTo(x + w * 0.5, y - h * 0.015, x + w * 0.86, y);
    ctx.lineTo(x + w * 0.96, y + h * 0.68);
    ctx.quadraticCurveTo(x + w * 0.5, y + h * 1.02, x + w * 0.04, y + h * 0.68);
    ctx.closePath();
  } else if (surface === "rounded") {
    ctx.roundRect(x, y, w, h, Math.min(w, h) * 0.1);
  } else {
    ctx.roundRect(x, y, w, h, Math.min(w, h) * 0.025);
  }
  ctx.clip();
}

export function productRect(img: HTMLImageElement): Rect {
  const scale = Math.min(CANVAS_W / img.naturalWidth, CANVAS_H / img.naturalHeight) * 0.88;
  const w = img.naturalWidth * scale;
  const h = img.naturalHeight * scale;
  return { x: (CANVAS_W - w) / 2, y: Math.max(8, (CANVAS_H - h) / 2 - CANVAS_H * 0.035), w, h };
}

export function printBox(product: Rect, zone: StoredOptionSet, side: import("./types").PrintSide = "front"): Rect {
  if ((side === "sleeve-left" || side === "sleeve-right") && /\/(?:tee|hoodie)-photo\.png(?:\?.*)?$/i.test(zone.mockupSrc)) {
    const hoodie = /hoodie/i.test(zone.mockupSrc);
    return { x: product.x + product.w * 0.39, y: product.y + product.h * (hoodie ? 0.31 : 0.22), w: product.w * 0.23, h: product.h * (hoodie ? 0.43 : 0.18) };
  }
  if (side === "sleeve-left" || side === "sleeve-right") return { x: product.x + product.w * (side === "sleeve-left" ? 0.04 : 0.75), y: product.y + product.h * 0.23, w: product.w * 0.21, h: product.h * 0.18 };
  if (side === "neck-inner") return { x: product.x + product.w * 0.42, y: product.y + product.h * 0.12, w: product.w * 0.16, h: product.h * 0.08 };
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
