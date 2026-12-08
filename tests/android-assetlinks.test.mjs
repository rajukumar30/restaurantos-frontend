import {test} from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import ts from "typescript";
const source=fs.readFileSync("src/lib/android-assetlinks.ts","utf8");
const js=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText;
const {androidAssetLinks,ANDROID_PACKAGE}=await import("data:text/javascript;base64,"+Buffer.from(js).toString("base64"));
test("no trust published until real certificate configured",()=>{assert.equal(androidAssetLinks(undefined),null);assert.equal(androidAssetLinks("invalid"),null);});
test("only valid fingerprints and exact package are trusted",()=>{const hash=Array(32).fill("aB").join(":");const result=androidAssetLinks(hash+",invalid,"+hash);assert.deepEqual(result,[{relation:["delegate_permission/common.handle_all_urls"],target:{namespace:"android_app",package_name:"com.orvilo.business",sha256_cert_fingerprints:[hash.toUpperCase()]}}]);assert.equal(ANDROID_PACKAGE,"com.orvilo.business");});
