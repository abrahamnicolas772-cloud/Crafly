import assert from "node:assert/strict";
import test from "node:test";
import { randomUUID } from "node:crypto";

test("TikTok product preview requests only authorized shops and returns minimal fields", async () => {
  Object.assign(process.env, { NODE_ENV: "test", DATABASE_URL: "pglite:test", JWT_SECRET: randomUUID(),
    TIKTOK_SHOP_APP_KEY: "test-key", TIKTOK_SHOP_APP_SECRET: "test-secret" });
  const { readTikTokProducts } = await import("./products.js");
  const original = globalThis.fetch;
  let requestUrl: URL | undefined;
  globalThis.fetch = async (input, init) => {
    requestUrl = new URL(String(input));
    assert.equal(init?.method, "POST");
    assert.equal(new Headers(init?.headers).get("x-tts-access-token"), "test-token");
    return Response.json({ code: 0, data: { products: [{ id: "123", title: "Hoodie", status: "ACTIVE", privateField: "ignored" }] } });
  };
  try {
    const products = await readTikTokProducts({ accessToken: "test-token", refreshToken: "test-refresh",
      openId: "test", userType: 0, grantedScopes: [], accessTokenExpiresAt: 0, refreshTokenExpiresAt: 0,
      shops: [{ id: "shop", name: "Test", cipher: "shop-cipher" }] });
    assert.equal(requestUrl?.pathname, "/product/202309/products/search");
    assert.equal(requestUrl?.searchParams.get("shop_cipher"), "shop-cipher");
    assert.deepEqual(products, [{ id: "123", title: "Hoodie", status: "ACTIVE" }]);
  } finally {
    globalThis.fetch = original;
  }
});
