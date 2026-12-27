"use client";
import {useEffect} from "react";
import {closeWorkspaceSocket} from "./realtime/workspace-socket";
import {clearWorkspaceCache} from "./workspace-fetch";
import {useRouter,usePathname} from "next/navigation";
import {identityEnabled,identityOrigin,workspaceLabel,tokenClaims} from "./identity-routing";

const KEY="restaurantos_access_token";
const USER="restaurantos_user";
const API=(process.env.NEXT_PUBLIC_API_BASE_URL??"https://krlio-g5egfgctbteadvc4.westus3-01.azurewebsites.net").replace(/\/$/,"");
export function isSessionExpired(token:string):boolean {
 try {
  const parts=token.split(".");
  if(parts.length!==3)return true;
  const normalized=parts[1].replace(/-/g,"+").replace(/_/g,"/");
  const payload=JSON.parse(atob(normalized)) as {exp?:number};
  return typeof payload.exp!=="number"||payload.exp*1000<=Date.now()+1000;
 }catch{return true;}
}
function clearWorkspaceSession(){
 closeWorkspaceSocket();clearWorkspaceCache();
 localStorage.removeItem(KEY);
 localStorage.removeItem(USER);
}
export function workspaceSessionMatchesHost(token:string, raw:string|null):boolean {
 const label=identityEnabled?workspaceLabel(window.location.hostname):null;
 if(!label)return true;
 const claims=tokenClaims(token);
 if(label==="admin")return claims.workspaceKind==="PLATFORM";
 try{const memberships=JSON.parse(raw??"null")?.memberships;
  return claims.workspaceKind==="TENANT"&&Array.isArray(memberships)&&memberships.length===1&&
   memberships[0]?.subdomain===label&&memberships[0]?.tenantId===claims.workspaceTenant;
 }catch{return false;}
}
export async function signOutWorkspace(reason?:"password-changed"):Promise<void>{
 const token=localStorage.getItem(KEY);
 const source=token?tokenClaims(token).workspaceSource:undefined;
 if(identityEnabled&&source&&workspaceLabel(window.location.hostname)){
  try{
   const res=await fetch(API+"/api/v1/auth/logout",{method:"POST",headers:{Authorization:"Bearer "+token},cache:"no-store",keepalive:true});
   if(!res.ok&&res.status!==401)throw new Error("Logout not confirmed");
  }catch{window.alert("Could not confirm centralized sign-out. Please reconnect and try again.");return;}
  clearWorkspaceSession();
  window.location.replace(identityOrigin+"/login#"+new URLSearchParams({signedOut:source,...(reason?{reason}:{})}).toString());
  return;
 }
 endWorkspaceSession();
 window.location.replace("/login"+(reason?"?reason="+reason:""));
}
export function endWorkspaceSession(){
 const token=localStorage.getItem(KEY);
 clearWorkspaceSession();
 if(token&&!isSessionExpired(token)){
  void fetch(API+"/api/v1/auth/logout",{
   method:"POST",
   headers:{Authorization:"Bearer "+token},
   keepalive:true,
  }).catch(()=>{ /* Local sign-out still works when the API is unreachable. */ });
 }
}
export function clearSessionAndRedirect(next:string){
 clearWorkspaceSession();
 const target=next.startsWith("/")&&!next.startsWith("//")?next:"/";
 window.location.replace("/login?reason=session-expired&next="+encodeURIComponent(target));
}
export function useSessionGuard(enabled:boolean){
 const router=useRouter();const pathname=usePathname();
 useEffect(()=>{
  if(!enabled)return;
  const token=localStorage.getItem(KEY);
  if(!token||isSessionExpired(token)){clearSessionAndRedirect(pathname);return;}
  const interval=window.setInterval(()=>{
   const current=localStorage.getItem(KEY);
   if(!current||isSessionExpired(current))clearSessionAndRedirect(window.location.pathname);
  },15000);
  function onFocus(){const current=localStorage.getItem(KEY);if(!current||isSessionExpired(current))clearSessionAndRedirect(window.location.pathname);}
  window.addEventListener("focus",onFocus);
  return()=>{window.clearInterval(interval);window.removeEventListener("focus",onFocus);};
 },[enabled,pathname,router]);
 useEffect(()=>{
  if(!enabled)return;
  const original=window.fetch;
  window.fetch=async function(input:RequestInfo|URL,init?:RequestInit):Promise<Response>{
   const response=await original.call(window,input,init);
   if(response.status===401){
    const url=typeof input==="string"?input:input instanceof URL?input.href:input.url;
    if(url.startsWith(API+"/api/")&&!url.includes("/auth/login")&&!url.includes("/auth/logout")){
     const token=localStorage.getItem(KEY);
     if(token)clearSessionAndRedirect(window.location.pathname);
    }
   }
   return response;
  };
  return()=>{window.fetch=original;};
 },[enabled]);
}
