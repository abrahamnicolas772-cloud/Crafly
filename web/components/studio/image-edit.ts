import type { ImageAsset } from "@/components/studio/layers";

export type { ImageAsset };
import type { ImagePresetId, StudioLayer } from "@/components/studio/types";
import type { MerchantSettingsData } from "@/lib/settings-schema";

const PREVIEW_MAX = 1400;

export type QualityLevel = "excellent" | "good" | "low" | "critical";

export type QualityReport = {
  level: QualityLevel;
  pixelW: number;
  pixelH: number;
  printWcm: number;
  printHcm: number;
  effectiveDpi: number;
  requiredDpi: number;
  format: string;
  fileBytes: number;
  hasAlpha: boolean;
  upscale: boolean;
};

export const IMAGE_PRESETS: Record<ImagePresetId, Partial<StudioLayer>> = {
  original: { brightness: 0, contrast: 0, saturation: 0, exposure: 0, temperature: 0, grayscale: 0, blur: 0 },
  natural: { brightness: 4, contrast: 6, saturation: 4, exposure: 0, temperature: 4, grayscale: 0, blur: 0 },
  bright: { brightness: 18, contrast: 4, saturation: 2, exposure: 10, temperature: 0, grayscale: 0, blur: 0 },
  warm: { brightness: 6, contrast: 4, saturation: 8, exposure: 4, temperature: 28, grayscale: 0, blur: 0 },
  cool: { brightness: 4, contrast: 6, saturation: 2, exposure: 0, temperature: -26, grayscale: 0, blur: 0 },
  bw: { brightness: 4, contrast: 12, saturation: 0, exposure: 0, temperature: 0, grayscale: 1, blur: 0 },
  contrast: { brightness: 2, contrast: 28, saturation: 6, exposure: 4, temperature: 0, grayscale: 0, blur: 0 },
  vintage: { brightness: 8, contrast: 10, saturation: -18, exposure: 2, temperature: 22, grayscale: 0.15, blur: 0.2 },
};

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("decode"));
    img.src = src;
  });
}

function encodeCanvas(canvas: HTMLCanvasElement, mime: string, quality = 0.92) {
  if (mime === "image/jpeg") return canvas.toDataURL("image/jpeg", quality);
  if (mime === "image/webp") return canvas.toDataURL("image/webp", quality);
  return canvas.toDataURL("image/png");
}

function detectAlpha(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const sample = ctx.getImageData(0, 0, Math.min(w, 64), Math.min(h, 64)).data;
  for (let i = 3; i < sample.length; i += 4) {
    if (sample[i] < 250) return true;
  }
  return false;
}

function fitCanvas(img: HTMLImageElement, maxEdge: number, mime: string) {
  const scale = Math.min(1, maxEdge / Math.max(img.naturalWidth, img.naturalHeight));
  const width = Math.max(1, Math.round(img.naturalWidth * scale));
  const height = Math.max(1, Math.round(img.naturalHeight * scale));
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("ctx");
  ctx.drawImage(img, 0, 0, width, height);
  return { src: encodeCanvas(canvas, mime), width, height, hasAlpha: mime !== "image/jpeg" && detectAlpha(ctx, width, height) };
}

export function normalizeMime(type: string) {
  if (type === "image/jpg") return "image/jpeg";
  return type;
}

