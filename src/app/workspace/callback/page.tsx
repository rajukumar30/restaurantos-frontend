"use client";
import {useEffect,useRef,useState} from "react";
import {consumeWorkspaceProof} from "@/lib/workspace-transfer";
import {identityEnabled,workspaceLabel,identityOrigin,proofPattern,uuidPattern,tokenClaims,dashboardPath,type IdentitySession} from "@/lib/identity-routing";
const API=(process.env.NEXT_PUBLIC_API_BASE_URL??"").replace(/\/$/,"");
export default function Callback(){
 const once=useRef(false),[error,setError]=useState("");
 useEffect(()=>{if(once.current)return;once.current=true;
  const label=workspaceLabel(window.location.hostname);
  const q=new URLSearchParams(window.location.hash.slice(1));
  const code=q.get("code")??"",state=q.get("state")??"",tenantId=q.get("tenantId")||null;
  window.history.replaceState(null,"",window.location.pathname);
  const run=async()=>{
   if(!identityEnabled||!API||!label||!proofPattern.test(code)||!proofPattern.test(state)||(label==="admin"?tenantId!==null:!tenantId||!uuidPattern.test(tenantId)))throw new Error("Invalid workspace request.");
   const verifier=consumeWorkspaceProof(state);
   if(!verifier)throw new Error("This sign-in request expired or was opened in another tab.");
   const response=await fetch(API+"/api/v1/auth/workspace/exchange",{method:"POST",cache:"no-store",headers:{"Content-Type":"application/json"},body:JSON.stringify({tenantId,label,code,verifier})});
   const payload=await response.json().catch(()=>null);
   if(!response.ok||!payload?.success)throw new Error("Workspace sign-in could not be verified. Please sign in again.");
   const user=payload.data as IdentitySession;
   const claims=tokenClaims(user.accessToken);
   const membership=user.memberships?.[0];
   if(label==="admin"?(claims.workspaceKind!=="PLATFORM"||!user.authorities.includes("PLATFORM_ADMIN")):(claims.workspaceKind!=="TENANT"||claims.workspaceTenant!==tenantId||membership?.tenantId!==tenantId||membership?.subdomain!==label))throw new Error("Workspace session mismatch.");
   localStorage.setItem("restaurantos_access_token",user.accessToken);
   const {accessToken:ignored,...profile}=user;void ignored;
   localStorage.setItem("restaurantos_user",JSON.stringify(profile));
   window.location.replace(dashboardPath({label,tenantId,name:membership?.tenantName??"Orvilo",roles:membership?.roles??""}));
  };
  void run().catch(e=>setError(e instanceof Error?e.message:"Workspace sign-in failed."));
 },[]);
 return <main className="grid min-h-screen place-items-center bg-[#f5f6f1] p-6 text-center"><div><p className="text-sm font-semibold">{error||"Verifying your secure workspace…"}</p>{error&&<a href={identityOrigin+"/login"} className="mt-4 block text-sm underline">Return to sign in</a>}</div></main>;
}
