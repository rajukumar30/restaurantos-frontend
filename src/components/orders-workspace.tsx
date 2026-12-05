"use client";
import {initialWorkspaceBranch} from "@/lib/workspace-branch";
import OrviloSelect from "@/components/ui/orvilo-select";
import {workspaceFetch} from "@/lib/workspace-fetch";
import {pickupStatus, type PickupItem, type PickupOrder} from "@/lib/pickup";
import {pickupSnapshot} from "@/lib/pickup-order-workspace";

import {useCallback,useEffect,useMemo,useRef,useState} from "react";
import {ArrowLeft,CalendarDays,ChefHat,ChevronLeft,ChevronRight,Clock3,RefreshCw,Search,Store,X} from "lucide-react";
import Link from "next/link";
import {usePathname,useRouter} from "next/navigation";
import {useOrderEvents} from "@/lib/realtime/use-order-events";
import {useOptimisticStatus} from "@/lib/use-optimistic-status";
import {offsetDay,prettyDay,localDay,orderTime} from "@/lib/order-dates";
const API=process.env.NEXT_PUBLIC_API_BASE_URL??"https://krlio-g5egfgctbteadvc4.westus3-01.azurewebsites.net";
type Membership={tenantId:string;tenantName:string;roles:string};
type Branch={id:string;name:string;branchCode:string};
type Order={id:string;orderNumber:string;tableName:string;status:string;totalAmount:number;lineCount:number;itemCount:number;itemsSummary:string;createdAt:string;pickupItems?:PickupItem[];contact?:PickupOrder["contact"];notes?:PickupOrder["notes"]};
type Snapshot={date:string|null;today:string;timezone:string;mode:string;counts:Record<string,number>;activeQueue:number;olderActive:number;items:Order[];total:number;page:number;size:number};
const states=["ALL","NEW","ACCEPTED","PREPARING","READY","SERVED","CANCELLED"];
const nextStatus:Record<string,string>={NEW:"ACCEPTED",ACCEPTED:"PREPARING",PREPARING:"READY",READY:"SERVED"};
const label:Record<string,string>={ALL:"All",NEW:"New",ACCEPTED:"Accepted",PREPARING:"Preparing",READY:"Ready",SERVED:"Served",COLLECTED:"Collected",CANCELLED:"Cancelled"};
const action:Record<string,string>={NEW:"Accept",ACCEPTED:"Start preparing",PREPARING:"Mark ready",READY:"Mark served"};
const tone:Record<string,string>={NEW:"bg-[#fbede7] text-[#a34c2e]",ACCEPTED:"bg-[#eaf0f6] text-[#456a8b]",PREPARING:"bg-[#f8f0dc] text-[#84641f]",READY:"bg-[#eaf2e9] text-[#426a4b]",SERVED:"bg-[#efeee9] text-[#62675d]",COLLECTED:"bg-[#efeee9] text-[#62675d]",CANCELLED:"bg-[#f2e8e8] text-[#a34e4e]"};
const button="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-[#dfe3d9] bg-white px-3 py-2 text-xs font-semibold disabled:opacity-50";
const primary="inline-flex min-h-10 items-center justify-center rounded-xl bg-[#dc6944] px-3 py-2 text-xs font-bold text-white disabled:opacity-50";
const money=(n:number)=>new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR",maximumFractionDigits:2}).format(n);
export default function OrdersWorkspace({selfService=false}:{selfService?:boolean}){
 const pathname=usePathname(),router=useRouter(),embedded=pathname.startsWith("/owner")||pathname.startsWith("/staff");
 const [token,setToken]=useState(""),[memberships,setMemberships]=useState<Membership[]>([]),[tenant,setTenant]=useState(""),[branches,setBranches]=useState<Branch[]>([]),[branch,setBranch]=useState("");
 const [mode,setMode]=useState<"history"|"live">("live"),[date,setDate]=useState(""),[status,setStatus]=useState("ALL"),[search,setSearch]=useState(""),[query,setQuery]=useState(""),[page,setPage]=useState(1);
 const [data,setData]=useState<Snapshot|null>(null),[loading,setLoading]=useState(true),[error,setError]=useState(""),[updated,setUpdated]=useState<Date|null>(null),[details,setDetails]=useState<string|null>(null),[retryBranches,setRetryBranches]=useState(0);
 const [pickupBusy,setPickupBusy]=useState("");
 const pickupStates=["ALL","PREPARING","READY",...(mode==="history"?["COLLECTED"]:[])];
 const sequence=useRef(0),controller=useRef<AbortController|null>(null),queued=useRef(false),running=useRef(false);
 const scope=tenant+":"+branch+":"+mode+":"+date+":"+status+":"+query+":"+page;
 const scopeRef=useRef(scope);scopeRef.current=scope;
 const snapScope=useRef("");
 useEffect(()=>{const access=localStorage.getItem("restaurantos_access_token"),raw=localStorage.getItem("restaurantos_user");if(!access||!raw){router.replace("/login");return;}try{const list:Membership[]=JSON.parse(raw).memberships??[];if(!list.length){router.replace("/login");return;}setToken(access);setMemberships(list);setTenant(list[0].tenantId);}catch{router.replace("/login");}},[router]);
 const request=useCallback(async(path:string,options:RequestInit={})=>{const r=await workspaceFetch(API+"/api/v1/tenants/"+encodeURIComponent(tenant)+path,{...options,cache:"no-store",headers:{Authorization:"Bearer "+token,...options.headers}});if(r.status===401){router.replace("/login");throw Error("Session expired. Sign in again.");}if(r.status===204)return null;const p=await r.json();if(!r.ok||!p.success)throw Error(p.detail||p.message||"Unable to load orders.");return p.data;},[tenant,token,router]);
 useEffect(()=>{if(!tenant||!token)return;const abort=new AbortController();setLoading(true);setBranches([]);setBranch("");setData(null);setError("");request(embedded&&pathname.startsWith("/staff")?"/staff-operations/branches":"/branches",{signal:abort.signal}).then((rows:Branch[])=>{if(!abort.signal.aborted){setBranches(rows);setBranch(initialWorkspaceBranch(rows));if(!rows.length)setLoading(false);}}).catch(e=>{if(!abort.signal.aborted){setError(e.message);setLoading(false);}});return()=>abort.abort();},[tenant,token,request,embedded,pathname,retryBranches]);
 useEffect(()=>{const timer=setTimeout(()=>{setQuery(search.trim());setPage(1);},250);return()=>clearTimeout(timer);},[search]);
 const load=useCallback(async(showLoader=false):Promise<void>=>{
  if(!token||!tenant||!branch)return;
  if(running.current){queued.current=true;return;}
  running.current=true;const id=++sequence.current;const expected=scope;const abort=new AbortController();controller.current=abort;
  if(showLoader)setLoading(true);
  const params=new URLSearchParams({branchId:branch,mode,status,search:query,page:String(page),size:"20"});if(date&&mode==="history")params.set("date",date);
  try{
   const options={signal:abort.signal};
   const pickupPath="/branches/"+encodeURIComponent(branch)+"/pickup/orders";
   const next:Snapshot=selfService
    ? await Promise.all([request(pickupPath,options) as Promise<PickupOrder[]>, mode==="history"?request(pickupPath+"?collected=true",options) as Promise<PickupOrder[]>:[]]).then(([active,collected])=>pickupSnapshot(active,collected,params))
    : await request("/orders/workspace?"+params,options);if(id!==sequence.current||scopeRef.current!==expected)return;snapScope.current=expected;setData(next);setError("");setUpdated(new Date());}
  catch(e){if(!abort.signal.aborted&&scopeRef.current===expected)setError(e instanceof Error?e.message:"Unable to load orders.");}
  finally{if(id===sequence.current){running.current=false;controller.current=null;if(scopeRef.current===expected){setLoading(false);if(queued.current){queued.current=false;void load(false);}}}}
 },[token,tenant,branch,mode,status,query,page,date,scope,request,selfService]);
 useEffect(()=>{sequence.current++;controller.current?.abort();running.current=false;queued.current=false;setDetails(null);if(branch)void load(true);return()=>{sequence.current++;controller.current?.abort();running.current=false;queued.current=false;};},[load,branch]);
 const live=useOrderEvents(token,tenant,selfService?"":branch,async()=>{await load(false);});
 const connection=selfService?(error?"offline":updated?"connected":"connecting"):live;
 useEffect(()=>{
  if(!selfService||!branch)return;
  let cancelled=false;
  let timer:number;
  const poll=async()=>{await load(false);if(!cancelled)timer=window.setTimeout(poll,document.hidden?15000:5000);};
  timer=window.setTimeout(poll,5000);
  return()=>{cancelled=true;window.clearTimeout(timer);};
 },[selfService,branch,load]);
 async function updatePickupItem(item:PickupItem){
  if(pickupBusy||item.status==="COLLECTED")return;
  const status=item.status==="READY"?"COLLECTED":"READY";
  setPickupBusy(item.id);
  try{
   await request("/branches/"+encodeURIComponent(branch)+"/pickup/items/"+encodeURIComponent(item.id)+"?status="+status,{method:"PATCH"});
   await load(false);
  }catch(e){setError(e instanceof Error?e.message:"Unable to update this item.");}
  finally{setPickupBusy("");}
 }
 const confirmed=useMemo(()=>snapScope.current===scope?data?.items??[]:[],[data,scope]);
 const optimistic=useOptimisticStatus(scope,confirmed);
 const activeRows=optimistic.rows.filter(o=>(mode!=="live"||!!nextStatus[o.status])&&(status==="ALL"||o.status===status));
 const currentDate=mode==="history"?date:"";
 const tz=data?.timezone||"Asia/Kolkata";
 const time=(value:string)=>orderTime(value,tz);
 const current=snapScope.current===scope?data:null;
 const counts=current?.counts??{};const branchName=branches.find(b=>b.id===branch)?.name||"Select branch";
 const countPages=Math.max(1,Math.ceil((data?.total??0)/20)),currentPage=data?.page??page;
 function changeMode(next:"history"|"live"){setMode(next);setStatus("ALL");setPage(1);setDetails(null);}
 function chooseDate(value:string){setDate(value);setMode("history");setPage(1);setStatus("ALL");}
 function chooseStatus(value:string){setStatus(value);setPage(1);}
 function resetScope(){setDate("");setMode("live");setStatus("ALL");setSearch("");setQuery("");setPage(1);setData(null);setDetails(null);setError("");setUpdated(null);}
 function mutate(order:Order){const target=nextStatus[order.status];if(!target||optimistic.pending.size>=4)return;setError("");void optimistic.run(order,target,async signal=>request("/orders/"+order.id+"/status",{method:"PATCH",signal,headers:{"Content-Type":"application/json"},body:JSON.stringify({branchId:branch,status:target})}),next=>setData(old=>old&&snapScope.current===scope?{...old,items:old.items.map(o=>o.id===order.id?{...o,status:next}:o)}:old),()=>{void load(false);},e=>setError(e instanceof Error?e.message:"Order update failed. Refresh before retrying."));}
 const available=!!branch&&!!current;
 const history=mode==="history";
 const detail=details?optimistic.rows.find(o=>o.id===details):null;
 return <main className="min-h-screen bg-[#f5f6f1] text-[#202920]">
 {!embedded&&<header className="flex items-center gap-3 border-b bg-white px-4 py-3"><Link href="/" className={button}><ArrowLeft size={16}/> Dashboard</Link><span className="text-sm font-bold">Krlio</span></header>}
 <div className="mx-auto max-w-[1500px] px-3 py-4 sm:px-6">
 <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-[10px] font-bold uppercase tracking-wider text-[#718073]">Operations</p><h1 className="text-2xl font-extrabold tracking-tight">Orders &amp; kitchen</h1></div><div className="flex items-center gap-2"><span className="flex items-center gap-1.5 text-xs font-semibold text-[#657168]"><span className={"h-2 w-2 rounded-full "+(connection==="connected"?"bg-green-600":"bg-amber-500")}/>{connection==="connected"?"Live":connection==="connecting"?"Connecting":"Offline"}</span><button aria-label="Refresh orders" className={button} disabled={loading||!branch} onClick={()=>void load(true)}><RefreshCw size={15}/><span className="hidden sm:inline">Refresh</span></button></div></div>
 <div className="mt-3 flex flex-wrap items-center gap-2">{memberships.length>1&&<OrviloSelect aria-label="Restaurant" value={tenant} disabled={optimistic.pending.size>0||!!pickupBusy} className={button+" max-w-full"} onChange={e=>{resetScope();setBranch("");setTenant(e.target.value);}}>{memberships.map(m=><option key={m.tenantId} value={m.tenantId}>{m.tenantName}</option>)}</OrviloSelect>}<label className="flex items-center gap-2 rounded-xl border bg-white px-3 py-2 text-xs font-semibold"><Store size={15}/><OrviloSelect aria-label="Branch" value={branch} disabled={optimistic.pending.size>0||!!pickupBusy} onChange={e=>{resetScope();setBranch(e.target.value);}} className="max-w-[220px] bg-transparent outline-none">{!branches.length&&<option value="">Select branch</option>}{branches.map(b=><option key={b.id} value={b.id}>{b.name}</option>)}</OrviloSelect></label>{updated&&<span className="text-[10px] text-[#657168]">Updated {time(updated.toISOString())}</span>}</div>
 {pathname.startsWith("/owner") && tenant === memberships[0]?.tenantId && branch && <div className="mt-3 flex flex-wrap gap-2">
  {!selfService && <Link href={"/owner/floor?branch="+encodeURIComponent(branch)} className={button}>Live floor</Link>}
  <Link href={"/owner/checkout?branch="+encodeURIComponent(branch)} className={button}>{selfService?"Self-service payments":"Guest bills & payments"}</Link>
 </div>}
 <div className="mt-3 grid grid-cols-2 gap-2 rounded-xl border border-[#e1e5da] bg-white p-1.5"><button aria-pressed={mode==="live"} onClick={()=>changeMode("live")} className={"rounded-lg px-3 py-2.5 text-sm font-bold "+(mode==="live"?"bg-[#213d32] text-white":"text-[#455348]")}><ChefHat size={15} className="mr-1.5 inline"/> Live queue {data?data.activeQueue:""}</button><button aria-pressed={mode==="history"} onClick={()=>changeMode("history")} className={"rounded-lg px-3 py-2.5 text-sm font-bold "+(mode==="history"?"bg-[#213d32] text-white":"text-[#455348]")}><CalendarDays size={15} className="mr-1.5 inline"/> Order history</button></div>
 {mode==="history"?<div className="mt-3 rounded-xl border border-[#e1e5da] bg-white p-3"><div className="mb-2 flex items-center justify-between gap-2"><span className="text-xs font-semibold text-[#657168]">Filter by date (optional)</span>{date&&<button className="text-xs font-semibold text-[#a34c2e]" onClick={()=>chooseDate("")}>Clear date</button>}</div><div className="flex flex-wrap items-center justify-between gap-2"><div className="flex items-center gap-1.5"><button aria-label="Previous day" disabled={!currentDate||currentDate<="2000-01-01"} className={button} onClick={()=>chooseDate(offsetDay(currentDate,-1))}><ChevronLeft size={17}/></button><input type="date" aria-label="Order date" value={currentDate} min="2000-01-01" max={data?.today} onChange={e=>chooseDate(e.target.value)} className="min-h-10 min-w-0 rounded-xl border bg-white px-2 py-2 text-sm font-semibold"/><button aria-label="Next day" disabled={!currentDate||!data||currentDate>=data.today} className={button} onClick={()=>chooseDate(offsetDay(currentDate,1))}><ChevronRight size={17}/></button></div><div className="flex flex-wrap gap-1.5">{[{name:"All time",value:""},{name:"Today",value:data?.today??""},{name:"Yesterday",value:data?.today?offsetDay(data.today,-1):""}].map(opt=><button key={opt.name} disabled={opt.name!=="All time"&&!data} aria-pressed={date===opt.value} className={button+(date===opt.value?" !border-[#213d32] !bg-[#213d32] !text-white":"")} onClick={()=>chooseDate(opt.value)}>{opt.name}</button>)}</div></div></div>:<p className="mt-3 rounded-xl bg-[#e7eee4] px-3 py-2 text-xs text-[#455348]">Unfinished orders from every date, including previous days. Completed orders stay in order history.</p>}
 <div className="mt-3 grid grid-cols-4 gap-1.5 sm:gap-3">{[{name:mode==="live"?"In queue":"Orders",count:current?counts.ALL??0:"—",filter:"ALL"},...(selfService?(history?[{name:"Collected",count:current?counts.COLLECTED??0:"—",filter:"COLLECTED"}]:[]):[{name:"New",count:current?counts.NEW??0:"—",filter:"NEW"}]),{name:"Preparing",count:current?counts.PREPARING??0:"—",filter:"PREPARING"},{name:"Ready",count:current?counts.READY??0:"—",filter:"READY"}].map(m=><button key={m.name} onClick={()=>chooseStatus(m.filter)} className={"rounded-xl border bg-white px-2 py-2.5 text-left sm:p-3 "+(status===m.filter?"border-[#a2b4a0]":"border-[#e1e5da]")}><p className="text-[10px] font-medium text-[#657168] sm:text-xs">{m.name}</p><p className="mt-1 text-xl font-extrabold tabular-nums">{m.count}</p></button>)}</div>
 {mode==="history"&&!!data?.olderActive&&<button className="mt-3 flex w-full items-center justify-between gap-2 rounded-xl border border-[#e3c99b] bg-[#fff6df] px-3 py-2.5 text-left text-xs font-semibold text-[#805c23]" onClick={()=>changeMode("live")}><span>{data.olderActive} unfinished {data.olderActive===1?"order":"orders"} from previous days. View live queue.</span><ChevronRight size={16}/></button>}
 <section className="mt-4 min-w-0">
 <div className="sticky top-0 z-20 rounded-xl border border-[#e1e5da] bg-[#fffefa] p-2.5 shadow-sm"><div className="flex min-w-0 items-center gap-2 rounded-xl border bg-white px-3"><Search size={17} className="shrink-0 text-[#718073]"/><input value={search} maxLength={120} onChange={e=>setSearch(e.target.value)} placeholder={selfService?"Search pickup number or dish":"Search order, table or dish"} aria-label={selfService?"Search pickup number or dish":"Search order, table or dish"} className="min-w-0 flex-1 bg-transparent py-2.5 text-sm outline-none"/>{search&&<button aria-label="Clear search" onClick={()=>setSearch("")}><X size={16}/></button>}</div><div className="mt-2 flex gap-1.5 overflow-x-auto pb-1">{(selfService?pickupStates:states.filter(s=>mode!=="live"||s==="ALL"||!!nextStatus[s])).map(s=><button key={s} aria-pressed={status===s} onClick={()=>chooseStatus(s)} className={"shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold "+(status===s?"bg-[#213d32] text-white":"bg-[#edf0e9] text-[#455348]")}>{label[s]} <span className="opacity-75">{current?counts[s]??0:"—"}</span></button>)}</div></div>
 <div className="my-3 flex flex-wrap items-center justify-between gap-2"><p className="text-xs font-semibold text-[#657168]">{mode==="live"?"Live kitchen queue":currentDate?prettyDay(currentDate):"All orders · All time"} · {loading?"Loading…":(current?.total??0)+" results"}</p><span className="text-[10px] text-[#657168]">{branchName} · {mode==="live"?"Open orders":"Newest first"}</span></div>
 {error&&<div role="alert" className="mb-3 flex items-center justify-between gap-2 rounded-xl bg-red-50 p-3 text-xs text-red-800"><span>{error}</span><button className={button} onClick={()=>branch?void load(true):setRetryBranches(n=>n+1)}>Retry</button></div>}
 {loading&&snapScope.current!==scope?<div role="status" className="rounded-xl border bg-white p-8 text-center text-sm text-[#657168]">Loading selected orders…</div>:!available?<div className="rounded-xl border bg-white p-8 text-center text-sm text-[#657168]">Select a branch to view orders.</div>:!activeRows.length?<div className="rounded-xl border bg-white p-8 text-center"><ChefHat size={27} className="mx-auto text-[#718073]"/><h2 className="mt-3 text-sm font-bold">No orders in this view</h2><p className="mt-1 text-xs text-[#657168]">{search||status!=="ALL"?"Try clearing the search or status filter.":mode==="live"?"No unfinished orders.":history?(date?"No orders for this date.":"No orders have been placed yet."):"New orders appear here automatically."}</p></div>:<div className="overflow-hidden rounded-xl border border-[#e1e5da] bg-white">
 <div className="hidden grid-cols-[minmax(140px,1.1fr)_minmax(150px,1.5fr)_92px_90px_136px] gap-3 bg-[#edf0e9] px-4 py-3 text-[11px] font-semibold text-[#657168] lg:grid"><span>{selfService?"Pickup order":"Order / table"}</span><span>Items</span><span>Total</span><span>Status</span><span>Action</span></div>
 {activeRows.map(order=><article key={order.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-3 gap-y-1 border-b border-[#e9ece5] px-3 py-3 last:border-0 lg:grid-cols-[minmax(140px,1.1fr)_minmax(150px,1.5fr)_92px_90px_136px] lg:items-center lg:gap-3 lg:px-4">
 <button className="col-start-1 row-start-1 min-w-0 text-left" onClick={()=>setDetails(order.id)}><p className="truncate text-sm font-bold">{order.tableName}</p><p className="mt-0.5 truncate text-[10px] text-[#657168]">{!selfService&&order.orderNumber}</p><p className="mt-0.5 flex flex-wrap items-center gap-1 text-[10px] text-[#657168]"><Clock3 size={11}/>{time(order.createdAt)}{(history||localDay(order.createdAt,tz)!==data?.today)?" · "+prettyDay(localDay(order.createdAt,tz)):""}</p></button>
 <button onClick={()=>setDetails(order.id)} className="col-start-1 row-start-2 min-w-0 text-left lg:col-start-2 lg:row-start-1"><p className="line-clamp-2 text-xs font-medium text-[#455348]">{order.itemsSummary||"Order items"}</p><p className="mt-1 text-[10px] text-[#657168]">{order.itemCount} units · View details</p></button>
 <div className="col-start-2 row-span-2 row-start-1 flex flex-col items-end gap-2 lg:contents">
 <div className="lg:col-start-4 lg:row-start-1"><span className={"whitespace-nowrap rounded-lg px-2 py-1 text-[10px] font-bold "+(tone[order.status]??tone.NEW)}>{label[order.status]??order.status}</span></div>
 <div className="text-right lg:col-start-3 lg:row-start-1 lg:text-left"><p className="text-sm font-bold tabular-nums">{money(Number(order.totalAmount))}</p></div>
 <div className="flex items-center justify-end lg:col-start-5 lg:row-start-1">{selfService?<button className={button} onClick={()=>setDetails(order.id)}>View details</button>:optimistic.pending.has(order.id)?<span className="text-xs text-[#657168]">Updating…</span>:nextStatus[order.status]?<button className={primary} disabled={optimistic.pending.size>=4} onClick={()=>mutate(order)}>{action[order.status]}</button>:<span className="text-xs text-[#657168]">{order.status==="SERVED"?"Completed":"Closed"}</span>}</div>
 </div>
 </article>)}</div>}
 {available&&!!data?.total&&<div className="mt-3 flex items-center justify-between rounded-xl border bg-white p-3 text-xs"><span>{(currentPage-1)*20+1}–{Math.min(currentPage*20,data.total)} of {data.total}</span><div className="flex items-center gap-2"><button aria-label="Previous page" className={button} disabled={loading||currentPage<=1} onClick={()=>setPage(currentPage-1)}><ChevronLeft size={16}/></button><span>{currentPage} / {countPages}</span><button aria-label="Next page" className={button} disabled={loading||currentPage>=countPages} onClick={()=>setPage(currentPage+1)}><ChevronRight size={16}/></button></div></div>}
 </section></div>
 {detail&&<div className="fixed inset-0 z-[70] flex items-end justify-end bg-black/40 sm:items-stretch" onClick={()=>setDetails(null)}><section role="dialog" aria-modal="true" aria-label="Order details" className="flex max-h-[92dvh] w-full flex-col rounded-t-2xl bg-white shadow-xl sm:h-full sm:max-h-none sm:max-w-md sm:rounded-none" onClick={e=>e.stopPropagation()}><header className="flex items-start justify-between border-b p-4"><div><p className="text-xs text-[#657168]">{detail.orderNumber}</p><h2 className="text-xl font-bold">{detail.tableName}</h2><p className="text-xs text-[#657168]">{prettyDay(localDay(detail.createdAt,tz))} · {time(detail.createdAt)}</p></div><button className={button} aria-label="Close order details" onClick={()=>setDetails(null)}><X size={18}/></button></header><div className="min-h-0 flex-1 overflow-y-auto p-4"><span className={"rounded-lg px-2 py-1 text-xs font-bold "+(tone[detail.status]??tone.NEW)}>{label[detail.status]}</span>{detail.contact&&<section className="mt-4 rounded-xl border p-3">
  <h3 className="text-sm font-bold">Guest contact</h3>
  <p className="mt-1 text-sm">{detail.contact.name}</p>
  <a className="mt-1 inline-block text-sm font-semibold underline" href={"tel:"+detail.contact.phone}>{detail.contact.phone}</a>
 </section>}{detail.notes&&<section className="mt-4 rounded-xl border p-3">
  <h3 className="text-sm font-bold">Special instructions</h3>
  <p className="mt-1 whitespace-pre-wrap break-words text-sm">{detail.notes}</p>
</section>}<h3 className="mt-5 text-sm font-bold">Order items · {detail.itemCount} units</h3>{detail.pickupItems?<ul className="mt-2 divide-y rounded-xl bg-[#f5f6f1] px-3">{detail.pickupItems.map(item=><li key={item.id} className="flex items-center justify-between gap-3 py-3 text-sm"><div><p>{item.quantity} × {item.name}</p><p className="text-xs text-[#657168]">{pickupStatus[item.status]}</p></div>{item.status!=="COLLECTED"&&<button className={primary} disabled={!!pickupBusy} onClick={()=>void updatePickupItem(item)}>{pickupBusy===item.id?"Updating…":item.status==="READY"?"Mark collected":"Mark ready"}</button>}</li>)}</ul>:<p className="mt-2 whitespace-pre-wrap rounded-xl bg-[#f5f6f1] p-3 text-sm leading-6">{detail.itemsSummary}</p>}<p className="mt-4 flex justify-between border-t pt-4 font-bold"><span>Total</span>{money(Number(detail.totalAmount))}</p></div><footer className="border-t p-4">{!selfService&&nextStatus[detail.status]&&<button disabled={optimistic.pending.has(detail.id)||optimistic.pending.size>=4} className={primary+" w-full"} onClick={()=>mutate(detail)}>{optimistic.pending.has(detail.id)?"Updating…":action[detail.status]}</button>}</footer></section></div>}
 </main>;
}
