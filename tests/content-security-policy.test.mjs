import {test} from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import ts from "typescript";
import Module from "node:module";
function load(path){const m=new Module(path);m._compile(ts.transpileModule(fs.readFileSync(path,"utf8"),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,path);return m.exports;}
const {contentSecurityPolicy,apiOrigins}=load("src/lib/content-security-policy.ts");
const directives=policy=>Object.fromEntries(policy.split("; ").map(d=>{const [name,...values]=d.split(" ");return [name,values];}));
test("production scripts need the request nonce",()=>{
 const csp=directives(contentSecurityPolicy("abc","https://api.example.test/"));
 assert.deepEqual(csp["script-src"],["'self'","'nonce-abc'","'strict-dynamic'"]);
 for(const name of ["object-src","base-uri","frame-ancestors"])assert.deepEqual(csp[name],["'none'"]);
});
test("only the configured API and its WebSocket are reachable",()=>{
 const connect=directives(contentSecurityPolicy("abc","https://api.example.test/base/"))["connect-src"];
 assert.ok(connect.includes("https://api.example.test"));
 assert.ok(connect.includes("wss://api.example.test"));
 assert.ok(!connect.some(v=>v.includes("azurewebsites")||v==="https:"||v==="ws:"||v==="*"));
});
test("every built-in API fallback used by pages stays allowed",()=>{
 const used=new Set();
 for(const file of fs.readdirSync("src",{recursive:true}).filter(f=>/\.tsx?$/.test(f)))
  for(const [origin] of fs.readFileSync("src/"+file,"utf8").matchAll(/https:\/\/[a-z0-9.-]+\.(?:azurewebsites\.net|onrender\.com)/g))used.add(origin);
 assert.ok(used.size>0);
 for(const configured of [undefined,"","not a url"])for(const origin of used)assert.ok(apiOrigins(configured).includes(origin),origin);
});
