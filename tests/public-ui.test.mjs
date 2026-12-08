import {test} from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import ts from "typescript";
function walk(dir){return fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(path.join(dir,e.name)):[path.join(dir,e.name)]);}
test("all application single-select controls use the shared Orvilo component",()=>{
 const native=walk("src").filter(p=>p.endsWith(".tsx")&&!p.endsWith("/ui/orvilo-select.tsx")).filter(p=>/<select(?=[\s>])/.test(fs.readFileSync(p,"utf8")));
 assert.deepEqual(native,[]);
});
test("public website provides real dedicated pages and plan handoff",()=>{
 for(const route of ["features","pricing","how-it-works","faq","join","register","login","explore","solutions","security","about"])assert.ok(fs.existsSync("src/app/"+route+"/page.tsx"));
 const shell=fs.readFileSync("src/components/public-site.tsx","utf8")+fs.readFileSync("src/components/public-navigation.tsx","utf8");
 for(const route of ["features","pricing","how-it-works","faq","solutions","security","about","explore"])assert.ok(shell.includes('"/'+route+'"'));
 assert.ok(fs.readFileSync("src/app/pricing/pricing-catalogue.tsx","utf8").includes("/join?plan="));
 assert.ok(fs.readFileSync("src/app/join/page.tsx","utf8").includes('params.get("plan")'));
});

test("public navigation derives active location from URL and has a dismissible mobile menu",()=>{
 const nav=fs.readFileSync("src/components/public-navigation.tsx","utf8");
 assert.ok(nav.includes("usePathname()"));
 assert.ok(nav.includes('aria-current={active?"page":undefined}'));
 assert.ok(nav.includes("currentLabel"));
 assert.ok(nav.includes("showModal()"));
 assert.ok(nav.includes("onClose="));
 assert.ok(nav.includes('["/","Home"]'));
 assert.ok(nav.includes('aria-label="Close navigation"'));
});

test("public header keeps branding free of current page labels",()=>{
 const nav=fs.readFileSync("src/components/public-navigation.tsx","utf8");
 assert.ok(nav.includes('<div className="public-nav-brand-group">{brand}</div>'));
 assert.ok(!nav.includes("public-nav-location"));
 assert.ok(nav.includes('aria-current={active?"page":undefined}'));
});

test("cinematic homepage retains real navigation and accessible motion controls",()=>{const home=fs.readFileSync("src/app/page.tsx","utf8"),reel=fs.readFileSync("src/components/public-motion.tsx","utf8"),css=fs.readFileSync("src/app/marketing-motion.css","utf8");assert.ok(home.includes("<ProductReel/>"));assert.ok(home.includes("<ServicePass/>"));assert.ok(home.includes("<PublicShowcase/>"));assert.ok(reel.includes("window.cancelAnimationFrame(frame)"));assert.ok(reel.includes("prefers-reduced-motion: reduce"));assert.ok(css.includes("prefers-reduced-motion:no-preference"));assert.ok(css.includes("@supports(animation-timeline:view())"));});

test("product story contains four connected stages and role previews remount on selection",()=>{const home=fs.readFileSync("src/app/page.tsx","utf8"),reel=fs.readFileSync("src/components/public-motion.tsx","utf8"),showcase=fs.readFileSync("src/components/public-showcase.tsx","utf8");assert.ok(home.includes("<HeroComposition/>"));for(const title of ["Scan & order","Prepare","Serve","Settle"])assert.ok(reel.includes('title:"'+title+'"'));assert.ok(reel.includes("motion-journey-track"));assert.ok(reel.includes("key={index}"));assert.ok(showcase.includes("key={role}"));assert.ok(showcase.includes("data-role={role}"));assert.ok(!home.includes("<ServiceTour/>"));});

