"use client";
import {useState} from "react";
import PasswordField from "@/components/password-field";
import {PASSWORD_HINT,passwordProblem} from "@/lib/password";

/** Sits inside the staff editor form, so it saves with its own button rather than a nested form. */
export default function StaffPasswordReset({name,disabled,onReset}:{name:string;disabled:boolean;onReset:(password:string)=>Promise<void>}){
 const [open,setOpen]=useState(false),[password,setPassword]=useState(""),[error,setError]=useState(""),[done,setDone]=useState(false),[busy,setBusy]=useState(false);
 async function save(){
  const problem=passwordProblem(password);
  if(problem){setError(problem);return;}
  setBusy(true);setError("");
  try{await onReset(password);setPassword("");setOpen(false);setDone(true);}
  catch(failure){setError(failure instanceof Error?failure.message:"Unable to reset the password.");}
  finally{setBusy(false);}
 }
 // Enter must set the password, not submit the surrounding staff form.
 return <section onKeyDown={event=>{if(event.key==="Enter"&&event.target instanceof HTMLInputElement){event.preventDefault();if(!busy&&!disabled)void save();}}} className="space-y-3 rounded-xl border bg-white p-3">
  <div className="flex items-center justify-between gap-3"><h3 className="text-sm font-bold">Password</h3>
   {!open&&<button type="button" disabled={disabled} onClick={()=>{setOpen(true);setDone(false);}} className="min-h-10 rounded-xl border px-3 text-xs font-semibold disabled:opacity-50">Reset password</button>}</div>
  {done&&<p role="status" className="text-xs text-green-800">Temporary password set. Share it securely and ask {name} to change it after signing in.</p>}
  {open&&<>
   <PasswordField label="New temporary password" value={password} onChange={setPassword} autoComplete="new-password" disabled={busy} hint={PASSWORD_HINT}/>
   <p className="text-xs text-[#657168]">{name} will be signed out on every device.</p>
   {error&&<p role="alert" className="text-xs text-red-800">{error}</p>}
   <div className="flex gap-2">
    <button type="button" disabled={busy} onClick={()=>{setOpen(false);setPassword("");setError("");}} className="min-h-10 flex-1 rounded-xl border px-3 text-xs font-semibold">Cancel</button>
    <button type="button" disabled={busy||disabled} onClick={()=>void save()} className="min-h-10 flex-1 rounded-xl bg-[#213d32] px-3 text-xs font-bold text-white disabled:opacity-50">{busy?"Saving…":"Set password"}</button>
   </div>
  </>}
 </section>;
}
