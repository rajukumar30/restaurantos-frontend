"use client";
import {useRef,useState,type FormEvent} from "react";
import Link from "next/link";
import {PublicIntro,PublicShell} from "@/components/public-site";
import {passwordRequest} from "@/lib/password";

export default function ForgotPassword(){
 const [email,setEmail]=useState(""),[sent,setSent]=useState(false),[error,setError]=useState(""),[busy,setBusy]=useState(false);
 const lock=useRef(false);
 async function submit(event:FormEvent<HTMLFormElement>){
  event.preventDefault();
  if(lock.current)return;
  lock.current=true;setBusy(true);setError("");
  try{await passwordRequest("forgot",{email:email.trim()});setSent(true);}
  catch(failure){setError(failure instanceof Error?failure.message:"Unable to request a reset link.");}
  finally{lock.current=false;setBusy(false);}
 }
 return <PublicShell path="/forgot-password"><main>
  <PublicIntro eyebrow="Account help" title="Forgot your password?" description="We’ll email you a link to choose a new one."/>
  <div className="marketing-wrap marketing-content-block"><section className="marketing-form max-w-lg">
   {sent?<div role="status" className="space-y-3 text-sm">
     <h2>Check your email</h2>
     <p>If <strong className="break-all">{email.trim()}</strong> has an Orvilo account, a reset link is on its way. It works once and expires in 30 minutes.</p>
     <p>Nothing after a few minutes? Check your spam folder. You can ask for another link after five minutes.</p>
    </div>
   :<form onSubmit={submit} className="space-y-5">
     <label className="block text-sm font-semibold">Email address<input required type="email" autoComplete="email" maxLength={255} disabled={busy} value={email} onChange={event=>setEmail(event.target.value)} className="mt-1.5 w-full rounded-xl border p-3 text-base"/></label>
     {error&&<p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-800">{error}</p>}
     <button disabled={busy} className="marketing-button w-full disabled:opacity-65">{busy?"Sending…":"Email me a reset link"}</button>
     <p className="text-sm text-[#505b4f]">Restaurant staff can also ask their restaurant owner to set a new temporary password.</p>
    </form>}
   <p className="mt-5 text-sm"><Link className="font-bold underline" href="/login">Back to sign in</Link></p>
  </section></div>
 </main></PublicShell>;
}
