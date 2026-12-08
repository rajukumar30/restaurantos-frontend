export const ANDROID_PACKAGE="com.orvilo.business";
export function androidAssetLinks(value:string|undefined){
 const fingerprints=[...new Set((value??"").split(",").map(s=>s.trim().toUpperCase()).filter(s=>/^(?:[0-9A-F]{2}:){31}[0-9A-F]{2}$/.test(s)))];
 if(!fingerprints.length)return null;
 return [{relation:["delegate_permission/common.handle_all_urls"],target:{namespace:"android_app",package_name:ANDROID_PACKAGE,sha256_cert_fingerprints:fingerprints}}];
}
