import {test} from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import ts from "typescript";
import Module from "node:module";
const m=new Module("phone-validation");m._compile(ts.transpileModule(fs.readFileSync("src/lib/phone-validation.ts","utf8"),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,"phone-validation.js");
const {validIndianPhone,parseIndianPaste}=m.exports;
test("Indian number length, digits, country and prefix",()=>{
 for(const v of ["9876543210","+919876543210"])assert.equal(validIndianPhone(v),true);
 for(const v of ["987654321","98765432101","1234567890","987654321x","+449876543210"])assert.equal(validIndianPhone(v),false);
 assert.equal(validIndianPhone("",true,true),false);assert.equal(validIndianPhone(""),true);
 assert.equal(parseIndianPaste("+91 98765 43210"),"9876543210");
 assert.equal(parseIndianPaste("+91 98765432101"),null);assert.equal(parseIndianPaste("9876543210<script>"),null);
});