test("scroll journey follows all stages forward and backward and manual selection targets stage centers",async()=>{const source=fs.readFileSync("src/lib/marketing-journey.ts","utf8");const js=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText;const {journeyStageAt,journeyStageOffset}=await import("data:text/javascript;base64,"+Buffer.from(js).toString("base64"));assert.deepEqual([-50,0,249,250,500,750,1000,1300].map(v=>journeyStageAt(v,1000,4)),[0,0,0,1,2,3,3,3]);assert.deepEqual([1000,749,499,249,-1].map(v=>journeyStageAt(v,1000,4)),[3,2,1,0,0]);for(let i=0;i<4;i++)assert.equal(journeyStageAt(journeyStageOffset(i,1000,4),1000,4),i);assert.equal(journeyStageAt(10,0,4),0);assert.equal(journeyStageAt(NaN,1000,4),0);});
test("scroll journey does not intercept input and falls back when the panel does not fit",()=>{const reel=fs.readFileSync("src/components/public-motion.tsx","utf8"),css=fs.readFileSync("src/app/marketing-motion.css","utf8");assert.ok(reel.includes('window.addEventListener("scroll",onScroll,{passive:true})'));assert.ok(reel.includes("window.requestAnimationFrame(update)"));assert.ok(reel.includes("window.innerHeight-top-16>=card.offsetHeight"));assert.ok(reel.includes("!reduced.matches"));assert.ok(reel.includes("journeyStageOffset"));assert.ok(css.includes("position:sticky;top:var(--journey-sticky-top)"));assert.ok(!reel.includes("window.setInterval"));assert.ok(!reel.includes("preventDefault()"));});

test("scroll story uses moderate swipe distance and fills the pinned screen",()=>{const css=fs.readFileSync("src/app/marketing-motion.css","utf8"),reel=fs.readFileSync("src/components/public-motion.tsx","utf8");assert.ok(css.includes("height:180vh;height:180svh"));assert.ok(!css.includes("height:400svh"));assert.ok(css.includes("min-height:calc(100svh - var(--journey-sticky-top) - 24px)"));assert.ok(!css.includes("motion-journey-scroll-meter"));assert.ok(!reel.includes("--journey-stage-progress"));assert.ok(!css.includes("height:clamp(320px,44svh,440px)"));assert.ok(!reel.includes("motion-scroll-hint"));assert.ok(!reel.includes("motion-journey-scroll-meter"));assert.ok(reel.includes("motion-current-status"));assert.ok(reel.includes("motion-journey-track"));});

test("public navigation has reversible menu motion and stable scroll-aware header",()=>{const nav=fs.readFileSync("src/components/public-navigation.tsx","utf8"),css=fs.readFileSync("src/app/marketing.css","utf8");assert.ok(nav.includes("data-scrolled={scrolled}"));assert.ok(nav.includes('window.addEventListener("scroll",onScroll,{passive:true})'));assert.ok(nav.includes("element.showModal()"));assert.ok(nav.includes('element.dataset.closing="true"'));assert.ok(nav.includes("onCancel="));assert.ok(nav.includes('prefers-reduced-motion: no-preference'));assert.ok(nav.includes("window.clearTimeout(closeTimer.current)"));assert.ok(nav.includes("close(false)"));assert.ok(css.includes("orv-menu-reveal"));assert.ok(css.includes("orv-menu-dismiss"));assert.ok(css.includes("orv-icon-top"));assert.ok(css.includes("animation-delay:calc(.07s"));});

test("existing journey progress bar follows continuous forward and reverse scroll without an extra meter",async()=>{const source=fs.readFileSync("src/lib/marketing-journey.ts","utf8");const js=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText;const {journeyProgress,journeyStageAt}=await import("data:text/javascript;base64,"+Buffer.from(js).toString("base64"));assert.deepEqual([-10,0,180,360,540,720,1440,1500].map(v=>journeyProgress(v,1440)),[0,0,.125,.25,.375,.5,1,1]);assert.deepEqual([1440,900,450,180].map(v=>journeyProgress(v,1440)),[1,.625,.3125,.125]);assert.equal(journeyProgress(1,0),0);assert.equal(journeyProgress(NaN,1440),0);assert.deepEqual([0,359,360,720,1080].map(v=>journeyStageAt(v,1440,4)),[0,0,1,2,3]);const reel=fs.readFileSync("src/components/public-motion.tsx","utf8"),css=fs.readFileSync("src/app/marketing-motion.css","utf8");assert.ok(reel.includes('journeyProgress(offset,distance)*100'));assert.ok(reel.includes('var(--journey-scroll-progress,'));assert.ok(reel.includes('removeProperty("--journey-scroll-progress")'));assert.ok(!reel.includes("motion-journey-scroll-meter"));assert.ok(css.includes(".motion-journey-track>i{transition:none}"));});
