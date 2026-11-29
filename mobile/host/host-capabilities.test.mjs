import assert from "node:assert/strict";
import { test } from "node:test";
import { hostCapabilities } from "./host-capabilities.mjs";

test("refreshes disconnected and reconnected host capabilities without duplicates", () => {
  assert.deepEqual(hostCapabilities(false, false, true, false), []);
  assert.deepEqual(hostCapabilities(true, false, true, false), ["kronoscode"]);
  const connected = hostCapabilities(true, true, false, true);
  assert.equal(connected.length, new Set(connected).size);
  assert.ok(connected.includes("workspace"));
  assert.ok(connected.includes("phone-control"));
  assert.deepEqual(hostCapabilities(false, false, true, false), []);
});

test("workspace tools remain available independently of model readiness", () => {
  const capabilities = hostCapabilities(false, false, true, true);
  assert.ok(capabilities.includes("browser"));
  assert.ok(!capabilities.includes("kronoscode"));
  assert.ok(!capabilities.includes("phone-control"));
});