export async function ingestImageFile(
  file: File,
  maxMb: number,
  formats: string[],
  onProgress?: (value: number) => void,
): Promise<{ ok: true; asset: ImageAsset } | { ok: false; error: "format" | "size" | "decode" }> {
  const mime = normalizeMime(file.type);
  const allowed = formats.map((item) => {
    const raw = item.replace("image/", "");
    if (raw === "jpg" || raw === "jpeg") return "image/jpeg";
    return `image/${raw}`;
  });
  if (!allowed.includes(mime)) return { ok: false, error: "format" };
  if (file.size > maxMb * 1024 * 1024) return { ok: false, error: "size" };

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onprogress = (event) => {
      if (event.lengthComputable) onProgress?.(Math.round((event.loaded / event.total) * 80));
    };
    reader.onerror = () => reject(new Error("read"));
    reader.onload = () => resolve(String(reader.result));
    reader.readAsDataURL(file);
  }).catch(() => null);
  if (!dataUrl) return { ok: false, error: "decode" };

  let img: HTMLImageElement;
  try {
    img = await loadImage(dataUrl);
  } catch {
    return { ok: false, error: "decode" };
  }
  onProgress?.(90);
  let preview: ReturnType<typeof fitCanvas>;
  try {
    preview = fitCanvas(img, PREVIEW_MAX, mime);
  } catch {
    return { ok: false, error: "decode" };
  }
  onProgress?.(100);
  return {
    ok: true,
    asset: {
      previewSrc: preview.src,
      originalSrc: dataUrl,
      fileName: file.name,
      naturalWidth: img.naturalWidth,
      naturalHeight: img.naturalHeight,
      mime,
      fileBytes: file.size,
      hasAlpha: preview.hasAlpha,
    },
  };
}

export function uploadPrintQuality(asset: ImageAsset, settings: MerchantSettingsData) {
  if (!asset.naturalWidth || !asset.naturalHeight || settings.printWidth <= 0 || settings.printHeight <= 0 || settings.dpi <= 0) return null;
  const dpi = Math.min(asset.naturalWidth / (settings.printWidth / 2.54), asset.naturalHeight / (settings.printHeight / 2.54));
  return { dpi, required: settings.dpi,
    minWidth: Math.ceil(settings.printWidth / 2.54 * settings.dpi),
    minHeight: Math.ceil(settings.printHeight / 2.54 * settings.dpi),
    acceptable: dpi >= settings.dpi };
}

export function editSignature(layer: StudioLayer) {
  return [
    layer.originalSrc || layer.src,
    layer.cropX,
    layer.cropY,
    layer.cropW,
    layer.cropH,
    layer.flipH,
    layer.flipV,
    layer.orient,
    layer.brightness,
    layer.contrast,
    layer.saturation,
    layer.exposure,
    layer.temperature,
    layer.opacity,
    layer.grayscale,
    layer.blur,
  ].join("|");
}

export function cssFilter(layer: StudioLayer) {
  const brightness = 1 + layer.brightness / 100 + layer.exposure / 140;
  const contrast = 1 + layer.contrast / 100;
  const saturate = Math.max(0, 1 + layer.saturation / 100);
  return `brightness(${brightness}) contrast(${contrast}) saturate(${saturate}) grayscale(${layer.grayscale}) blur(${Math.max(0, layer.blur)}px)`;
}

