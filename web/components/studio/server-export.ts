import type { StudioState, PrintSide } from "./types";
import type { StudioConfig } from "./studio-config";

export async function serverExport(state: StudioState, config: StudioConfig, side: PrintSide) {
  const { printWidth, printHeight, dpi } = config.settings;
  const layers = state.layers.filter(l => l.visible && l.side === side).map(l => ({
    kind: l.kind, visible: l.visible, side: l.side, x: l.x, y: l.y, w: l.w, h: l.h, rotation: l.rotation,
    src: l.kind === "clipart" ? config.settings.cliparts.find(c => c.id === l.clipartId)?.dataUrl : l.src,
    originalSrc: l.originalSrc, text: l.text, color: l.color, fontSize: l.fontSize, bold: l.bold,
    italic: l.italic, fontWeight: l.fontWeight, align: l.align,
    cropX: l.cropX, cropY: l.cropY, cropW: l.cropW, cropH: l.cropH,
    flipH: l.flipH, flipV: l.flipV, orient: l.orient, opacity: l.opacity,
    keepAspect: l.keepAspect, brightness: l.brightness, contrast: l.contrast,
    saturation: l.saturation, exposure: l.exposure, temperature: l.temperature,
    grayscale: l.grayscale, blur: l.blur,
  }));
  const response = await fetch("/api/studio-export", { method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ side, width: Math.round(printWidth / 2.54 * dpi), height: Math.round(printHeight / 2.54 * dpi), dpi, layers }) });
  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.error?.message ?? error.error ?? "Export unavailable.");
  }
  return response.blob();
}
