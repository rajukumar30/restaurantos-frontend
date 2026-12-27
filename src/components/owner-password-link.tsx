"use client";
import {useState} from "react";
import {identityEnabled,platformOrigin} from "@/lib/identity-routing";

const API=(process.env.NEXT_PUBLIC_API_BASE_URL??"https://restaurantos-backend-kz2r.onrender.com").replace(/\/$/,"");

export default function OwnerPasswordLink({tenantId,ownerId,email}:{tenantId:string;ownerId:string;email:string}){
 const [link,setLink]=useState<{url:string;expiresAt:string}|null>(null),[error,setError]=useState(""),[busy,setBusy]=useState(false),[copied,setCopied]=useState(false);
 async function create(){
  if(!window.confirm("Create a password reset link for "+email+"? Anyone with the link can take over this owner account, so confirm who is asking first."))return;
  setBusy(true);setError("");setCopied(false);
  try{
   const response=await fetch(API+"/api/v1/platform/restaurants/"+encodeURIComponent(tenantId)+"/owners/"+encodeURIComponent(ownerId)+"/password-reset",
    {method:"POST",cache:"no-store",headers:{Authorization:"Bearer "+localStorage.getItem("restaurantos_access_token")}});
   const payload=await response.json().catch(()=>null);
   if(!response.ok||!payload?.success)throw new Error(payload?.detail||payload?.message||"Unable to create a reset link.");
   // The administration host does not serve the public reset page.
   setLink({url:(identityEnabled?platformOrigin:window.location.origin)+"/reset-password#"+payload.data.token,expiresAt:payload.data.expiresAt});
  }catch(failure){setError(failure instanceof Error?failure.message:"Unable to create a reset link.");}
  finally{setBusy(false);}
 }
 async function copy(){
  if(!link)return;
  try{await navigator.clipboard.writeText(link.url);setCopied(true);}catch{setError("Copy failed. Select the link and copy it manually.");}
 }
 return <div className="pt-2">
  <button type="button" disabled={busy} onClick={()=>void create()} className="rounded-xl border px-3 py-2 text-xs font-bold disabled:opacity-50">{busy?"Creating…":link?"Create a replacement link":"Create password reset link"}</button>
  {link&&<div className="mt-3 rounded-xl border border-green-200 bg-green-50 p-3">
   <p className="text-xs">Send privately to {email}. Works once, until {new Date(link.expiresAt).toLocaleString("en-IN")}.</p>
   <div className="mt-2 flex gap-2"><input readOnly aria-label="Password reset link" value={link.url} onFocus={event=>event.target.select()} className="min-w-0 flex-1 rounded-lg border bg-white p-2 text-xs"/><button type="button" onClick={()=>void copy()} className="rounded-lg border bg-white px-3 text-xs font-bold">{copied?"Copied":"Copy"}</button></div>
  </div>}
  {error&&<p role="alert" className="mt-2 text-xs text-red-700">{error}</p>}
 </div>;
}
