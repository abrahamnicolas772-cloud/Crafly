import test from "node:test";
import assert from "node:assert/strict";
import sharp from "sharp";
import { exportSchema, renderExport } from "./render-export.js";

test("renders a bounded transparent PNG with the requested density", async () => {
  const input = exportSchema.parse({ side: "front", width: 100, height: 100, dpi: 300,
    layers: [{ kind: "shape", visible: true, side: "front", x: .5, y: .5, w: .5, h: .5, rotation: 0, color: "#00ff00" }] });
  const metadata = await sharp(await renderExport(input)).metadata();
  assert.equal(metadata.width, 100);
  assert.equal(metadata.height, 100);
  assert.equal(metadata.hasAlpha, true);
});
test("rejects external image URLs", async () => {
  const input = exportSchema.parse({ side: "front", width: 100, height: 100, dpi: 300,
    layers: [{ kind: "image", visible: true, side: "front", x: .5, y: .5, w: .5, h: .5, rotation: 0, src: "https://example.com/image.png" }] });
  await assert.rejects(renderExport(input));
});
test("renders cropped, flipped image with opacity", async () => {
  const source = await sharp({ create: { width: 20, height: 10, channels: 4, background: "#ff0000" } }).png().toBuffer();
  const input = exportSchema.parse({ side: "front", width: 40, height: 40, dpi: 300,
    layers: [{ kind: "image", visible: true, side: "front", x: .5, y: .5, w: .5, h: .5, rotation: 0,
      src: `data:image/png;base64,${source.toString("base64")}`, cropX: .25, cropY: 0, cropW: .5, cropH: 1, flipH: true, opacity: .5 }] });
  const { data } = await sharp(await renderExport(input)).raw().toBuffer({ resolveWithObject: true });
  assert.ok(data[(20 * 40 + 20) * 4 + 3] >= 126 && data[(20 * 40 + 20) * 4 + 3] <= 129);
});
