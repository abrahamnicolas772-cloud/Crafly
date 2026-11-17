import type { CSSProperties } from "react";
import { CATALOG, type OverlayZone } from "./catalog";

export const OVERLAY_MAP_KEY = "hub_product_maps";

export function defaultOverlay(productId: string): OverlayZone {
  const product = CATALOG.find((item) => item.id === productId);
  return product?.overlay ?? { x: 50, y: 50, w: 36, h: 36, shape: "circle" };
}

export function clampZone(zone: OverlayZone): OverlayZone {
  const w = Math.min(80, Math.max(8, zone.w));
  const h = zone.shape === "circle" ? w : Math.min(80, Math.max(8, zone.h));
  return {
    shape: zone.shape,
    w,
    h,
    x: Math.min(96, Math.max(4, zone.x)),
    y: Math.min(96, Math.max(4, zone.y)),
  };
}

export function overlayStyle(zone: OverlayZone): CSSProperties {
  return {
    left: `${zone.x}%`,
    top: `${zone.y}%`,
    width: `${zone.w}%`,
    height: `${zone.h}%`,
    transform: "translate(-50%, -50%)",
    borderRadius: zone.shape === "circle" ? "9999px" : "14px",
  };
}

export function readOverlayMaps(): Record<string, OverlayZone> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(OVERLAY_MAP_KEY);
    return raw ? (JSON.parse(raw) as Record<string, OverlayZone>) : {};
  } catch {
    return {};
  }
}

export function resolveOverlay(productId: string): OverlayZone {
  return clampZone(readOverlayMaps()[productId] ?? defaultOverlay(productId));
}

export function saveOverlay(productId: string, zone: OverlayZone) {
  const maps = readOverlayMaps();
  maps[productId] = clampZone(zone);
  window.localStorage.setItem(OVERLAY_MAP_KEY, JSON.stringify(maps));
}

export function resetOverlay(productId: string) {
  const maps = readOverlayMaps();
  delete maps[productId];
  window.localStorage.setItem(OVERLAY_MAP_KEY, JSON.stringify(maps));
}
