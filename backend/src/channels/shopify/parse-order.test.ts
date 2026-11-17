import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import { parseOrder } from "./webhook.js";

const fixture = JSON.parse(
  readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), "fixtures/order.create.json"), "utf8"),
) as unknown;

describe("parseOrder", () => {
  it("lit line_items[].properties", () => {
    const order = parseOrder(fixture);
    assert.ok(order);
    assert.equal(order.externalOrderId, "820982911946154508");
    assert.equal(order.customerEmail, "lena@example.com");
    assert.equal(order.lineItems.length, 1);
    assert.equal(order.lineItems[0]?.customization.text, "Emma");
    assert.equal(order.lineItems[0]?.customization.font, "Script");
    assert.equal(order.lineItems[0]?.customization.imageUrl, "https://cdn.example/emma.png");
    assert.equal(order.lineItems[0]?.customization.extraFields?.color, "#E11D48");
    assert.equal(order.lineItems[0]?.externalProductId, "632910392");
  });

  it("retourne null sans id", () => {
    assert.equal(parseOrder({ email: "a@b.c" }), null);
  });
});
