import {test} from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import ts from "typescript";
import Module from "node:module";

function load(name) {
  const loaded = new Module(name);
  loaded.require = path => load(path.replace("./", ""));
  loaded._compile(ts.transpileModule(fs.readFileSync("src/lib/" + name + ".ts", "utf8"),
    {compilerOptions: {module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022}}).outputText, name + ".js");
  return loaded.exports;
}
const {amountDue, gstMonth, gstOnTop, gstRegisterCsv} = load("gst");

test("GST on top matches the server's rounding", () => {
  assert.equal(gstOnTop(10000, 5), 500);
  assert.equal(gstOnTop(9999, 5), 500);
  assert.equal(gstOnTop(20, 5), 2);
  assert.equal(gstOnTop(10000, 18), 1800);
  assert.equal(gstOnTop(10000, null), 0);
});

test("the guest sees GST before checkout and is not charged twice after it", () => {
  const gst = {payable: 105, applied: false};
  assert.equal(amountDue({due: 100, paid: 0}, gst), 105);
  assert.equal(amountDue({due: 105, paid: 0}, {...gst, applied: true}), 105);
  assert.equal(amountDue({due: 100, paid: 0}, null), 100);
});

test("the register uses Indian dates and rupees", () => {
  assert.equal(gstMonth(new Date("2026-03-31T18:29:59Z")), "2026-03");
  assert.equal(gstMonth(new Date("2026-03-31T18:30:00Z")), "2026-04");
  const [header, row] = gstRegisterCsv([{invoiceNumber: "KR/2627/000001", issuedAt: "2026-03-31T18:30:00Z", gstin: "27AAPFU0939F1ZV",
    scheme: "REGULAR", rate: 5, reference: "B1", taxablePaise: 24997, cgstPaise: 625, sgstPaise: 625, totalPaise: 26247, refundedPaise: 0}]).split("\r\n");
  assert.equal(header.split(",").length, row.split(",").length);
  assert.equal(row, '"KR/2627/000001","01-04-2026","27AAPFU0939F1ZV","Tax invoice","B1","996331","5","249.97","6.25","6.25","262.47","0.00"');
});
