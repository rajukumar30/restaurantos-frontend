"use client";
import {clearSessionAndRedirect,signOutWorkspace,workspaceSessionMatchesHost,isSessionExpired,useSessionGuard} from "@/lib/session-guard";
import Link from "next/link";
import {usePathname,useRouter} from "next/navigation";
import {useEffect,useRef,useState} from "react";
import {LayoutDashboard,ChefHat,UtensilsCrossed,Wallet,Menu,X,LogOut,ShieldCheck,Users,ClipboardList,Clock3,History,KeyRound} from "lucide-react";
import {readRestaurantServiceType, type RestaurantServiceType} from "@/lib/restaurant-service-type";
import {StaffBootstrapContext,type StaffAccess,type StaffBootstrap} from "./bootstrap-context";
import {staffRole,roleHome} from "./role-routes";
const API=process.env.NEXT_PUBLIC_API_BASE_URL??"https://krlio-g5egfgctbteadvc4.westus3-01.azurewebsites.net";
async function fetchWithTimeout(url:string,headers:HeadersInit,signal?:AbortSignal){const controller=new AbortController();const abort=()=>controller.abort();signal?.addEventListener("abort",abort,{once:true});if(signal?.aborted)abort();const timeout=setTimeout(abort,20000);try{return await fetch(url,{headers,signal:controller.signal,cache:"no-store"});}finally{clearTimeout(timeout);signal?.removeEventListener("abort",abort);}}
const emptyAccess: StaffAccess = {roles:[],permissions:[]};
type Feature={key:string;effectiveEnabled:boolean};
class StaffAccessUnavailable extends Error {
 constructor(message="Account disabled or access denied. Contact your restaurant administrator."){super(message);}
}
const featureForRoute=(href:string):string|null=>href==="/staff/floor"||href==="/staff/operations/manager-orders"?"GUEST_ORDERING":href.includes("/kitchen")?"KITCHEN_DISPLAY":href.includes("/waiter")||href==="/staff/tables"?"WAITER_DASHBOARD":null;
type NavItem={href:string;label:string;icon:typeof LayoutDashboard};
const navigation:NavItem[]=[
 {href:"/staff/manager",label:"Dashboard",icon:LayoutDashboard},
 {href:"/staff/kitchen",label:"Kitchen display",icon:ChefHat},
 {href:"/staff/tables",label:"Table service",icon:UtensilsCrossed},
 {href:"/staff/billing",label:"Billing & payments",icon:Wallet}
];
export default function StaffLayout({children}:{children:React.ReactNode}){
 const pathname=usePathname(),router=useRouter();
 const [open,setOpen]=useState(false),[loading,setLoading]=useState(true);
 const [bootstrap,setBootstrap]=useState<StaffBootstrap|null>(null);
 const access=bootstrap?.access??emptyAccess;
 const pathRef=useRef(pathname);
 pathRef.current=pathname;
 useSessionGuard(!!bootstrap);
 const [restaurant,setRestaurant]=useState("Restaurant workspace");
 const [name,setName]=useState("Team member");
 const [error,setError]=useState("");
 const [retry,setRetry]=useState(0);
 const [showSlowMessage,setShowSlowMessage]=useState(false);
 useEffect(()=>{if(!loading){setShowSlowMessage(false);return;}const timer=setTimeout(()=>setShowSlowMessage(true),3500);return()=>clearTimeout(timer);},[loading,retry]);
 const [features,setFeatures]=useState<Set<string>>(new Set());
 const [featuresReady,setFeaturesReady]=useState(false);
 const [serviceType,setServiceType]=useState<RestaurantServiceType|null>(null);
 useEffect(()=>{
  const controller=new AbortController();
  let running=false;

  async function refresh(initial:boolean) {
   if(running||controller.signal.aborted)return;
   const token=localStorage.getItem("restaurantos_access_token");
   const raw=localStorage.getItem("restaurantos_user");
   if(!token||!raw){router.replace("/login?next="+encodeURIComponent(pathRef.current));return;}
   if(isSessionExpired(token)||!workspaceSessionMatchesHost(token,raw)){clearSessionAndRedirect(pathRef.current);return;}
   running=true;
   try{
    const user=JSON.parse(raw);
    const membership=user.memberships?.[0];
    if(!membership?.tenantId){router.replace("/login");return;}
    setRestaurant(membership.tenantName||"Restaurant workspace");
    setName(user.name||"Team member");
    const tenantId=membership.tenantId as string;
    const base="/tenants/"+encodeURIComponent(tenantId);
    const headers={Authorization:"Bearer "+token};
    async function loadData(path:string){
     const response=await fetchWithTimeout(API+"/api/v1"+base+path,headers,controller.signal);
     if(controller.signal.aborted)throw new DOMException("Aborted","AbortError");
     if(response.status===401){clearSessionAndRedirect(pathRef.current);throw new Error("Session expired.");}
     if(response.status===403||response.status===404)throw new StaffAccessUnavailable();
     const payload=await response.json().catch(()=>null);
     if(!response.ok||!payload?.success)throw new Error(payload?.message||"Could not load staff access.");
     return payload.data;
    }
    const [entitlements,branches,type]=await Promise.all([
     loadData("/staff-operations/features"),
     loadData("/staff-operations/branches"),
     readRestaurantServiceType(base+"/service-type",{headers,signal:controller.signal})
    ]);
    if(!Array.isArray(entitlements?.features)||!Array.isArray(branches))throw new Error("Invalid staff workspace response.");
    if(!branches.length)throw new StaffAccessUnavailable("No active branch is assigned to this account.");
    const nextAccess=await loadData("/staff-operations/access?branchId="+encodeURIComponent(branches[0].id));
    if(!Array.isArray(nextAccess?.roles)||!Array.isArray(nextAccess?.permissions))throw new Error("Invalid staff permissions.");
    if(controller.signal.aborted)return;
    if(localStorage.getItem("restaurantos_access_token")!==token)return;
    const snapshot:StaffBootstrap={token,tenantId,branches,access:nextAccess};
    setBootstrap(previous=>JSON.stringify(previous)===JSON.stringify(snapshot)?previous:snapshot);
    setFeatures(new Set<string>((entitlements.features as Feature[]).filter(f=>f.effectiveEnabled).map(f=>f.key)));
    setServiceType(type);
    setFeaturesReady(true);
    setError("");
   }catch(e){
    if(!controller.signal.aborted&&(initial||e instanceof StaffAccessUnavailable)){
     setBootstrap(null);
     setFeatures(new Set());
     setFeaturesReady(false);
     setError(e instanceof Error&&e.name==="AbortError"?"The server is taking too long to respond. Please retry.":e instanceof Error?e.message:"Cannot load staff access");
    }
   }finally{
    running=false;
    if(initial&&!controller.signal.aborted)setLoading(false);
   }
  }

  void refresh(true);
  const onVisible=()=>{if(document.visibilityState==="visible")void refresh(false);};
  window.addEventListener("focus",onVisible);
  document.addEventListener("visibilitychange",onVisible);
  const interval=window.setInterval(onVisible,30000);
  return()=>{
   controller.abort();
   window.removeEventListener("focus",onVisible);
   document.removeEventListener("visibilitychange",onVisible);
   window.clearInterval(interval);
  };
 },[router,retry]);
 const roles=access.roles.map(r=>r.toUpperCase());
 const resolvedRole=staffRole(roles);
 const selfService=serviceType==="SELF_SERVICE_DINE_IN";
 const canPickup=features.has("GUEST_ORDERING")&&access.permissions.includes("kitchen:operate");
 const canCloseout=roles.some(role=>["CASHIER","MANAGER","OWNER"].includes(role))&&access.permissions.includes("payments:read");
 const manualCheckout=!selfService&&features.has("GUEST_ORDERING")&&!!access.canRecordManualPayment;
 const home=selfService?(canPickup&&(!canCloseout||resolvedRole!=="CASHIER")?"/staff/pickup":"/staff/pickup-payments"):roleHome(resolvedRole);
 const roleFeature=resolvedRole==="KITCHEN"?"KITCHEN_DISPLAY":resolvedRole==="WAITER"?"WAITER_DASHBOARD":null;
 const roleDisabled=!selfService&&!!roleFeature&&!features.has(roleFeature);
 const landing=roleDisabled&&manualCheckout?"/staff/billing":home;
 const previousRoleHome=["/staff/manager","/staff/general"].includes(pathname)&&pathname!==home;
 const manager=resolvedRole==="MANAGER";
 const kitchen=(resolvedRole==="KITCHEN"||manager)&&features.has("KITCHEN_DISPLAY");
 const waiter=(resolvedRole==="WAITER"||manager)&&features.has("WAITER_DASHBOARD");
 const cashier=resolvedRole==="CASHIER"||manager;
 const featureAllowed=(href:string)=>{const key=featureForRoute(href);return !key||features.has(key);};
 const allowed=(href:string)=>featureAllowed(href)&&(href===home||
 (href==="/staff/kitchen"&&kitchen&&access.permissions.includes("kitchen:operate"))||
 (href==="/staff/tables"&&waiter&&access.permissions.includes("orders:manage"))||
 (href==="/staff/billing"&&(manualCheckout||cashier&&access.permissions.includes("payments:read"))));
 const extra=[
  ...((manager||waiter)&&access.permissions.includes("floor:read")?[{href:"/staff/floor",label:"Live Floor",icon:LayoutDashboard}]:[]),
  ...(kitchen&&access.permissions.includes("kitchen:operate")?[
   {href:"/staff/operations/kitchen-history",label:"Kitchen history",icon:History}]:[]),
  ...(waiter&&access.permissions.includes("orders:manage")?[
   {href:"/staff/operations/waiter-orders",label:"Active orders",icon:ClipboardList},
   {href:"/staff/operations/waiter-history",label:"Order history",icon:History}]:[]),
  ...(manager&&access.permissions.includes("orders:manage")?[
   {href:"/staff/operations/manager-orders",label:"Live orders",icon:Clock3}]:[]),
  ...(cashier&&access.permissions.includes("payments:read")?[
   {href:"/staff/operations/cashier-orders",label:"Billing queue",icon:ClipboardList}]:[])
 ];
 const links=selfService?[
  ...(canPickup?[{href:"/staff/pickup",label:"Pickup orders",icon:ChefHat}]:[]),
  ...(canCloseout?[{href:"/staff/pickup-payments",label:"Self-service payments",icon:Wallet}]:[])
 ]:[{href:home,label:resolvedRole==="KITCHEN"?"Kitchen display":resolvedRole==="WAITER"?"Table service":resolvedRole==="CASHIER"?"Cashier overview":"Dashboard",icon:resolvedRole==="KITCHEN"?ChefHat:resolvedRole==="WAITER"?UtensilsCrossed:resolvedRole==="CASHIER"?Wallet:LayoutDashboard},
 ...navigation.slice(1).filter(item=>item.href!==home&&allowed(item.href)),...extra].filter(item=>featureAllowed(item.href)).filter((item,index,items)=>items.findIndex(other=>other.href===item.href||other.label===item.label)===index);
 const current=pathname==="/staff"||pathname==="/staff/"?home:pathname;
 const title=links.find(item=>item.href===current)?.label||(current==="/staff/password"?"Change password":"Staff workspace");
 const role=manager?"Manager":resolvedRole==="KITCHEN"?"Kitchen staff":resolvedRole==="WAITER"?"Waiter":resolvedRole==="CASHIER"?"Cashier":"Staff";
 useEffect(()=>{if(loading||error||roleDisabled&&!manualCheckout||selfService&&!(canPickup||canCloseout))return;if(pathname==="/staff/dashboard"||pathname==="/staff"||pathname==="/staff/"||previousRoleHome||selfService&&pathname===roleHome(resolvedRole)){router.replace(landing);}else if(roleDisabled&&manualCheckout&&pathname===home){router.replace(landing);}},[loading,error,roleDisabled,manualCheckout,pathname,previousRoleHome,home,landing,router,selfService,canPickup,canCloseout,resolvedRole]);
 function logout(){void signOutWorkspace();}
 if(loading||!featuresReady&&!error)return <main className="grid min-h-screen place-items-center text-sm text-[#77796f]"><div className="text-center"><p className="font-semibold">Opening staff workspace…</p>{showSlowMessage&&<><p className="mt-2 text-xs text-[#77796f]">Still connecting securely to your restaurant. Please keep this page open.</p></>}</div></main>;
 if(error)return <main className="grid min-h-screen place-items-center bg-[#f7f7f4] p-6"><div className="max-w-md rounded-2xl border bg-white p-8 text-center"><ShieldCheck className="mx-auto mb-3 text-[#e7764c]"/><h1 className="font-bold">Staff access unavailable</h1><p className="mt-2 text-sm text-[#77796f]">{error}</p><div className="mt-5 flex justify-center gap-2"><button className="rounded-xl border px-4 py-2" onClick={()=>{setLoading(true);setError("");setRetry(n=>n+1);}}>Retry</button><button className="rounded-xl bg-[#1b241f] px-4 py-2 text-white" onClick={logout}>Return to login</button></div></div></main>;
 if(roleDisabled&&!manualCheckout)return <main className="grid min-h-screen place-items-center bg-[#f7f7f4] p-6"><div className="max-w-md rounded-2xl border bg-white p-8 text-center"><ShieldCheck className="mx-auto mb-3 text-[#e7764c]"/><h1 className="text-lg font-bold">Account access disabled</h1><p className="mt-2 text-sm text-[#77796f]">Your {resolvedRole==="KITCHEN"?"Kitchen":"Waiter"} feature is not included in the restaurant&apos;s active plan. Contact your restaurant administrator.</p><button onClick={logout} className="mt-5 rounded-xl bg-[#1b241f] px-5 py-3 text-sm text-white">Return to login</button></div></main>;
 if(selfService&&!canPickup&&!canCloseout)return <main className="grid min-h-screen place-items-center p-6"><div className="text-center"><p className="font-semibold">This account has no self-service workspace access.</p><button type="button" onClick={logout} className="mt-3 underline">Sign out</button></div></main>;
 if(!["/staff/dashboard","/staff","/staff/","/staff/password"].includes(pathname)&&!links.some(item=>item.href===current))return <main className="grid min-h-screen place-items-center p-6"><div className="text-center"><ShieldCheck className="mx-auto mb-3"/><p className="font-semibold">This page is not available for your role.</p><Link className="mt-3 inline-block text-[#d36a45]" href={landing}>Go to dashboard</Link></div></main>;
 return <div className="min-h-screen bg-[#f7f7f4] text-[#20241f] lg:flex">
 {open&&<button aria-label="Close navigation" className="fixed inset-0 z-30 bg-black/50 lg:hidden" onClick={()=>setOpen(false)}/>}
 <aside className={`fixed inset-y-0 left-0 z-40 flex w-[260px] flex-col bg-[#1b241f] text-white transition-transform duration-200 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${open?"translate-x-0":"-translate-x-full"}`}>
  <div className="flex items-center justify-between px-6 pb-7 pt-7"><Link href={landing} onClick={()=>setOpen(false)} className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-[#e7764c] text-xl font-black">o.</span><span className="text-xl font-extrabold tracking-[-.06em]">Orv<span className="text-[#f18c66]">ilo</span></span></Link><button aria-label="Close menu" className="lg:hidden" onClick={()=>setOpen(false)}><X size={20}/></button></div>
  <div className="mx-4 mb-8 rounded-2xl border border-white/10 bg-white/[.06] p-3"><p className="text-[10px] font-bold uppercase tracking-widest text-[#aebdb2]">Staff workspace</p><p className="mt-2 truncate text-sm font-semibold">{restaurant}</p><p className="mt-1 truncate text-xs text-[#aebdb2]">{role} · {name}</p></div>
  <nav aria-label="Staff navigation" className="min-h-0 flex-1 overflow-y-auto px-3"><p className="px-4 pb-3 text-[10px] font-bold uppercase tracking-widest text-[#879b8e]">Workspace</p>{links.map(({href,label,icon:Icon})=><Link key={href} href={href} onClick={()=>setOpen(false)} aria-current={current===href?"page":undefined} className={`mb-1 flex items-center gap-3 rounded-xl px-4 py-3 text-[13px] font-semibold transition-colors ${current===href?"bg-[#e7764c] text-white":"text-[#b9c7bb] hover:bg-white/10 hover:text-white"}`}><Icon size={18}/>{label}</Link>)}</nav>
  <div className="m-4 rounded-2xl bg-[#29392f] p-4"><div className="flex items-center gap-2 text-xs font-bold text-[#e4f0e6]"><Users size={15} className="text-[#efad7e]"/>Orvilo Staff</div><p className="mt-2 text-xs leading-5 text-[#b3c5b7]">Your daily operations, all in one place.</p></div>
  <Link href="/staff/password" onClick={()=>setOpen(false)} aria-current={pathname==="/staff/password"?"page":undefined} className="mx-4 flex items-center gap-3 rounded-xl px-4 py-3 text-sm text-[#d7dfd8] hover:bg-white/10"><KeyRound size={17}/>Change password</Link>
  <button onClick={logout} className="mx-4 mb-5 flex items-center gap-3 rounded-xl px-4 py-3 text-left text-sm text-[#d7dfd8] hover:bg-white/10"><LogOut size={17}/>Sign out</button>
 </aside>
 <div className="min-w-0 flex-1"><header className="sticky top-0 z-20 flex min-h-[76px] items-center justify-between gap-3 border-b border-[#e9ebe5] bg-white/95 px-4 backdrop-blur sm:px-8"><div className="flex items-center gap-3"><button aria-label="Open navigation" className="rounded-xl border p-2.5 lg:hidden" onClick={()=>setOpen(true)}><Menu size={19}/></button><div><p className="text-[11px] text-[#899087]">Staff / {role}</p><p className="text-sm font-bold">{title}</p></div></div><span className="hidden truncate text-xs font-semibold text-[#788078] sm:block">{restaurant}</span></header><div className="min-w-0"><StaffBootstrapContext.Provider value={bootstrap}>{children}</StaffBootstrapContext.Provider></div></div>
 </div>;
}
