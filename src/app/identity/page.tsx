"use client";
import {useEffect,useRef,useState,type FormEvent} from "react";
import {ArrowRight,Building2,Eye,EyeOff,LockKeyhole,ShieldCheck,UtensilsCrossed} from "lucide-react";
import {identityEnabled,identityHost,identityKey,platformOrigin,workspaceOrigin,workspaceChoices,isIdentitySession,proofPattern,tokenClaims,type IdentitySession,type WorkspaceChoice} from "@/lib/identity-routing";

const API=(process.env.NEXT_PUBLIC_API_BASE_URL??"").replace(/\/$/,"");
const field="mt-2 w-full rounded-xl border border-[#e0e4df] bg-white px-4 py-3 text-sm outline-none focus:border-[#d56a45] focus:ring-2 focus:ring-[#f7e2d8]";
async function post(path:string,body:unknown,token?:string){
 if(!API)throw new Error("Identity service is not configured.");
 const response=await fetch(API+"/api/v1/auth/"+path,{method:"POST",cache:"no-store",headers:{"Content-Type":"application/json",...(token?{Authorization:"Bearer "+token}:{})},body:JSON.stringify(body)});
 return {response,payload:await response.json().catch(()=>null)};
}
export default function IdentityPage(){
 const [session,setSession]=useState<IdentitySession|null>(null),[ready,setReady]=useState(false),[email,setEmail]=useState(""),[password,setPassword]=useState(""),[show,setShow]=useState(false),[mfa,setMfa]=useState(false),[code,setCode]=useState(""),[error,setError]=useState(""),[notice,setNotice]=useState(""),[busy,setBusy]=useState(false);
 const started=useRef(false),initial=useRef(false);
 const request=useRef<{label:string;state:string;challenge:string}|null>(null);
 async function open(choice:WorkspaceChoice, current:IdentitySession){
  const destination=workspaceOrigin(choice.label);
  if(!destination)return;
  setBusy(true);setError("");
  try{
   const target=request.current;
   if(!target||target.label!==choice.label){window.location.replace(destination+"/workspace/connect");return;}
   const {response,payload}=await post("workspace/issue",{tenantId:choice.tenantId,label:choice.label,challenge:target.challenge},current.accessToken);
   if(response.status===401){localStorage.removeItem(identityKey);setSession(null);setError("Your session expired. Sign in again.");return;}
   if(!response.ok||!payload?.success||!proofPattern.test(payload.data?.code??""))throw new Error("Workspace access could not be verified. Please try again.");
   const fragment=new URLSearchParams({code:payload.data.code,state:target.state,tenantId:choice.tenantId??""});
   window.location.replace(destination+"/workspace/callback#"+fragment.toString());
  }catch(e){setError(e instanceof Error?e.message:"Unable to open workspace.");}finally{setBusy(false);}
 }
 function continueSession(current:IdentitySession){
  const choices=workspaceChoices(current);
  const target=request.current;
  if(target){const selected=choices.find(c=>c.label===target.label);if(selected){void open(selected,current);return;}setError("This account does not have access to the requested workspace.");return;}
  if(choices.length===1)void open(choices[0],current);
  if(!choices.length)setError("No active workspace is assigned to this account.");
 }
 useEffect(()=>{
  if(initial.current)return;initial.current=true;
  if(!identityEnabled||window.location.hostname!==identityHost){setReady(true);return;}
  const q=new URLSearchParams(window.location.search);
  const label=q.get("workspace"),state=q.get("state"),challenge=q.get("challenge");
  if(label&&state&&challenge&&workspaceOrigin(label)&&proofPattern.test(state)&&proofPattern.test(challenge))request.current={label,state,challenge};
  if(q.has("workspace")&&!request.current)setError("Invalid workspace request. Sign in to select a workspace.");
  let saved:IdentitySession|null=null;
  try{saved=JSON.parse(localStorage.getItem(identityKey)??"null");}catch{}
  const fragment=new URLSearchParams(window.location.hash.slice(1));
  const signout=fragment.get("signedOut");
  if(fragment.get("reason")==="password-changed")setNotice("Password changed. Sign in with your new password.");
  if(signout&&saved&&tokenClaims(saved.accessToken).jti===signout){localStorage.removeItem(identityKey);saved=null;}
  if(signout)window.history.replaceState(null,"",window.location.pathname+window.location.search);
  if(isIdentitySession(saved)){setSession(saved);continueSession(saved);}else localStorage.removeItem(identityKey);
  setReady(true);
 // The navigation request is intentionally parsed once per document load.
 // eslint-disable-next-line react-hooks/exhaustive-deps
 },[]);
 async function submit(e:FormEvent){
  e.preventDefault();if(busy||started.current)return;started.current=true;setBusy(true);setError("");
  try{
   const {response,payload}=await post("workspace/login",{email:email.trim(),password,...(mfa?{authenticatorCode:code}:{})});
   if(response.status===428){setMfa(true);setCode("");return;}
   if(response.status===429)throw new Error("Too many sign-in attempts. Try again shortly.");
   if(!response.ok||!payload?.success||!isIdentitySession(payload.data))throw new Error("Unable to sign in. Check your credentials or contact your administrator.");
   const current=payload.data as IdentitySession;
   localStorage.setItem(identityKey,JSON.stringify(current));setPassword("");setCode("");setSession(current);continueSession(current);
  }catch(e){setError(e instanceof Error?e.message:"Sign-in failed.");}finally{started.current=false;setBusy(false);}
 }
 async function signout(){
  if(!session)return;setBusy(true);setError("");
  try{const res=await fetch(API+"/api/v1/auth/logout",{method:"POST",headers:{Authorization:"Bearer "+session.accessToken},cache:"no-store"});
   if(!res.ok&&res.status!==401)throw new Error("Sign-out could not be confirmed. Retry.");
   localStorage.removeItem(identityKey);setSession(null);setPassword("");setMfa(false);setCode("");
  }catch(e){setError(e instanceof Error?e.message:"Unable to sign out.");}finally{setBusy(false);}
 }
 if(!ready)return <main className="grid min-h-screen place-items-center text-sm text-[#657267]">Opening secure identity…</main>;
 if(!identityEnabled||window.location.hostname!==identityHost)return <main className="grid min-h-screen place-items-center"><a href={platformOrigin+"/login"}>Return to Orvilo</a></main>;
 return <main className="min-h-screen bg-[#f5f6f1] text-[#1b241f] lg:grid lg:grid-cols-[.9fr_1.1fr]">
  <aside className="flex flex-col justify-between bg-[#1b2b23] p-8 text-white sm:p-12 lg:min-h-screen lg:p-16">
   <a href={platformOrigin} className="flex items-center gap-3 text-2xl font-bold tracking-tight"><span className="grid h-10 w-10 place-items-center rounded-xl bg-[#e7764c]"><UtensilsCrossed size={21}/></span>Orvilo</a>
   <div className="my-10 max-w-lg"><p className="text-xs font-bold uppercase tracking-[.2em] text-[#b5c6b8]">One identity. Every workspace.</p><h1 className="mt-5 text-4xl font-semibold tracking-tight sm:text-5xl">Your restaurant, connected.</h1><p className="mt-5 text-sm leading-7 text-[#c0cdc2]">Sign in securely to manage your restaurant, team and daily operations.</p></div>
   <div className="flex items-center gap-2 text-xs text-[#b5c6b8]"><ShieldCheck size={18}/> Centralized identity · Isolated workspaces</div>
  </aside>
  <section className="flex items-center justify-center p-5 sm:p-10"><div className="w-full max-w-md rounded-3xl border border-[#e5e8e0] bg-white p-7 shadow-sm sm:p-10">
   <p className="text-xs font-semibold uppercase tracking-widest text-[#67786c]">Orvilo identity</p>
   <h2 className="mt-3 text-3xl font-semibold tracking-tight">{session?"Choose your workspace":"Welcome back"}</h2>
   <p className="mt-2 text-sm text-[#66736a]">{session?session.name+" · "+session.email:"Sign in with your restaurant account."}</p>
   {error&&<p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-800">{error}</p>}
   {notice&&!session&&!error&&<p role="status" className="mt-4 rounded-xl bg-[#eaf2e9] p-3 text-sm">{notice}</p>}
   {session?<div className="mt-6 space-y-3">{workspaceChoices(session).map(choice=><button disabled={busy} key={choice.label} onClick={()=>void open(choice,session)} className="flex w-full items-center gap-3 rounded-xl border p-4 text-left hover:border-[#d56a45] disabled:opacity-50"><Building2 className="shrink-0 text-[#b85d3e]" size={21}/><span className="min-w-0 flex-1"><strong className="block truncate text-sm">{choice.name}</strong><small className="text-[#66736a]">{choice.roles}</small></span><ArrowRight size={18}/></button>)}<button disabled={busy} onClick={()=>void signout()} className="mt-4 text-sm font-semibold underline">Sign out or use a different account</button></div>:<form onSubmit={submit} className="mt-7 space-y-5">
    <label className="block text-sm font-semibold">Email address<input required type="email" autoComplete="username" maxLength={255} value={email} onChange={e=>{setEmail(e.target.value);setMfa(false);setCode("");}} className={field} placeholder="you@restaurant.com"/></label>
    <label className="block text-sm font-semibold">Password<span className="relative block"><input required type={show?"text":"password"} autoComplete="current-password" maxLength={100} value={password} onChange={e=>setPassword(e.target.value)} className={field+" pr-12"} placeholder="Enter your password"/><button type="button" aria-label={show?"Hide password":"Show password"} onClick={()=>setShow(!show)} className="absolute right-4 top-5 text-[#69746b]">{show?<EyeOff size={18}/>:<Eye size={18}/>}</button></span></label>
    {mfa&&<label className="block text-sm font-semibold">Authenticator code<input required inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} value={code} onChange={e=>setCode(e.target.value.replace(/[^0-9]/g,""))} className={field}/></label>}
    <button disabled={busy} className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#1b2b23] py-3.5 text-sm font-semibold text-white disabled:opacity-50"><LockKeyhole size={17}/>{busy?"Signing in…":"Sign in securely"}</button>
   <p className="text-center text-sm"><a className="font-semibold underline" href={platformOrigin+"/forgot-password"}>Forgot your password?</a></p></form>}
   <p className="mt-7 border-t pt-5 text-xs text-[#66736a]">Need access? Contact your restaurant administrator. <a href={platformOrigin} className="underline">Back to Orvilo</a></p>
  </div></section>
 </main>;
}
