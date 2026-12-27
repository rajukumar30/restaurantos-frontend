"use client";
import {useId,useState} from "react";
import {Eye,EyeOff} from "lucide-react";

export default function PasswordField({label,value,onChange,autoComplete,disabled,hint}:{
 label:string;value:string;onChange:(value:string)=>void;autoComplete:"current-password"|"new-password";disabled?:boolean;hint?:string;
}){
 const id=useId();
 const [visible,setVisible]=useState(false);
 return <div>
  <label htmlFor={id} className="text-sm font-semibold">{label}</label>
  <div className="relative mt-1.5">
   <input id={id} required type={visible?"text":"password"} autoComplete={autoComplete} maxLength={100} disabled={disabled}
    value={value} onChange={event=>onChange(event.target.value)} aria-describedby={hint?id+"-hint":undefined}
    className="w-full rounded-xl border border-[#dfe3d9] bg-white p-3 pr-12 text-base outline-none focus:ring-2 focus:ring-[#a8b9ab]"/>
   <button type="button" aria-label={(visible?"Hide ":"Show ")+label.toLowerCase()} onClick={()=>setVisible(shown=>!shown)}
    className="absolute inset-y-0 right-1 grid w-11 place-items-center text-[#69746b]">{visible?<EyeOff size={18}/>:<Eye size={18}/>}</button>
  </div>
  {hint&&<p id={id+"-hint"} className="mt-1 text-xs text-[#657168]">{hint}</p>}
 </div>;
}
