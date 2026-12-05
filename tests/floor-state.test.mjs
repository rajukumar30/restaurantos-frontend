import {test} from "node:test";import assert from "node:assert/strict";import fs from "node:fs";import ts from "typescript";import Module from "node:module";
const m=new Module("floor-state");m._compile(ts.transpileModule(fs.readFileSync("src/lib/floor-state.ts","utf8"),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,"floor-state.js");
const {floorStatus,attention}=m.exports;
const now=Date.parse("2026-11-27T10:00:00Z");
const table={active:true,visitId:null,visitStatus:null,ready:0,newOrders:0,preparing:0,served:0,graceUntil:null,cleaningStartedAt:null,requests:0,billRequested:false,cleaningRequested:false,openedAt:null,oldestRequest:null,oldestNew:null,oldestReady:null};
test("payment grace expires automatically, but cleaning must finish before availability",()=>{const paid={...table,visitId:"visit",visitStatus:"PAID",graceUntil:new Date(now+300000).toISOString()};assert.equal(floorStatus(paid,now),"grace");assert.equal(floorStatus(paid,now+300000),"dirty");assert.equal(floorStatus({...paid,cleaningStartedAt:new Date(now+300000).toISOString()},now+310000),"cleaning");assert.equal(floorStatus(table,now),"available");});
test("seating, order and service states are derived independently of QR scanning",()=>{const open={...table,visitId:"visit",visitStatus:"OPEN"};assert.equal(floorStatus(open,now),"seated");assert.equal(floorStatus({...open,newOrders:1},now),"ordering");assert.equal(floorStatus({...open,preparing:1},now),"preparing");assert.equal(floorStatus({...open,ready:1,preparing:1},now),"ready");assert.equal(floorStatus({...open,served:1},now),"dining");assert.equal(floorStatus({...open,billRequested:true},now),"payment");});
test("attention detects old outstanding orders and cleaning",()=>{assert.ok(attention({...table,oldestReady:new Date(now-360000).toISOString()},now));assert.ok(attention({...table,cleaningRequested:true},now));});

test("a bill request does not hide food ready for the waiter",()=>{
  const table={visitId:"visit",visitStatus:"OPEN",billRequested:true,ready:1};
  assert.equal(floorStatus(table,0),"ready");
  assert.equal(floorStatus({...table,visitStatus:"PAYMENT_PENDING"},0),"payment");
});