export function drawEditedImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  layer: StudioLayer,
  dest: { x: number; y: number; w: number; h: number },
) {
  const iw = img.naturalWidth || img.width;
  const ih = img.naturalHeight || img.height;
  let sx = Math.max(0, layer.cropX) * iw;
  let sy = Math.max(0, layer.cropY) * ih;
  let sw = Math.max(1, Math.min(iw - sx, layer.cropW * iw));
  let sh = Math.max(1, Math.min(ih - sy, layer.cropH * ih));
  if (layer.keepAspect && sw > 0 && sh > 0 && dest.w > 0 && dest.h > 0) {
    const quarterTurn = Math.abs(layer.orient % 180) === 90;
    const visibleRatio = sw / sh;
    const boxRatio = quarterTurn ? dest.h / dest.w : dest.w / dest.h;
    // Fill the print area like object-fit: cover, trimming the source instead
    // of squeezing the uploaded photo or leaving blank strips on the product.
    if (visibleRatio > boxRatio) {
      const nextW = Math.max(1, sh * boxRatio);
      sx += (sw - nextW) / 2;
      sw = nextW;
    } else if (visibleRatio < boxRatio) {
      const nextH = Math.max(1, sw / boxRatio);
      sy += (sh - nextH) / 2;
      sh = nextH;
    }
  }
  ctx.save();
  ctx.translate(dest.x + dest.w / 2, dest.y + dest.h / 2);
  if (layer.orient) ctx.rotate((layer.orient * Math.PI) / 180);
  ctx.scale(layer.flipH ? -1 : 1, layer.flipV ? -1 : 1);
  ctx.globalAlpha = Math.min(1, Math.max(0, layer.opacity));
  ctx.filter = cssFilter(layer);
  const quarterTurn = Math.abs(layer.orient % 180) === 90;
  const drawW = quarterTurn ? dest.h : dest.w;
  const drawH = quarterTurn ? dest.w : dest.h;
  ctx.drawImage(img, sx, sy, sw, sh, -drawW / 2, -drawH / 2, drawW, drawH);
  ctx.filter = "none";
  if (layer.temperature) {
    ctx.globalCompositeOperation = "source-atop";
    const heat = Math.min(1, Math.abs(layer.temperature) / 100);
    ctx.fillStyle =
      layer.temperature > 0 ? `rgba(255, 150, 60, ${heat * 0.28})` : `rgba(70, 140, 255, ${heat * 0.28})`;
    ctx.fillRect(-drawW / 2, -drawH / 2, drawW, drawH);
    ctx.globalCompositeOperation = "source-over";
  }
  ctx.restore();
}

export function croppedPixels(layer: StudioLayer) {
  const w = Math.max(1, Math.round(layer.naturalWidth * layer.cropW));
  const h = Math.max(1, Math.round(layer.naturalHeight * layer.cropH));
  if (layer.orient === 90 || layer.orient === 270) return { w: h, h: w };
  return { w, h };
}

// Fill the product's printable area. The renderer center-crops to preserve
// the image's aspect ratio; resolution is reported separately.
export function fitImageForPrint(layer: StudioLayer, settings: MerchantSettingsData): Partial<StudioLayer> | null {
  if (!layer.naturalWidth || !layer.naturalHeight || settings.dpi <= 0 || settings.printWidth <= 0 || settings.printHeight <= 0) return null;
  return {
    w: 1, h: 1,
    x: 0.5, y: 0.5, rotation: 0, keepAspect: true,
  };
}

export function analyzeImageQuality(layer: StudioLayer, settings: MerchantSettingsData): QualityReport | null {
  if (layer.kind !== "image" || (!layer.originalSrc && !layer.src)) return null;
  const pixels = croppedPixels(layer);
  const printWcm = Math.max(0.1, settings.printWidth * layer.w);
  const printHcm = Math.max(0.1, settings.printHeight * layer.h);
  const inchW = printWcm / 2.54;
  const inchH = printHcm / 2.54;
  const dpiW = pixels.w / inchW;
  const dpiH = pixels.h / inchH;
  const effectiveDpi = Math.min(dpiW, dpiH);
  const requiredDpi = settings.dpi;
  let level: QualityLevel = "critical";
  if (effectiveDpi >= requiredDpi) level = "excellent";
  else if (effectiveDpi >= requiredDpi * 0.75) level = "good";
  else if (effectiveDpi >= requiredDpi * 0.4) level = "low";
  return {
    level,
    pixelW: pixels.w,
    pixelH: pixels.h,
    printWcm,
    printHcm,
    effectiveDpi,
    requiredDpi,
    format: layer.mime || "image",
    fileBytes: layer.fileBytes,
    hasAlpha: layer.hasAlpha,
    upscale: effectiveDpi < requiredDpi,
  };
}

export function drawCheckerboard(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, size = 8) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.fillStyle = "#2a2a2e";
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = "#3a3a40";
  const startX = Math.floor(x / size) * size;
  const startY = Math.floor(y / size) * size;
  for (let py = startY; py < y + h; py += size) {
    for (let px = startX; px < x + w; px += size) {
      if (((px / size) + (py / size)) % 2 === 0) ctx.fillRect(px, py, size, size);
    }
  }
  ctx.restore();
}
