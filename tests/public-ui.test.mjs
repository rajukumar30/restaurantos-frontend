import {test} from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
function walk(dir){return fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(path.join(dir,e.name)):[path.join(dir,e.name)]);}
test("all application single-select controls use the shared Orvilo component",()=>{
 const native=walk("src").filter(p=>p.endsWith(".tsx")&&!p.endsWith("/ui/orvilo-select.tsx")).filter(p=>/<select(?=[\s>])/.test(fs.readFileSync(p,"utf8")));
 assert.deepEqual(native,[]);
});
test("public website provides real dedicated pages and plan handoff",()=>{
 for(const route of ["features","pricing","how-it-works","faq","join","register","login","explore","solutions","security","about"])assert.ok(fs.existsSync("src/app/"+route+"/page.tsx"));
 const shell=fs.readFileSync("src/components/public-site.tsx","utf8");
 for(const route of ["features","pricing","how-it-works","faq","solutions","security","about","explore"])assert.ok(shell.includes('"/'+route+'"'));
 assert.ok(fs.readFileSync("src/app/pricing/pricing-catalogue.tsx","utf8").includes("/join?plan="));
 assert.ok(fs.readFileSync("src/app/join/page.tsx","utf8").includes('params.get("plan")'));
});
