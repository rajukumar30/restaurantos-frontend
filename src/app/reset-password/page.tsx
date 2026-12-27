"use client";
import {useEffect,useRef,useState,type FormEvent} from "react";
import Link from "next/link";
import {PublicIntro,PublicShell} from "@/components/public-site";
import PasswordField from "@/components/password-field";
import {PASSWORD_HINT,passwordProblem,passwordRequest,resetTokenPattern} from "@/lib/password";

export default function ResetPassword(){
 const [token,setToken]=useState(""),[ready,setReady]=useState(false),[done,setDone]=useState(false);
 const [password,setPassword]=useState(""),[confirm,setConfirm]=useState(""),[error,setError]=useState(""),[busy,setBusy]=useState(false);
 const lock=useRef(false);
 useEffect(()=>{
  const value=window.location.hash.slice(1);
  if(resetTokenPattern.test(value)){
   setToken(value);
   // Keep the link out of browser history and screenshots.
   window.history.replaceState(null,"",window.location.pathname);
  }
  setReady(true);
 },[]);
 async function submit(event:FormEvent<HTMLFormElement>){
  event.preventDefault();
  if(lock.current)return;
  const problem=passwordProblem(password,confirm);
  if(problem){setError(problem);return;}
  lock.current=true;setBusy(true);setError("");
  try{await passwordRequest("reset",{token,newPassword:password});setDone(true);setPassword("");setConfirm("");setToken("");}
  catch(failure){setError(failure instanceof Error?failure.message:"Unable to reset your password.");}
  finally{lock.current=false;setBusy(false);}
 }
 return <PublicShell path="/reset-password"><main>
  <PublicIntro eyebrow="Account help" title="Choose a new password." description="You will be signed out everywhere else once it is saved."/>
  <div className="marketing-wrap marketing-content-block"><section className="marketing-form max-w-lg">
   {!ready?<p className="text-sm">Checking your link…</p>
   :done?<div role="status"><p>Your password has been changed.</p><Link href="/login" className="marketing-button mt-5 inline-block">Sign in</Link></div>
   :!token?<div className="space-y-4 text-sm"><p>This reset link is incomplete or was already opened in this tab. Open it again from your message, or ask for a new one.</p><Link className="font-bold underline" href="/forgot-password">Request a new link</Link></div>
   :<form onSubmit={submit} className="space-y-5">
     <PasswordField label="New password" value={password} onChange={setPassword} autoComplete="new-password" disabled={busy} hint={PASSWORD_HINT}/>
     <PasswordField label="Confirm new password" value={confirm} onChange={setConfirm} autoComplete="new-password" disabled={busy}/>
     {error&&<p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-800">{error}</p>}
     <button disabled={busy} className="marketing-button w-full disabled:opacity-65">{busy?"Saving…":"Save new password"}</button>
     <p className="text-sm"><Link className="underline" href="/forgot-password">Request a new link</Link></p>
    </form>}
  </section></div>
 </main></PublicShell>;
}
