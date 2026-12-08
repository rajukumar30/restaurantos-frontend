import {test} from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import Module from "node:module";
import ts from "typescript";

const pickupModule = new Module("pickup");
pickupModule._compile(ts.transpileModule(fs.readFileSync("src/lib/pickup.ts", "utf8"), {
  compilerOptions: {module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022},
}).outputText, "pickup.js");
const {pickupIsCollected, pickupTrackingRequest} = pickupModule.exports;

test("only a paid order with every line collected stops pickup updates", () => {
  const collected = {status: "COLLECTED"};
  const preparing = {status: "PREPARING"};
  const paidAt = "2026-12-04T10:00:00Z";
  assert.equal(pickupIsCollected({paidAt, items: []}), false);
  assert.equal(pickupIsCollected({paidAt: null, items: [collected]}), false);
  assert.equal(pickupIsCollected({paidAt, items: [collected, preparing]}), false);
  assert.equal(pickupIsCollected({paidAt, items: [collected]}), true);
});

test("tracking aborts a stalled request and the next request can recover the same receipt", async t => {
  const receipt = {id: "order", pickupNumber: "P001", amountPaise: 3000};
  const originalTimeout = globalThis.setTimeout;
  t.mock.method(globalThis, "setTimeout", (callback, ms) => {
    assert.equal(ms, 8000);
    return originalTimeout(callback, 0);
  });
  let attempts = 0;
  t.mock.method(globalThis, "fetch", async (url, init) => {
    assert.equal(init.cache, "no-store");
    assert.equal(init.headers["X-Pickup-Token"], "saved-token");
    if (++attempts === 1) return new Promise((resolve, reject) => {
      init.signal.addEventListener("abort", () => reject(init.signal.reason), {once: true});
    });
    return Response.json({success: true, data: receipt});
  });
  const options = {headers: {"X-Pickup-Token": "saved-token"}};
  await assert.rejects(pickupTrackingRequest("/public/pickup/branch/tracking", options), {name:"AbortError"});
  assert.deepEqual(await pickupTrackingRequest("/public/pickup/branch/tracking", options), receipt);
});
