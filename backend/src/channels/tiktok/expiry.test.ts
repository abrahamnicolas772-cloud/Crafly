import assert from "node:assert/strict";
import test from "node:test";
import { tokenExpiresAt } from "./expiry.js";

test("TikTok expiry handles Unix seconds and relative durations", () => {
  const now = 1_800_000_000_000;
  assert.equal(tokenExpiresAt(1_800_003_600, now), now + 3_600_000);
  assert.equal(tokenExpiresAt(3600, now), now + 3_600_000);
  assert.equal(tokenExpiresAt(undefined, now), 0);
  assert.equal(tokenExpiresAt(-1, now), 0);
});
