"use client";
import OrviloSelect from "@/components/ui/orvilo-select";
import {workspaceFetch} from "@/lib/workspace-fetch";

import {useCallback,useEffect,useMemo,useRef,useState} from "react";
import Link from "next/link";
import {useStaffBootstrap} from "../bootstrap-context";
import {useOrderEvents} from "@/lib/realtime/use-order-events";
import {useOptimisticStatus} from "@/lib/use-optimistic-status";
import {useRouter} from "next/navigation";
import {ChefHat,RefreshCw,Clock3,History,UtensilsCrossed} from "lucide-react";
const API=process.env.NEXT_PUBLIC_API_BASE_URL??"https://krlio-g5egfgctbteadvc4.westus3-01.azurewebsites.net";
type Order={id:string;orderNumber:string;tableName:string;status:string;itemsSummary:string;itemCount:number;createdAt:string;notes?:string|null};
type Branch={id:string;name:string};
type Access={roles:string[];permissions:string[]};
const columns=[{key:"NEW",title:"New orders",subtitle:"Waiting to be accepted",accent:"#e7764c"},{key:"ACCEPTED",title:"Accepted",subtitle:"Waiting to start",accent:"#d79c40"},{key:"PREPARING",title:"Preparing",subtitle:"Currently being cooked",accent:"#3c82aa"},{key:"READY",title:"Ready",subtitle:"Waiting for pickup",accent:"#38866a"}] as const;
const next:Record<string,{status:string;label:string}>={NEW:{status:"ACCEPTED",label:"Accept order"},ACCEPTED:{status:"PREPARING",label:"Start preparing"},PREPARING:{status:"READY",label:"Mark ready"}};
async function parse(r:Response){const raw=await r.text();let p;try{p=JSON.parse(raw);}catch{throw Error("Unexpected server response ("+r.status+")");}if(!r.ok||!p?.success)throw Error(p?.message||"Request failed ("+r.status+")");return p.data;}
function elapsed(created:string,now:number){const time=new Date(created).getTime();if(!Number.isFinite(time))return "Time unavailable";const minutes=Math.max(0,Math.floor((now-time)/60000));return minutes<60?minutes+" min":Math.floor(minutes/60)+"h "+minutes%60+"m";}
export default function KitchenDisplay(){
 const router=useRouter();const bootstrap=useStaffBootstrap();const [token,setToken]=useState(""),[tenant,setTenant]=useState("");
 const [branches,setBranches]=useState<Branch[]>([]),[branch,setBranch]=useState(""),[access,setAccess]=useState<Access>({roles:[],permissions:[]});
 const [serviceMode,setServiceMode]=useState("WAITER_CONFIRMED");const [confirmedOrders,setOrders]=useState<Order[]>([]),[loading,setLoading]=useState(true),[error,setError]=useState(""),[now,setNow]=useState(Date.now()),[selectedId,setSelected]=useState<string|null>(null);
 useEffect(()=>{const interval=setInterval(()=>setNow(Date.now()),15000);return()=>clearInterval(interval);},[]);
 useEffect(()=>{const t=localStorage.getItem("restaurantos_access_token"),raw=localStorage.getItem("restaurantos_user");if(!t||!raw){router.replace("/login");return;}try{const membership=JSON.parse(raw).memberships?.[0];if(!membership?.tenantId)throw Error("No restaurant membership");setToken(t);setTenant(membership.tenantId);}catch{router.replace("/login");}},[router]);
 useEffect(()=>{if(!token||!tenant)return;if(bootstrap?.token===token&&bootstrap.tenantId===tenant){setBranches(bootstrap.branches);setBranch(current=>bootstrap.branches.some(b=>b.id===current)?current:bootstrap.branches[0]?.id||"");setAccess(bootstrap.access);return;}let live=true;(async()=>{try{const b=await parse(await workspaceFetch(API+"/api/v1/tenants/"+tenant+"/staff-operations/branches",{headers:{Authorization:"Bearer "+token}}));if(live){setBranches(b);setBranch(b[0]?.id||"");if(!b.length){setError("No active branch assigned.");setLoading(false);}}}catch(e){if(live){setError(e instanceof Error?e.message:"Unable to load branches");setLoading(false);}}})();return()=>{live=false;};},[token,tenant,bootstrap]);
 const scope=JSON.stringify([token,tenant,branch]);
 const scopeRef=useRef(scope),orderVersion=useRef(0),metadataVersion=useRef(0);
 const reusedAccess=useRef(false);
 const {rows:orders,pending:busy,run}=useOptimisticStatus(scope,confirmedOrders);
 const selected=orders.find(order=>order.id===selectedId);
 useEffect(()=>{scopeRef.current=scope;return()=>{scopeRef.current="";orderVersion.current++;metadataVersion.current++;};},[scope]);
 const load=useCallback(async(resourceId?:string)=>{
  if(!token||!tenant||!branch||scopeRef.current!==scope)return;
  const version=++orderVersion.current;
  const headers={Authorization:"Bearer "+token};
  const signal=AbortSignal.timeout(10000);
  const initialAccess=!reusedAccess.current&&bootstrap?.token===token&&bootstrap.tenantId===tenant&&bootstrap.branches[0]?.id===branch?bootstrap.access:null;
  if(!resourceId&&initialAccess)reusedAccess.current=true;
  const metaVersion=resourceId?metadataVersion.current:++metadataVersion.current;
  const ordersRequest=(async()=>{const tickets:Order[]=await parse(await workspaceFetch(API+"/api/v1/tenants/"+tenant+"/orders?branchId="+branch+"&live=true",{headers,cache:"no-store",signal}));if(scopeRef.current===scope&&orderVersion.current===version){setOrders(tickets);if(resourceId)setError("");}})();
  const metadataRequest=resourceId?Promise.resolve():(async()=>{const [a,m]=await Promise.all([initialAccess?Promise.resolve(null):workspaceFetch(API+"/api/v1/tenants/"+tenant+"/staff-operations/access?branchId="+branch,{headers,cache:"no-store"}),workspaceFetch(API+"/api/v1/tenants/"+tenant+"/staff-operations/service-mode?branchId="+branch,{headers,cache:"no-store"})]);const permission:Access=initialAccess??await parse(a!),mode=(await parse(m)).mode;if(scopeRef.current===scope&&metadataVersion.current===metaVersion){setAccess(permission);setServiceMode(mode);}})();
  try{await Promise.all([ordersRequest,metadataRequest]);if(!resourceId&&scopeRef.current===scope&&orderVersion.current===version)setError("");}
  catch(e){if(scopeRef.current===scope&&orderVersion.current===version)setError(e instanceof Error?e.message:"Unable to refresh kitchen orders");}
  finally{if(scopeRef.current===scope&&orderVersion.current===version)setLoading(false);}
 },[token,tenant,branch,scope,bootstrap]);
 useEffect(()=>{if(!branch)return;setLoading(true);setOrders([]);setSelected(null);void load();},[branch,load]);
 const realtimeStatus=useOrderEvents(token,tenant,branch,load);
 useEffect(()=>{
  if(!branch||realtimeStatus==="connected")return;
  let stopped=false,running=false;
  async function refreshQueue(){
   if(stopped||running||document.hidden||navigator.onLine===false)return;
   running=true;
   try{await load("connection-recovery");}finally{running=false;}
  }
  const timer=window.setInterval(()=>void refreshQueue(),15000);
  return()=>{stopped=true;window.clearInterval(timer);};
 },[branch,realtimeStatus,load]);
 const roles=access.roles.map(r=>r.toUpperCase()),canOperate=access.permissions.includes("kitchen:operate")&&(roles.includes("KITCHEN")||roles.includes("MANAGER")||roles.includes("OWNER"));
 const active=useMemo(()=>orders.filter(o=>columns.some(c=>c.key===o.status)).sort((a,b)=>new Date(a.createdAt).getTime()-new Date(b.createdAt).getTime()),[orders]);
 async function advance(o:Order){
  const action=next[o.status]||(o.status==="READY"&&serviceMode==="KITCHEN_MANAGED"?{status:"SERVED",label:"Mark served (handed to waiter)"}:undefined);
  if(!action||!canOperate||busy.has(o.id))return;
  const status=action.status;setSelected(null);
  await run(o,status,async signal=>parse(await workspaceFetch(API+"/api/v1/tenants/"+tenant+"/staff-operations/kitchen/orders/"+o.id+(status==="SERVED"?"/served":"/status"),{method:"PATCH",signal,headers:{Authorization:"Bearer "+token,"Content-Type":"application/json"},body:JSON.stringify({branchId:branch,status})})),
   confirmed=>{orderVersion.current++;setOrders(rows=>rows.map(row=>row.id===o.id&&row.status===o.status?{...row,status:confirmed}:row));},
   ()=>{void load("mutation");},
   e=>setError("Order #"+o.orderNumber+": "+(e instanceof Error?e.message:"Update not confirmed")+". Checking server status."));
 }
 return <main className="mx-auto max-w-[1700px] px-4 py-6 sm:px-7"><div className="mb-5 flex flex-wrap items-center justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-widest text-[#d36a45]">RestaurantOS / Kitchen</p><h1 className="mt-2 flex items-center gap-2 text-3xl font-extrabold"><ChefHat size={28}/>Kitchen display</h1><p className="mt-2 text-sm text-[#788078]">Every live ticket, organized by preparation status · Live updates when connected</p></div><div className="flex flex-wrap gap-2"><Link href="/staff/operations/kitchen-history" className="inline-flex items-center gap-2 rounded-xl border bg-white px-4 py-2.5 text-sm font-semibold"><History size={16}/>Order history</Link><button onClick={()=>void load()} className="inline-flex items-center gap-2 rounded-xl border bg-white px-4 py-2.5 text-sm font-semibold"><RefreshCw size={16}/>Refresh</button></div></div>
 <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border bg-white p-4"><label className="text-sm font-semibold">Branch <OrviloSelect className="ml-2 rounded-lg border px-3 py-2 font-normal" value={branch} onChange={e=>{setSelected(null);setOrders([]);setAccess({roles:[],permissions:[]});setLoading(true);setBranch(e.target.value);}}>{branches.map(b=><option key={b.id} value={b.id}>{b.name}</option>)}</OrviloSelect></label><div className="flex items-center gap-2 text-sm text-[#788078]"><span className="h-2 w-2 rounded-full bg-emerald-500"/>{active.length} active tickets · {realtimeStatus==="connected"?"Live":realtimeStatus==="connecting"?"Connecting":"Reconnecting · checking for updates"}</div></div>
 {busy.size>0&&<p role="status" className="mb-3 text-xs font-medium text-amber-700">{busy.size} update{busy.size===1?"":"s"} syncing · continue with other tickets</p>}{error&&<p role="alert" className="mb-4 rounded-xl bg-red-50 p-4 text-sm text-red-700">{error}</p>}
 {loading?<div className="rounded-2xl border bg-white p-10 text-center">Loading kitchen tickets…</div>:!canOperate?<div className="rounded-2xl border bg-white p-10 text-center">Your account does not have kitchen access for this branch.</div>:<div className="grid gap-4 lg:grid-cols-2 2xl:grid-cols-4">{columns.map(column=>{const tickets=active.filter(o=>o.status===column.key);return <section key={column.key} className="min-w-0 rounded-2xl border bg-[#f0f1ed] p-3"><div className="mb-3 rounded-xl bg-white p-3" style={{borderTop:"4px solid "+column.accent}}><div className="flex items-center justify-between"><h2 className="font-extrabold">{column.title}</h2><span className="rounded-full bg-[#edf0e9] px-3 py-1 text-xs font-bold">{tickets.length}</span></div><p className="mt-1 text-xs text-[#788078]">{column.subtitle}</p></div><div className="space-y-3">{tickets.length===0?<div className="rounded-xl border border-dashed bg-white/60 p-6 text-center text-sm text-[#788078]">No orders</div>:tickets.map(o=><article key={o.id} className="rounded-xl border bg-white p-4 shadow-sm"><button onClick={()=>setSelected(o.id)} className="w-full text-left" aria-label={"View order "+o.orderNumber}><div className="flex items-start justify-between gap-2"><div><p className="flex items-center gap-2 text-lg font-extrabold"><UtensilsCrossed size={18}/>{o.tableName||"Unassigned table"}</p><p className="mt-1 text-xs text-[#788078]">Order #{o.orderNumber}</p></div><span className={`rounded-lg px-2 py-1 text-xs font-bold ${now-new Date(o.createdAt).getTime()>20*60000?"bg-red-100 text-red-700":"bg-[#f4ede4] text-[#96623d]"}`}><Clock3 size={12} className="mr-1 inline"/>{elapsed(o.createdAt,now)}</span></div><p className="mt-4 whitespace-pre-line text-sm font-medium leading-6">{o.itemsSummary||o.itemCount+" items"}</p>{o.notes&&<p className="mt-2 whitespace-pre-wrap break-words rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-950"><strong>Notes</strong> {o.notes}</p>}<p className="mt-2 text-xs text-[#a06b4e]">View ticket details</p></button>{(next[o.status]||(o.status==="READY"&&serviceMode==="KITCHEN_MANAGED"))&&<button disabled={busy.has(o.id)} onClick={()=>void advance(o)} className="mt-4 w-full rounded-xl bg-[#e7764c] px-3 py-3 text-sm font-bold text-white disabled:opacity-50">{busy.has(o.id)?"Syncing…":(next[o.status]?.label||"Mark served · handed to waiter")}</button>}{o.status==="READY"&&<p className="mt-3 text-center text-xs font-semibold text-emerald-700">{serviceMode==="KITCHEN_MANAGED"?"Confirm handoff when food is collected":"Waiting for waiter confirmation"}</p>}</article>)}</div></section>;})}</div>}
 {selected&&<div className="fixed inset-0 z-50 grid place-items-center bg-black/50 p-4" onClick={()=>setSelected(null)}><div role="dialog" aria-modal="true" aria-label="Kitchen order details" onClick={e=>e.stopPropagation()} className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl"><div className="flex items-start justify-between gap-3"><div><h2 className="text-2xl font-extrabold">{selected.tableName||"Unassigned table"}</h2><p className="mt-1 text-sm text-[#788078]">Order #{selected.orderNumber} · {selected.status}</p></div><button onClick={()=>setSelected(null)} className="rounded-lg border px-3 py-1 text-sm">Close</button></div><div className="mt-5 rounded-xl bg-[#f7f7f4] p-4"><p className="mb-2 text-xs font-bold uppercase tracking-wider text-[#788078]">Items to prepare</p><p className="whitespace-pre-line text-base leading-7">{selected.itemsSummary||selected.itemCount+" items"}</p></div>{selected.notes&&<div className="mt-3 rounded-xl bg-amber-50 p-3 text-sm text-amber-950"><p className="font-bold">Preparation notes</p><p className="mt-1 whitespace-pre-wrap break-words">{selected.notes}</p></div>}<p className="mt-4 text-sm text-[#788078]">Received {new Date(selected.createdAt).toLocaleString()} · {elapsed(selected.createdAt,now)} ago</p>{canOperate&&(next[selected.status]||(selected.status==="READY"&&serviceMode==="KITCHEN_MANAGED"))&&<button disabled={busy.has(selected.id)} onClick={()=>void advance(selected)} className="mt-5 w-full rounded-xl bg-[#e7764c] px-4 py-3 font-bold text-white disabled:opacity-50">{busy.has(selected.id)?"Syncing…":(next[selected.status]?.label||"Mark served · handed to waiter")}</button>}</div></div>}
 </main>;
}
