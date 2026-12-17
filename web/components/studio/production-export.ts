import { drawEditedImage, analyzeImageQuality } from "@/components/studio/image-edit";
import { fontFamily, type PrintSide, type StudioState } from "@/components/studio/types";
import type { StudioConfig } from "@/components/studio/studio-config";

export type ProductionFile = { id: string; side: PrintSide; name: string; width: number; height: number; dpi: number; warnings: string[] };

function crc32(bytes: Uint8Array) {
  let crc = 0xffffffff;
  for (let index = 0; index < bytes.length; index++) {
    const byte = bytes[index];
    crc ^= byte;
    for (let i = 0; i < 8; i++) crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
  }
  return (crc ^ 0xffffffff) >>> 0;
}

export async function pngWithDpi(blob: Blob, dpi: number) {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  const chunk = new Uint8Array(21);
  const view = new DataView(chunk.buffer);
  view.setUint32(0, 9);
  chunk.set([112, 72, 89, 115], 4);
  const ppm = Math.round(dpi / 0.0254);
  view.setUint32(8, ppm);
  view.setUint32(12, ppm);
  chunk[16] = 1;
  view.setUint32(17, crc32(chunk.subarray(4, 17)));
  // Canvas PNGs start with IHDR. Replace an existing density chunk if present.
  const parts: BlobPart[] = [bytes.slice(0, 33), chunk];
  let offset = 33;
  const source = new DataView(bytes.buffer);
  while (offset + 12 <= bytes.length) {
    const length = source.getUint32(offset);
    const end = offset + length + 12;
    if (end > bytes.length) throw new Error("Invalid PNG");
    if (String.fromCharCode(bytes[offset + 4], bytes[offset + 5], bytes[offset + 6], bytes[offset + 7]) !== "pHYs") parts.push(bytes.slice(offset, end));
    offset = end;
  }
  return new Blob(parts, { type: "image/png" });
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Image unavailable"));
    image.src = src;
  });
}

export function productionWarnings(state: StudioState, config: StudioConfig, side: PrintSide) {
  const warnings: string[] = [];
  for (const layer of state.layers.filter((item) => item.side === side && item.visible)) {
    const angle = layer.rotation * Math.PI / 180;
    const physicalW = config.settings.printWidth * layer.w;
    const physicalH = config.settings.printHeight * layer.h;
    const halfW = (Math.abs(Math.cos(angle)) * physicalW + Math.abs(Math.sin(angle)) * physicalH) / (2 * config.settings.printWidth);
    const halfH = (Math.abs(Math.sin(angle)) * physicalW + Math.abs(Math.cos(angle)) * physicalH) / (2 * config.settings.printHeight);
    if (layer.x - halfW < -0.001 || layer.x + halfW > 1.001 || layer.y - halfH < -0.001 || layer.y + halfH > 1.001) warnings.push(`${layer.name}: outside print area`);
    const quality = analyzeImageQuality(layer, config.settings);
    if (quality && quality.effectiveDpi < config.settings.dpi) warnings.push(`${layer.name}: ${Math.round(quality.effectiveDpi)} DPI`);
    const marginX = config.settings.safetyMm / (config.settings.printWidth * 10);
    const marginY = config.settings.safetyMm / (config.settings.printHeight * 10);
    if (layer.x - halfW < marginX || layer.x + halfW > 1 - marginX || layer.y - halfH < marginY || layer.y + halfH > 1 - marginY) warnings.push(`${layer.name}: near print edge`);
  }
  return Array.from(new Set(warnings));
}

