import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import test from "node:test";
import { OPTION_SETS } from "../lib/mock-merchant";

test("catalog mockups are present PNGs with printable areas within the image", () => {
  for (const product of OPTION_SETS) {
    assert.match(product.mockupSrc, /^\/products\/[a-z0-9-]+\.png$/, product.id);
    const bytes = readFileSync(path.join(process.cwd(), "public", product.mockupSrc));
    assert.ok(bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])), product.id);
    assert.ok(bytes.readUInt32BE(16) > 0 && bytes.readUInt32BE(20) > 0, product.id);
    const { printX: x, printY: y, printW: w, printH: h } = product;
    assert.ok(x >= 0 && y >= 0 && w > 0 && h > 0 && x + w <= 1 && y + h <= 1, product.id);
  }
});
