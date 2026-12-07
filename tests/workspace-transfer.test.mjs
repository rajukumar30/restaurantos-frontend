import {test} from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import ts from "typescript";
import Module from "node:module";
import {createHash,webcrypto} from "node:crypto";
if(!globalThis.crypto) Object.defineProperty(globalThis,"crypto",{value:webcrypto});
const m=new Module("workspace-transfer");
m._compile(ts.transpileModule(fs.readFileSync("src/lib/workspace-transfer.ts","utf8"),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,"workspace-transfer.js");
const {createWorkspaceProof,consumeWorkspaceProof}=m.exports;
function store(){const map=new Map();return {setItem:(k,v)=>map.set(k,v),getItem:k=>map.get(k)??null,removeItem:k=>map.delete(k)};}
test("transfer proof matches challenge and is usable only once in the originating tab",async()=>{
 const a=store(),b=store();
 const {state,challenge}=await createWorkspaceProof(a);
 assert.match(state,/^[A-Za-z0-9_-]{43}$/);
 assert.equal(consumeWorkspaceProof(state,b),null);
 const verifier=consumeWorkspaceProof(state,a);
 assert.equal(createHash("sha256").update(verifier).digest("base64url"),challenge);
 assert.equal(consumeWorkspaceProof(state,a),null);
});
test("expired or malformed state cannot redeem",async()=>{
 const a=store();const {state}=await createWorkspaceProof(a);
 assert.equal(consumeWorkspaceProof("../bad",a),null);
 a.setItem("orvilo.workspace.transfer."+state,JSON.stringify({verifier:"a".repeat(43),createdAt:Date.now()-360000}));
 assert.equal(consumeWorkspaceProof(state,a),null);
 assert.equal(consumeWorkspaceProof(state,a),null);
});
