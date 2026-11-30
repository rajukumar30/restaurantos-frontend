"use client";
import {PublicShell} from "@/components/public-site";
import {useEffect} from "react";
import {useRouter} from "next/navigation";
import Link from "next/link";
import {QrCode,ChefHat,UtensilsCrossed,ChartNoAxesCombined,ArrowRight} from "lucide-react";
export default function WorkspaceEntry(){
 const router=useRouter();
 useEffect(()=>{
  const token=localStorage.getItem("restaurantos_access_token"),raw=localStorage.getItem("restaurantos_user");
  if(!token||!raw)return;
  try{const user=JSON.parse(raw);const memberships=user.memberships??[];const roles=JSON.stringify(memberships).toUpperCase();
   if(user.authorities?.includes("PLATFORM_ADMIN"))router.replace("/admin/");
   else if(roles.includes("OWNER"))router.replace("/owner/");
   else if(memberships.length)router.replace("/staff/");
  }catch{/* public landing remains available */}
 },[router]);
 return <PublicShell><main className="bg-[#192d26] text-white"><section className="mx-auto max-w-6xl px-6 pb-20 pt-12 sm:pt-24"><p className="text-xs font-bold uppercase tracking-[.25em] text-[#9ed9af]">Limited early access</p><h1 className="mt-5 max-w-3xl text-5xl font-black tracking-tight sm:text-7xl">Your restaurant.<br/>One connected platform.</h1><p className="mt-6 max-w-xl text-lg leading-relaxed text-[#c8d7ce]">Bring QR ordering, kitchen operations, table service and billing together with Orvilo.</p><Link href="/join" className="mt-8 inline-flex items-center gap-3 rounded-xl bg-[#e7764c] px-6 py-4 font-bold text-[#192d26]">Join the waitlist <ArrowRight size={19}/></Link><p className="mt-4 text-sm text-[#b9cbbf]">Apply for early access. No payment required to apply.</p><div className="mt-5 flex flex-wrap gap-4 text-sm font-semibold"><Link href="/features" className="underline">Explore features</Link><Link href="/pricing" className="underline">View pricing</Link><Link href="/how-it-works" className="underline">How it works</Link></div><div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{[{Icon:QrCode,title:"QR ordering",description:"Guests order directly at the table."},{Icon:ChefHat,title:"Live kitchen",description:"Keep food preparation in sync."},{Icon:UtensilsCrossed,title:"Table management",description:"Manage visits and staff handoffs."},{Icon:ChartNoAxesCombined,title:"Business insights",description:"Understand your restaurant operations."}].map(({Icon,title,description})=><div key={title} className="rounded-2xl border border-white/10 bg-white/5 p-5"><Icon className="text-[#9ed9af]" size={27}/><h2 className="mt-4 font-bold">{title}</h2><p className="mt-2 text-sm text-[#c8d7ce]">{description}</p></div>)}</div></section></main></PublicShell>;
}
