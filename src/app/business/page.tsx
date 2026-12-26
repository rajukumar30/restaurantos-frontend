"use client";
import {useEffect,useState} from "react";
import {useRouter} from "next/navigation";
import Link from "next/link";
import {membershipRoles,staffRole,roleHome} from "../staff/role-routes";
import {isSessionExpired} from "@/lib/session-guard";

export default function BusinessLaunch(){
 const router=useRouter();
 const [blocked,setBlocked]=useState(false);
 useEffect(()=>{
  try{
   const token=localStorage.getItem("restaurantos_access_token");
   const raw=localStorage.getItem("restaurantos_user");
   if(!token||isSessionExpired(token)||!raw){router.replace("/login?next=%2Fbusiness");return;}
   const user=JSON.parse(raw);
   const memberships=user.memberships;
   if(user.authorities?.includes("PLATFORM_ADMIN")||!Array.isArray(memberships)||!memberships.length){setBlocked(true);return;}
   const roles=membershipRoles(memberships).map(role=>role.toUpperCase());
   router.replace(roles.includes("OWNER")?"/owner/":roleHome(staffRole(roles)));
  }catch{router.replace("/login?next=%2Fbusiness");}
 },[router]);
 return <main className="grid min-h-[100dvh] place-items-center bg-white p-6 text-[#213d32]"><div className="max-w-sm text-center"><div aria-hidden="true" className="mx-auto mb-4 grid h-16 w-16 place-items-center rounded-2xl bg-[#213d32] text-4xl font-bold text-white">O<span className="sr-only">rvilo</span></div><h1 className="text-2xl font-bold">Orvilo Business</h1>{blocked?<><p className="mt-3 text-sm">This app is for restaurant owners and team members. Sign in with your restaurant account.</p><Link href="/login?next=%2Fbusiness" className="mt-5 inline-block rounded-xl bg-[#213d32] px-5 py-3 text-white">Sign in</Link></>:<p role="status" className="mt-3 text-sm">Opening your restaurant workspace…</p>}</div></main>;
}
