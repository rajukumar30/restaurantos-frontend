import {test} from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import ts from "typescript";
import Module from "node:module";

const compiled=new Module("password");
compiled._compile(ts.transpileModule(fs.readFileSync("src/lib/password.ts","utf8"),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,"password.js");
const {passwordProblem,passwordRequest}=compiled.exports;

test("matches the API's length limits",()=>{
 assert.equal(passwordProblem("a".repeat(12)),null);
 assert.equal(passwordProblem("a".repeat(72)),null);
 for(const invalid of ["","a".repeat(11)," ".repeat(20),"a".repeat(73),"é".repeat(37)])assert.ok(passwordProblem(invalid));
});
test("requires a matching confirmation when one is given",()=>{
 assert.ok(passwordProblem("a".repeat(12),"b".repeat(12)));
 assert.equal(passwordProblem("a".repeat(12),"a".repeat(12)),null);
});
test("surfaces API errors without leaking the submitted password",async t=>{
 const secret="synthetic-private-password";
 const reply=(status,body)=>t.mock.method(globalThis,"fetch",async()=>new Response(body,{status}));
 reply(400,JSON.stringify({detail:"Your current password is incorrect."}));
 await assert.rejects(passwordRequest("change",{newPassword:secret},"token"),/current password is incorrect/);
 reply(429,"");
 await assert.rejects(passwordRequest("forgot",{email:"a@example.test"}),/Too many attempts/);
 reply(502,"<html>");
 await assert.rejects(passwordRequest("reset",{newPassword:secret}),error=>!error.message.includes(secret));
 reply(200,JSON.stringify({success:true,message:"Done"}));
 assert.equal(await passwordRequest("reset",{newPassword:secret}),"Done");
});
