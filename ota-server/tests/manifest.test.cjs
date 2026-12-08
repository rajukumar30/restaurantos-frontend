const {test}=require('node:test');
const assert=require('node:assert/strict');
const handler=require('../api/manifest');
const id='12345678-1234-1234-1234-123456789abc',runtime='android-test';
const asset={key:'key',contentType:'application/javascript',hash:'A'.repeat(43),url:'https://github.com/rajukumar30/restaurantos-frontend/releases/download/orvilo-ota-bundle-'+id+'/'+ 'a'.repeat(64)+'.js'};
const manifest={id,runtimeVersion:runtime,createdAt:'2026-12-08T00:00:00.000Z',metadata:{channel:'orvilo-testing',platform:'android'},assets:[],launchAsset:asset,extra:{}};
const envelope=(m=manifest)=>({manifest:JSON.stringify(m),signature:'AA=='});
test('manifest requires matching runtime, channel and immutable release asset',()=>{
 assert.deepEqual(handler.decode(envelope(),runtime),manifest);
 assert.equal(handler.decode(envelope(),'other'),null);
 assert.equal(handler.decode(envelope({...manifest,metadata:{channel:'production',platform:'android'}}),runtime),null);
 assert.equal(handler.decode(envelope({...manifest,launchAsset:{...asset,url:'https://other.example/bundle.js'}}),runtime),null);
 assert.equal(handler.decode({...envelope(),signature:''},runtime),null);
});
test('server refuses unsigned request before fetching any update',async()=>{
 const response={code:0,headers:{},setHeader(k,v){this.headers[k]=v;},status(c){this.code=c;return this;},json(x){this.body=x;return this;}};
 await handler({method:'GET',headers:{'expo-protocol-version':'1','expo-platform':'android','expo-runtime-version':runtime,'expo-channel-name':'orvilo-testing',accept:'multipart/mixed'}},response);
 assert.equal(response.code,400);assert.equal(response.body.error,'Signed update required');
});
