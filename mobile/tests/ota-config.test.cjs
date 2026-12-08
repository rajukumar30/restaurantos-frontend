const {test}=require('node:test');
const assert=require('node:assert/strict');
const configure=require('../app.config.js');
test('OTA is explicitly disabled unless activated',()=>{
  const prev=process.env.ORVILO_OTA_ENABLED;
  try{delete process.env.ORVILO_OTA_ENABLED;assert.equal(configure({config:{name:'Orvilo'}}).updates.enabled,false);}
  finally{if(prev!==undefined)process.env.ORVILO_OTA_ENABLED=prev;else delete process.env.ORVILO_OTA_ENABLED;}
});
test('enabled OTA rejects incomplete or invalid project configuration',()=>{
  const keys=['ORVILO_OTA_ENABLED','ORVILO_EXPO_PROJECT_ID','ORVILO_EXPO_OWNER'];
  const prev=Object.fromEntries(keys.map(k=>[k,process.env[k]]));
  try{process.env.ORVILO_OTA_ENABLED='true';process.env.ORVILO_EXPO_PROJECT_ID='not-a-project';delete process.env.ORVILO_EXPO_OWNER;
    assert.throws(()=>configure({config:{}}),/configuration is incomplete/);}
  finally{for(const k of keys){if(prev[k]===undefined)delete process.env[k];else process.env[k]=prev[k];}}
});
