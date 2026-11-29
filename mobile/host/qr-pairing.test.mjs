import assert from "node:assert/strict";
import { test } from "node:test";
import { QrPairing } from "./qr-pairing.mjs";

test("QR grants are short-lived, random, and single-use", () => {
  let now = 1000;
  const qr = new QrPairing({ now: () => now, lifetimeMs: 120000 });
  const first = qr.issue();
  const second = qr.issue();
  assert.notEqual(first.ticket, second.ticket);
  assert.match(first.ticket, /^[A-Za-z0-9_-]{43}$/);
  assert.equal(qr.status(first.ticket), "waiting");
  assert.equal(qr.consume(first.ticket), true);
  assert.equal(qr.status(first.ticket), "paired");
  assert.equal(qr.consume(first.ticket), false);
  now += 120001;
  assert.equal(qr.consume(second.ticket), false);
  assert.equal(qr.status(second.ticket), "expired");
  assert.equal(qr.consume("not-a-ticket"), false);
});
