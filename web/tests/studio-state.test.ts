import assert from "node:assert/strict";
import test from "node:test";
import { addTextLayer, changePrintSide, duplicateLayers, patchLayers, removeLayers, upsertText } from "../components/studio/layers";
import { parseStudioDraft, serializeStudioDraft } from "../components/studio/studio-draft";
import { INITIAL_STUDIO } from "../components/studio/types";
import { pngWithDpi } from "../components/studio/production-export";

test("new text starts empty and can be edited without adding placeholder artwork", () => {
  const state = addTextLayer(INITIAL_STUDIO);
  assert.equal(state.layers.at(-1)?.text, "");
  assert.equal(state.selectedIds[0], state.layers.at(-1)?.id);
  const edited = patchLayers(state, state.selectedIds, { text: "Hello" });
  assert.equal(edited.layers.at(-1)?.text, "Hello");
});

test("apparel print sides retain separate designs in a saved draft", () => {
  const sides = ["front", "back", "sleeve-left", "sleeve-right", "neck-inner"] as const;
  let state = INITIAL_STUDIO;
  for (const side of sides) state = upsertText(changePrintSide(state, side), side);
  const restored = parseStudioDraft(JSON.parse(JSON.stringify(serializeStudioDraft(state, "hoodie"))));
  assert.ok(restored);
  assert.deepEqual(restored.layers.map(({ side, text }) => [side, text]), sides.map(side => [side, side]));
});

test("front and back retain independent text through draft serialization", () => {
  let state = upsertText(INITIAL_STUDIO, "Front");
  state = upsertText(changePrintSide(state, "back"), "Back");
  const restored = parseStudioDraft(JSON.parse(JSON.stringify(serializeStudioDraft(state, "shirt"))));
  assert.ok(restored);
  assert.equal(restored.printSide, "back");
  assert.equal(restored.text, "Back");
  assert.equal(changePrintSide(restored, "front").text, "Front");
  assert.deepEqual(restored.layers.map(({ side, text }) => [side, text]), [["front", "Front"], ["back", "Back"]]);
});

test("draft preserves image data and layer transformations", () => {
  const original = "data:image/png;base64,AAAA";
  const state = upsertText(INITIAL_STUDIO, "Hello");
  const image = { ...state.layers[0], id: "ly_8", kind: "image" as const, src: original, originalSrc: original, rotation: 90, cropW: 0.6 };
  const payload = serializeStudioDraft({ ...state, layers: [...state.layers, image] }, "shirt");
  assert.equal(Object.keys(payload.images).length, 1);
  const restored = parseStudioDraft(JSON.parse(JSON.stringify(payload)));
  assert.ok(restored);
  const layer = restored.layers.find((item) => item.id === "ly_8");
  assert.equal(layer?.originalSrc, original);
  assert.equal(layer?.src, original);
  assert.equal(layer?.rotation, 90);
  assert.equal(layer?.cropW, 0.6);
});

test("locked layers cannot be edited or removed", () => {
  const state = upsertText(INITIAL_STUDIO, "Locked");
  const id = state.layers[0].id;
  const locked = patchLayers(state, [id], { locked: true });
  assert.equal(patchLayers(locked, [id], { text: "Changed" }).layers[0].text, "Locked");
  assert.equal(removeLayers(locked, [id]).layers.length, 1);
  assert.equal(patchLayers(locked, [id], { locked: false }).layers[0].locked, false);
});

test("editing one grouped layer does not overwrite another layer's text", () => {
  let state = upsertText(INITIAL_STUDIO, "Original");
  state = duplicateLayers(state, [state.layers[0].id]);
  state = { ...state, layers: state.layers.map((layer) => ({ ...layer, groupId: "group" })) };
  const first = state.layers[0];
  const updated = patchLayers(state, [first.id], { text: "Edited" });
  assert.equal(updated.layers[0].text, "Edited");
  assert.equal(updated.layers[1].text, "Original");
  const moved = patchLayers(updated, [first.id], { x: first.x + 0.1 });
  assert.ok(Math.abs(moved.layers[1].x - updated.layers[1].x - 0.1) < 1e-9);
});

test("PNG density metadata is replaced without duplicating chunks", async () => {
  const png = new Blob([Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/aV8AAAAASUVORK5CYII=", "base64")], { type: "image/png" });
  const result = await pngWithDpi(await pngWithDpi(png, 150), 300);
  const bytes = new Uint8Array(await result.arrayBuffer());
  const view = new DataView(bytes.buffer);
  const types: string[] = [];
  for (let offset = 8; offset + 12 <= bytes.length;) {
    const length = view.getUint32(offset);
    const type = String.fromCharCode(bytes[offset + 4], bytes[offset + 5], bytes[offset + 6], bytes[offset + 7]);
    types.push(type);
    if (type === "pHYs") {
      assert.equal(view.getUint32(offset + 8), 11811);
      assert.equal(view.getUint32(offset + 12), 11811);
      assert.equal(bytes[offset + 16], 1);
    }
    offset += length + 12;
  }
  assert.equal(types.filter((type) => type === "pHYs").length, 1);
  assert.ok(types.includes("IDAT"));
  assert.equal(types.at(-1), "IEND");
});
