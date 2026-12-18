import sharp, { type OverlayOptions } from "sharp";
import { z } from "zod";
import { AppError } from "../errors.js";

const layerSchema = z.object({
  kind: z.enum(["image", "text", "shape", "clipart"]),
  visible: z.boolean(), side: z.enum(["front", "back", "sleeve"]),
  x: z.number().min(-2).max(3), y: z.number().min(-2).max(3),
  w: z.number().positive().max(3), h: z.number().positive().max(3),
  rotation: z.number().min(-3600).max(3600),
  src: z.string().nullable().optional(), originalSrc: z.string().nullable().optional(),
  text: z.string().max(500).optional(), color: z.string().regex(/^#[a-f0-9]{6}$/i).optional(),
  fontSize: z.number().min(1).max(1000).optional(), bold: z.boolean().optional(),
  cropX: z.number().min(0).max(1).optional(), cropY: z.number().min(0).max(1).optional(),
  cropW: z.number().positive().max(1).optional(), cropH: z.number().positive().max(1).optional(),
  flipH: z.boolean().optional(), flipV: z.boolean().optional(),
  orient: z.number().refine(n => [0, 90, 180, 270, -90].includes(n)).optional(),
  opacity: z.number().min(0).max(1).optional(),
});
export const exportSchema = z.object({
  side: z.enum(["front", "back", "sleeve"]),
  width: z.number().int().min(1).max(8192), height: z.number().int().min(1).max(8192),
  dpi: z.number().int().min(72).max(1200), layers: z.array(layerSchema).max(60),
});
function escapeXml(s: string) {
  return s.replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" }[c]!));
}
export async function renderExport(input: z.infer<typeof exportSchema>) {
  const { width, height } = input;
  if (width * height > 32_000_000) throw new AppError(413, "Export too large.", "EXPORT_SIZE");
  const composites: OverlayOptions[] = [];
  for (const layer of input.layers.filter(l => l.visible && l.side === input.side)) {
    const w = Math.max(1, Math.round(layer.w * width)), h = Math.max(1, Math.round(layer.h * height));
    if (w * h > 32_000_000 || w > 8192 || h > 8192) throw new AppError(413, "Layer too large.", "EXPORT_SIZE");
    let image: Buffer;
    if (layer.kind === "image" || layer.kind === "clipart") {
      const src = layer.originalSrc || layer.src;
      const match = src?.match(/^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/=]+)$/);
      if (!match || match[2].length > 24_000_000) throw new AppError(400, "Embed image data before exporting.", "EXPORT_IMAGE");
      const original = Buffer.from(match[2], "base64");
      const meta = await sharp(original, { limitInputPixels: 40_000_000 }).metadata();
      const iw = meta.width!, ih = meta.height!;
      const left = Math.min(iw - 1, Math.floor((layer.cropX ?? 0) * iw));
      const top = Math.min(ih - 1, Math.floor((layer.cropY ?? 0) * ih));
      const cw = Math.max(1, Math.min(iw - left, Math.round((layer.cropW ?? 1) * iw)));
      const ch = Math.max(1, Math.min(ih - top, Math.round((layer.cropH ?? 1) * ih)));
      let pipeline = sharp(original, { limitInputPixels: 40_000_000 })
        .extract({ left, top, width: cw, height: ch });
      if (layer.flipH) pipeline = pipeline.flop();
      if (layer.flipV) pipeline = pipeline.flip();
      if (layer.orient) pipeline = pipeline.rotate(layer.orient);
      const transformed = await pipeline.png().toBuffer();
      image = await sharp(transformed).resize(w, h, { fit: "fill" }).png().toBuffer();
      if (layer.opacity !== undefined && layer.opacity < 1) {
        const { data, info } = await sharp(image).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
        for (let i = 3; i < data.length; i += 4) data[i] = Math.round(data[i] * layer.opacity);
        image = await sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } }).png().toBuffer();
      }
    } else {
      const color = layer.color || "#000000";
      const size = Math.min(h, Math.max(8, (layer.fontSize || 42) * Math.min(width / 450, height / 600)));
      const content = layer.kind === "shape" ? `<rect width="100%" height="100%" fill="${color}"/>` :
        `<text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" fill="${color}" font-family="sans-serif" font-weight="${layer.bold ? 700 : 400}" font-size="${size}">${escapeXml(layer.text || "")}</text>`;
      image = await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">${content}</svg>`)).png().toBuffer();
    }
    const rotated = await sharp(image).rotate(layer.rotation, { background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer({ resolveWithObject: true });
    const left = Math.round(layer.x * width - rotated.info.width / 2), top = Math.round(layer.y * height - rotated.info.height / 2);
    const x = Math.max(0, left), y = Math.max(0, top);
    const cropW = Math.min(width - x, rotated.info.width - (x - left));
    const cropH = Math.min(height - y, rotated.info.height - (y - top));
    if (cropW <= 0 || cropH <= 0) continue;
    const cropped = await sharp(rotated.data).extract({ left: x - left, top: y - top, width: cropW, height: cropH }).png().toBuffer();
    composites.push({ input: cropped, left: x, top: y });
  }
  return sharp({ create: { width, height, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
    .composite(composites).withMetadata({ density: input.dpi }).png().toBuffer();
}
