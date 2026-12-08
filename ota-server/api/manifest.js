const {randomBytes}=require('node:crypto');
const PREFIX='https://github.com/rajukumar30/restaurantos-frontend/releases/download/';
const runtimePattern=/^[a-zA-Z0-9._-]{1,100}$/;
const uuid=/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
function headers(res){
 res.setHeader('expo-protocol-version','1');
 res.setHeader('expo-sfv-version','0');
 res.setHeader('cache-control','private, no-store, max-age=0');
 res.setHeader('vary','expo-platform, expo-runtime-version, expo-channel-name, expo-current-update-id, accept, expo-expect-signature');
}
function validAsset(a,id){
 return a && typeof a.key==='string' && typeof a.contentType==='string' &&
 /^[A-Za-z0-9_-]{43}$/.test(a.hash) &&
 typeof a.url==='string' && a.url.startsWith(PREFIX+'orvilo-ota-bundle-'+id+'/') &&
 /^[a-f0-9]{64}(?:\.[a-z0-9]{1,10})?$/.test(a.url.slice((PREFIX+'orvilo-ota-bundle-'+id+'/').length));
}
function decode(envelope,runtime){
 if(!envelope||typeof envelope.manifest!=='string'||envelope.manifest.length>350000||
 typeof envelope.signature!=='string'||!/^[A-Za-z0-9+/]+={0,2}$/.test(envelope.signature)||envelope.signature.length>2048)return null;
 let m;try{m=JSON.parse(envelope.manifest);}catch{return null;}
 if(!uuid.test(m.id)||m.runtimeVersion!==runtime||!Number.isFinite(Date.parse(m.createdAt))||
 m.metadata?.channel!=='orvilo-testing'||m.metadata?.platform!=='android'||
 !Array.isArray(m.assets)||m.assets.length>1000||!validAsset(m.launchAsset,m.id)||
 !m.assets.every(a=>validAsset(a,m.id)))return null;
 return m;
}
async function handler(req,res){
 headers(res);
 if(req.method!=='GET'){res.setHeader('allow','GET');return res.status(405).end();}
 const h=req.headers, runtime=h['expo-runtime-version'];
 if(h['expo-protocol-version']!=='1'||h['expo-platform']!=='android'||h['expo-channel-name']!=='orvilo-testing'||
 typeof runtime!=='string'||!runtimePattern.test(runtime))return res.status(400).json({error:'Unsupported update request'});
 if(typeof h['expo-expect-signature']!=='string'||!h['expo-expect-signature'].includes('keyid="main"'))return res.status(400).json({error:'Signed update required'});
 const accept=String(h.accept||'');
 if(!accept.includes('multipart/mixed')&&!accept.includes('application/expo+json')&&!accept.includes('application/json'))return res.status(406).end();
 try{
  const result=await fetch(PREFIX+'orvilo-ota-testing-android-'+runtime+'/current.json',{signal:AbortSignal.timeout(8000),cache:'no-store'});
  if(result.status===404)return res.status(204).end();
  if(!result.ok)return res.status(503).end();
  const raw=await result.text();if(raw.length>400000)return res.status(503).end();
  const envelope=JSON.parse(raw),m=decode(envelope,runtime);
  if(!m)return res.status(503).end();
  if(h['expo-current-update-id']===m.id)return res.status(204).end();
  const signature='sig="'+envelope.signature+'", keyid="main", alg="rsa-v1_5-sha256"';
  if(accept.includes('multipart/mixed')){
   const boundary='orvilo-'+randomBytes(20).toString('hex');
   res.setHeader('content-type','multipart/mixed; boundary='+boundary);
   return res.status(200).send('--'+boundary+'\r\ncontent-disposition: form-data; name="manifest"\r\ncontent-type: application/json; charset=utf-8\r\nexpo-signature: '+signature+'\r\n\r\n'+envelope.manifest+'\r\n--'+boundary+'--\r\n');
  }
  res.setHeader('content-type','application/expo+json; charset=utf-8');res.setHeader('expo-signature',signature);return res.status(200).send(envelope.manifest);
 }catch{return res.status(503).end();}
}
module.exports=handler;
module.exports.decode=decode;
