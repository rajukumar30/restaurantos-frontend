/** Indian mobile/contact validation; international support is intentionally not advertised yet. */
export const INDIA_MOBILE_PATTERN="[6-9][0-9]{9}";
export const INDIA_CONTACT_PATTERN="[1-9][0-9]{9}";
export function nationalPhone(value:string){return value.startsWith("+91")?value.slice(3):value;}
export function validIndianPhone(value:string,mobile=true,required=false){
 if(value==="")return !required;
 return new RegExp("^(?:"+ (mobile?INDIA_MOBILE_PATTERN:INDIA_CONTACT_PATTERN)+")$").test(nationalPhone(value));
}
export function parseIndianPaste(value:string):string|null{
 const trimmed=value.trim();
 if(!/^\+?[0-9 ()-]+$/.test(trimmed))return null;
 const clean=trimmed.replace(/[ ()-]/g,"");
 const national=nationalPhone(clean);
 return /^[0-9]{10}$/.test(national)?national:null;
}
