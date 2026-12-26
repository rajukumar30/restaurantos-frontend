"use client";
import {useEffect,useRef,useState} from "react";
import {createWorkspaceProof} from "@/lib/workspace-transfer";
import {identityEnabled,identityOrigin,workspaceLabel} from "@/lib/identity-routing";
export default function Connect(){
 const once=useRef(false),[error,setError]=useState("");
 useEffect(()=>{if(once.current)return;once.current=true;
  const label=workspaceLabel(window.location.hostname);
  if(!identityEnabled||!label){setError("Workspace unavailable.");return;}
  void createWorkspaceProof().then(({state,challenge})=>{
   const query=new URLSearchParams({workspace:label,state,challenge});
   window.location.replace(identityOrigin+"/login?"+query.toString());
  }).catch(()=>setError("Secure connection could not be established. Enable browser session storage and retry."));
 },[]);
 return <main className="grid min-h-screen place-items-center bg-[#f5f6f1] p-6 text-center"><div><p className="text-sm font-semibold">{error||"Connecting to Orvilo identity…"}</p>{error&&<a href={identityOrigin+"/login"} className="mt-4 block text-sm underline">Return to sign in</a>}</div></main>;
}
