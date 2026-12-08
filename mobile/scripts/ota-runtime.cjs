const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),cp=require('node:child_process');
module.exports=function runtime(){
 const root=path.resolve(__dirname,'..');
 const hash=crypto.createHash('sha256');
 const files=cp.execFileSync('git',['ls-files','-z','--','.'],{cwd:root}).toString().split('\0').filter(Boolean);
 const excluded=/^(?:App\.tsx|api\.ts|UpdateStatus\.tsx|src\/.*\.tsx?|README\.md)$/;
 const names=[...new Set([...files.filter(f=>!excluded.test(f)), 'package-lock.json','.ota/certificate.pem'])].sort();
 for(const file of names){
  if(!fs.existsSync(path.join(root,file)))throw new Error('Missing runtime input: '+file);
  hash.update(file+'\0').update(fs.readFileSync(path.join(root,file))).update('\0');
 }
 return 'android-'+hash.digest('hex');
};
if(require.main===module)console.log(module.exports());
