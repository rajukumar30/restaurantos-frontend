import {test} from "node:test";
import assert from "node:assert/strict";
import {verifyIdentityBackend} from "../scripts/check-identity-readiness.mjs";
const api="https://api.example.test",domain="orvilo.byraju.in",origin="https://admin."+domain;
test("accepts an enabled exchange endpoint only with exact CORS",async()=>{
 await verifyIdentityBackend({api,domain,request:async(url,options)=>{
  assert.equal(url,api+"/api/v1/auth/workspace/exchange");assert.equal(options.headers.Origin,origin);
  const body=JSON.parse(options.body);assert.equal(body.label,"admin");assert.match(body.code,/^[A-Za-z0-9_-]{43}$/);assert.match(body.verifier,/^[A-Za-z0-9_-]{43}$/);
  return new Response(null,{status:401,headers:{"access-control-allow-origin":origin}});
 }});
});
test("blocks disabled, unavailable, unexpected success or wrong CORS",async()=>{
 for(const status of [200,404,403,500])await assert.rejects(verifyIdentityBackend({api,domain,request:async()=>new Response(null,{status,headers:{"access-control-allow-origin":origin}})}));
 await assert.rejects(verifyIdentityBackend({api,domain,request:async()=>new Response(null,{status:401})}));
 await assert.rejects(verifyIdentityBackend({api:"http://api.example.test",domain,request:async()=>{throw new Error("must not call");}}));
});
