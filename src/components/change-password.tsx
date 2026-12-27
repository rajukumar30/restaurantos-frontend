"use client";
import {useRef,useState,type FormEvent} from "react";
import PasswordField from "@/components/password-field";
import {PASSWORD_HINT,passwordProblem,passwordRequest} from "@/lib/password";
import {signOutWorkspace} from "@/lib/session-guard";

export default function ChangePassword(){
 const [current,setCurrent]=useState(""),[next,setNext]=useState(""),[confirm,setConfirm]=useState("");
 const [error,setError]=useState(""),[busy,setBusy]=useState(false);
 const lock=useRef(false);
 async function submit(event:FormEvent<HTMLFormElement>){
  event.preventDefault();
  if(lock.current)return;
  const problem=passwordProblem(next,confirm);
  if(problem){setError(problem);return;}
  lock.current=true;setBusy(true);setError("");
  try{
   await passwordRequest("change",{currentPassword:current,newPassword:next},localStorage.getItem("restaurantos_access_token")??"");
   await signOutWorkspace("password-changed");
  }catch(failure){
   setError(failure instanceof Error?failure.message:"Unable to change your password.");
   lock.current=false;setBusy(false);
  }
 }
 return <main className="p-4 sm:p-8"><section className="max-w-lg rounded-2xl border border-[#e1e5da] bg-white p-5 sm:p-7">
  <h1 className="text-2xl font-extrabold tracking-tight">Change password</h1>
  <p className="mt-2 text-sm text-[#657168]">You will be signed out on every device and asked to sign in with the new password.</p>
  <form onSubmit={submit} className="mt-6 space-y-5">
   <PasswordField label="Current password" value={current} onChange={setCurrent} autoComplete="current-password" disabled={busy}/>
   <PasswordField label="New password" value={next} onChange={setNext} autoComplete="new-password" disabled={busy} hint={PASSWORD_HINT}/>
   <PasswordField label="Confirm new password" value={confirm} onChange={setConfirm} autoComplete="new-password" disabled={busy}/>
   {error&&<p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-800">{error}</p>}
   <button disabled={busy} className="w-full rounded-xl bg-[#213d32] p-3 font-bold text-white disabled:opacity-50">{busy?"Changing…":"Change password"}</button>
  </form>
 </section></main>;
}
