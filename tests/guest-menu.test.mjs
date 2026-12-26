import {test} from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import ts from "typescript";
import Module from "node:module";

const source = fs.readFileSync("src/lib/guest-menu.ts", "utf8");
const compiled = new Module("guest-menu");
compiled._compile(ts.transpileModule(source, {
  compilerOptions: {module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022},
}).outputText, "guest-menu.js");
const {guestMenuIssue, retainPublishedDishes, guestCartTotalPaise, guestMenuMatches} = compiled.exports;

test("invalid or expired QR, paused ordering, and reconnect errors have distinct recovery states", () => {
  for (const status of [404, 410]) assert.equal(guestMenuIssue(status).kind, "invalid");
  for (const status of [403, 423]) assert.equal(guestMenuIssue(status).kind, "paused");
  for (const status of [undefined, 429, 502]) assert.equal(guestMenuIssue(status).kind, "retry");
});

test("a refreshed menu keeps available and sold-out quantities and drops unpublished items", () => {
  const refreshed = [{id: "tea", price: 20.25}, {id: "dosa", price: 55.1, available: false}];
  const cart = {tea: 2, dosa: 1, archived: 1};
  const reduced = retainPublishedDishes(cart, refreshed);
  assert.deepEqual(reduced, {tea: 2, dosa: 1});
  assert.equal(retainPublishedDishes(reduced, refreshed), reduced);
  assert.equal(guestCartTotalPaise(reduced, refreshed), 9560);
});

test("dish search tolerates spaces and finds words across names and descriptions", () => {
  const dish = {name: "Masala Dosa", description: "Served with coconut chutney"};
  assert.equal(guestMenuMatches("  DOSA   coconut ", dish), true);
  assert.equal(guestMenuMatches(" ", dish), true);
  assert.equal(guestMenuMatches("dosa paneer", dish), false);
});
