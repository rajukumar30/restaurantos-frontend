"use client";
import {useState,useEffect,useRef} from "react";
import {INDIA_MOBILE_PATTERN,INDIA_CONTACT_PATTERN,nationalPhone,parseIndianPaste} from "@/lib/phone-validation";
type Props={value?:string;onChange?:(value:string)=>void;name?:string;required?:boolean;disabled?:boolean;mobile?:boolean;className?:string;id?:string};
export default function IndiaPhoneInput({value,onChange,name,required,disabled,mobile=true,className,id}:Props){
 const [local,setLocal]=useState("");
 const national=value===undefined?local:nationalPhone(value);
 const ref=useRef<HTMLInputElement>(null);
 function change(next:string){setLocal(next);onChange?.(next?"+91"+next:"");}
 useEffect(()=>{const form=ref.current?.form;if(!form)return;const reset=()=>setLocal("");form.addEventListener("reset",reset);return()=>form.removeEventListener("reset",reset);},[]);
 return <span className={"inline-flex items-center gap-2 "+(className??"w-full rounded-xl border bg-white p-3")}>
  <span className="shrink-0 border-r pr-2 text-xs font-semibold" aria-hidden="true">IN +91</span>
  <input id={id} ref={ref} name={name} type="tel" inputMode="numeric" autoComplete="tel-national" aria-label={mobile?"Indian mobile number, 10 digits":"Indian contact number, 10 digits"} value={national} required={required} disabled={disabled} maxLength={10} pattern={mobile?INDIA_MOBILE_PATTERN:INDIA_CONTACT_PATTERN} placeholder="10-digit number" title={mobile?"Enter 10 digits starting with 6, 7, 8 or 9":"Enter a 10-digit Indian contact number"} className="min-w-0 flex-1 bg-transparent font-normal outline-none" onChange={e=>{if(/^[0-9]{0,10}$/.test(e.target.value))change(e.target.value);}} onPaste={e=>{e.preventDefault();const pasted=parseIndianPaste(e.clipboardData.getData("text"));if(pasted!==null){change(pasted);return;}const selection=e.currentTarget;const raw=e.clipboardData.getData("text");if(!/^[0-9]+$/.test(raw))return;const next=national.slice(0,selection.selectionStart??national.length)+raw+national.slice(selection.selectionEnd??national.length);if(next.length<=10)change(next);}}/>
 </span>;
}