export async function renderProductionPng(state: StudioState, config: StudioConfig, side: PrintSide) {
  const { printWidth, printHeight, dpi } = config.settings;
  const width = Math.round(printWidth / 2.54 * dpi);
  const height = Math.round(printHeight / 2.54 * dpi);
  if (width * height > 40_000_000 || width > 16384 || height > 16384) throw new Error("Print dimensions exceed the browser canvas limit.");
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas unavailable");
  const layers = state.layers.filter((layer) => layer.side === side && layer.visible);
  for (const layer of layers) {
    const w = layer.w * width, h = layer.h * height;
    ctx.save();
    ctx.translate(layer.x * width, layer.y * height);
    ctx.rotate(layer.rotation * Math.PI / 180);
    if (layer.kind === "image") {
      const src = layer.originalSrc || layer.src;
      if (!src) throw new Error("Image unavailable");
      drawEditedImage(ctx, await loadImage(src), layer, { x: -w / 2, y: -h / 2, w, h });
    } else if (layer.kind === "clipart") {
      const src = config.settings.cliparts.find((item) => item.id === layer.clipartId)?.dataUrl;
      if (!src) throw new Error("Clipart unavailable");
      ctx.drawImage(await loadImage(src), -w / 2, -h / 2, w, h);
    } else if (layer.kind === "shape") {
      ctx.fillStyle = layer.color;
      ctx.fillRect(-w / 2, -h / 2, w, h);
    } else if (layer.kind === "text" && layer.text.trim()) {
      const custom = config.settings.customFonts.find((item) => item.id === layer.customFontId);
      const family = fontFamily(layer.fontId, custom?.name);
      const variable = /^var\((--[\w-]+)/.exec(family)?.[1];
      const resolved = variable ? getComputedStyle(document.body).getPropertyValue(variable).trim() : family;
      const scale = Math.min(width / 450, height / 600);
      let size = layer.fontSize * scale;
      const weight = layer.bold ? Math.max(700, layer.fontWeight) : layer.fontWeight;
      await document.fonts.load(`${weight} ${size}px ${resolved || "sans-serif"}`).catch(() => []);
      ctx.fillStyle = layer.color;
      ctx.textAlign = layer.align;
      ctx.textBaseline = "middle";
      ctx.font = `${layer.italic ? "italic " : ""}${weight} ${size}px ${resolved || "sans-serif"}`;
      const words = layer.text.split(/\s+/), lines: string[] = [];
      let line = "";
      for (const word of words) {
        const next = line ? `${line} ${word}` : word;
        if (line && ctx.measureText(next).width > w * 0.97) { lines.push(line); line = word; }
        else line = next;
      }
      if (line) lines.push(line);
      while (lines.length * size * 1.16 > h - 8 * scale && size > config.settings.minFontPx * scale) {
        size = Math.max(config.settings.minFontPx * scale, size - scale);
        ctx.font = `${layer.italic ? "italic " : ""}${weight} ${size}px ${resolved || "sans-serif"}`;
      }
      const lineHeight = size * 1.16;
      const x = layer.align === "left" ? -w / 2 + 6 * scale : layer.align === "right" ? w / 2 - 6 * scale : 0;
      if (config.optionSet.curvedText) {
        const chars = Array.from(layer.text);
        chars.forEach((char, index) => {
          ctx.save();
          ctx.rotate((index - chars.length / 2) * 0.18);
          ctx.fillText(char, 0, -70 * scale);
          ctx.restore();
        });
      } else lines.forEach((value, index) => ctx.fillText(value, x, (index - (lines.length - 1) / 2) * lineHeight, w));
    }
    ctx.restore();
  }
  const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob((value) => value ? resolve(value) : reject(new Error("PNG export failed")), "image/png"));
  return { blob: await pngWithDpi(blob, dpi), width, height, dpi, warnings: productionWarnings(state, config, side) };
}

export async function prepareProductionFiles(state: StudioState, config: StudioConfig): Promise<ProductionFile[]> {
  const sides = Array.from(new Set(state.layers.filter((layer) => layer.visible && (layer.kind !== "text" || layer.text.trim())).map((layer) => layer.side)));
  const files: ProductionFile[] = [];
  for (const side of sides) {
    const result = await renderProductionPng(state, config, side);
    const name = `${config.optionSet.sku || config.optionSet.id}-${side}.png`.replace(/[^a-zA-Z0-9_.-]/g, "-");
    const id = await uploadProductionPng(result.blob, side);
    files.push({ id, side, name, width: result.width, height: result.height, dpi: result.dpi, warnings: result.warnings });
  }
  return files;
}

export async function uploadProductionPng(blob: Blob, side: PrintSide) {
    const chunkSize = 2 * 1024 * 1024;
    const count = Math.ceil(blob.size / chunkSize);
    if (count < 1 || count > 25) throw new Error("PNG must be under 50 MB.");
    const uploadId = crypto.randomUUID();
    let body: { id?: string; error?: string } = {};
    for (let index = 0; index < count; index++) {
      const form = new FormData();
      form.set("file", blob.slice(index * chunkSize, (index + 1) * chunkSize), `${side}.png`);
      form.set("uploadId", uploadId);
      form.set("index", String(index));
      form.set("total", String(count));
      const response = await fetch("/api/production-files", { method: "POST", body: form });
      body = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(body.error || "Production file upload failed.");
    }
    if (!body.id) throw new Error("Production file upload failed.");
    return body.id;
}
