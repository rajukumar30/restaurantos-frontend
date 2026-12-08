// Same HTTPS backend as the website. Never send credentials to configurable hosts.
export const API='https://krlio-g5egfgctbteadvc4.westus3-01.azurewebsites.net/api/v1';
export type Membership={tenantId:string;tenantName:string;roles:string;subdomain:string};
export type Session={accessToken:string;name:string;userId:string;email:string;authorities:string[];memberships:Membership[]};
export type Branch={id:string;name:string};
export type Access={roles:string[];permissions:string[];canRecordManualPayment?:boolean};
export type Feature={key:string;name?:string;effectiveEnabled:boolean};
export class ApiError extends Error{constructor(public status:number,message:string){super(message);}}
export const uuid=(s:unknown):s is string=>typeof s==='string'&&/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(s);
export function validSession(x:unknown):x is Session{
 if(!x||typeof x!=='object')return false;
 const s=x as Session;
 return typeof s.accessToken==='string'&&s.accessToken.length<8192&&typeof s.name==='string'&&uuid(s.userId)&&Array.isArray(s.authorities)&&s.authorities.includes('TENANT_USER')&&!s.authorities.includes('PLATFORM_ADMIN')&&Array.isArray(s.memberships)&&s.memberships.length>0&&s.memberships.every(m=>uuid(m.tenantId)&&typeof m.tenantName==='string'&&typeof m.roles==='string'&&typeof m.subdomain==='string'&&/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(m.subdomain));
}
export async function rawRequest<T>(path:string,token?:string,method='GET',body?:unknown,signal?:AbortSignal):Promise<T>{
 if(!path.startsWith('/')||path.startsWith('//')||path.includes('\\'))throw new Error('Invalid API route');
 const ctl=new AbortController();const abort=()=>ctl.abort();
 if(signal?.aborted)ctl.abort();else signal?.addEventListener('abort',abort,{once:true});
 const timeout=setTimeout(abort,15000);
 try{
 const multipart=body instanceof FormData;
 const r=await fetch(API+path,{method,headers:{Accept:'application/json',...(body!==undefined&&!multipart?{'Content-Type':'application/json'}:{}),...(token?{Authorization:'Bearer '+token}:{})},body:body===undefined?undefined:multipart?body as FormData:JSON.stringify(body),signal:ctl.signal,redirect:'error'});
 if(!r.ok)throw new ApiError(r.status,r.status===401?'Session expired or credentials invalid.':r.status===403?'Access denied. Check your restaurant permissions.':r.status===404?'This service is unavailable.':r.status===429?'Too many requests. Try again shortly.':r.status===428?'Authenticator verification required.':'Request failed ('+r.status+'). Refresh before retrying.');
 if(r.status===204)return undefined as T;
 const p=await r.json();if(!p?.success)throw new Error('Unexpected server response.');return p.data as T;
 }finally{clearTimeout(timeout);signal?.removeEventListener('abort',abort);}
}
export function tenantPath(s:Session){if(s.memberships.length!==1||!uuid(s.memberships[0].tenantId))throw new Error('Select a restaurant workspace first.');return '/tenants/'+s.memberships[0].tenantId;}
export function roles(m:Membership){return m.roles.toUpperCase().split(/[,;\s]+/).filter(Boolean);}

type Renewal={get:(token:string,force:boolean)=>Promise<string>;current:(token:string)=>boolean};
let renewal:Renewal|null=null;
export function configureRenewal(value:Renewal|null){renewal=value;}
export async function request<T>(path:string,token?:string,method='GET',body?:unknown,signal?:AbortSignal):Promise<T>{
 const handler=renewal;
 if(!token||!handler||!path.startsWith('/tenants/')||!handler.current(token))return rawRequest<T>(path,token,method,body,signal);
 if(signal?.aborted)throw new Error('Request cancelled.');
 let credential=await handler.get(token,false);
 if(signal?.aborted||renewal!==handler)throw new Error('Request cancelled.');
 try{return await rawRequest<T>(path,credential,method,body,signal);}
 catch(e){
  if(!(e instanceof ApiError)||e.status!==401||signal?.aborted||renewal!==handler)throw e;
  // A read may be replayed after a renewal; do not blindly repeat a potentially committed mutation.
  credential=await handler.get(credential,true);
  if(signal?.aborted||renewal!==handler)throw new Error('Request cancelled.');
  if(method!=='GET')throw new Error('Session renewed. Check the latest status before retrying this action.');
  return rawRequest<T>(path,credential,method,body,signal);
 }
}
