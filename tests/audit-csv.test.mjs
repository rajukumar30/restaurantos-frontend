import {test} from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import ts from "typescript";
import Module from "node:module";

const csvModule = new Module("audit-csv");
csvModule._compile(ts.transpileModule(fs.readFileSync("src/lib/audit-csv.ts", "utf8"),
  {compilerOptions: {module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022}}).outputText, "audit-csv.js");
const {quoteAuditCsvCell} = csvModule.exports;

test("audit cells preserve text and keep formula-like names as text", () => {
  assert.equal(quoteAuditCsvCell('Cafe "North", Pune'), '"Cafe ""North"", Pune"');
  assert.equal(quoteAuditCsvCell(false), '"false"');
  assert.equal(quoteAuditCsvCell(null), '""');
  for (const value of ["=1", " +1", "-1", "@name", "\tname", "\nname", "\rname"]) {
    assert.equal(quoteAuditCsvCell(value), "\"'" + value + "\"");
  }
});
