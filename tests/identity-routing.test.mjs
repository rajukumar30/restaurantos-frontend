import {test} from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import ts from "typescript";
import Module from "node:module";
function load(path,resolve){const m=new Module(path);if(resolve)m.require=resolve;m._compile(ts.transpileModule(fs.readFileSync(path,"utf8"),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,path);return m.exports;}
const tenant=load("src/lib/tenant-domain.ts");
const {workspaceLabel,workspaceOrigin,workspaceChoices,dashboardPath}=load("src/lib/identity-routing.ts",()=>tenant);
test("only fixed trusted workspace origins are constructed",()=>{
 assert.equal(workspaceLabel("id.orvilo.byraju.in"),null);
 assert.equal(workspaceLabel("admin.orvilo.byraju.in"),"admin");
 assert.equal(workspaceLabel("mykit.orvilo.byraju.in"),"mykit");
 for(const label of ["id","api","a.b","../foo","https://evil.com","mykit/evil"])assert.equal(workspaceOrigin(label),null);
});
test("workspace options and dashboard destinations are membership-derived",()=>{
 const session={authorities:["PLATFORM_ADMIN"],memberships:[{tenantId:"12345678-1234-1234-1234-123456789abc",tenantName:"MyKit",roles:"Restaurant Owner",subdomain:"mykit"},{tenantId:"bad",subdomain:"other"},{tenantId:"12345678-1234-1234-1234-123456789abc",subdomain:"id"}]};
 const choices=workspaceChoices(session);assert.equal(choices.length,2);
 assert.equal(dashboardPath(choices[0]),"/admin/dashboard");assert.equal(dashboardPath(choices[1]),"/owner/");
 assert.equal(dashboardPath({...choices[1],roles:"Kitchen Staff"}),"/staff/");
});
