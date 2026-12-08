const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const root=path.resolve('dist-ota'),out=path.resolve('.ota/release');
const base='https://github.com/rajukumar30/restaurantos-frontend/releases/download/';
const runtime=require('./ota-runtime.cjs')();
const metadata=JSON.parse(fs.readFileSync(path.join(root,'metadata.json'),'utf8')).fileMetadata?.android;
if(!metadata||typeof metadata.bundle!=='string'||!Array.isArray(metadata.assets))throw new Error('Invalid Android Expo export');
if(process.env.ORVILO_OTA_RUNTIME!==runtime)throw new Error('Runtime has not been approved against a tested APK: '+runtime);
const id=crypto.randomUUID(),tag='orvilo-ota-bundle-'+id;
const mime={png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',webp:'image/webp',gif:'image/gif',ttf:'font/ttf',otf:'font/otf',woff:'font/woff',woff2:'font/woff2',svg:'image/svg+xml',json:'application/json',mp3:'audio/mpeg',mp4:'video/mp4',wav:'audio/wav',aac:'audio/aac',pdf:'application/pdf'};
fs.mkdirSync(out,{recursive:true});
function asset(rel,ext,launch=false){
 const src=path.resolve(root,rel);if(!src.startsWith(root+path.sep))throw new Error('Invalid asset path');
 const bytes=fs.readFileSync(src);const hex=crypto.createHash('sha256').update(bytes).digest('hex');
 const extension=launch?'js':String(ext).toLowerCase();
 if(!/^[a-z0-9]{1,10}$/.test(extension)||(!launch&&!mime[extension]))throw new Error('Unsupported asset type '+extension);
 const file=hex+'.'+extension;
 fs.writeFileSync(path.join(out,file),bytes);
 return {hash:crypto.createHash('sha256').update(bytes).digest('base64url'),key:crypto.createHash('md5').update(bytes).digest('hex'),contentType:launch?'application/javascript':mime[extension],url:base+tag+'/'+file,...(launch?{}:{fileExtension:'.'+extension})};
}
const manifest=JSON.stringify({id,createdAt:new Date().toISOString(),runtimeVersion:runtime,launchAsset:asset(metadata.bundle,null,true),assets:metadata.assets.map(a=>asset(a.path,a.ext)),metadata:{channel:'orvilo-testing',platform:'android'},extra:{}});
const cert=fs.readFileSync('.ota/certificate.pem');
const key=fs.readFileSync(process.argv[2]);
const signature=crypto.sign('RSA-SHA256',Buffer.from(manifest),key);
if(!crypto.verify('RSA-SHA256',Buffer.from(manifest),cert,signature))throw new Error('Signing certificate mismatch');
fs.writeFileSync(path.join(out,'current.json'),JSON.stringify({manifest,signature:signature.toString('base64')}));
fs.writeFileSync('.ota/release-info.json',JSON.stringify({tag,runtime,id}));
console.log('Signed update prepared for '+runtime);
