"use client";
import OrviloSelect from "@/components/ui/orvilo-select";
import {useEffect,useState} from "react";
import {pickupApi, pickupRequest} from "@/lib/pickup";
import {readRestaurantServiceType, restaurantServiceTypes, type RestaurantServiceType} from "@/lib/restaurant-service-type";
import Link from "next/link";
import {useRouter} from "next/navigation";
const API=pickupApi;
type Branch={branchId:string;branchName:string;mode:string};
export default function RestaurantServiceSettings(){
 const router=useRouter();const [token,setToken]=useState(""),[tenant,setTenant]=useState("");
 const [restaurants,setRestaurants]=useState<{id:string;name:string;slug:string}[]>([]);
 const [serviceType,setServiceType]=useState<RestaurantServiceType|null>(null);
 const [branches,setBranches]=useState<Branch[]>([]),[error,setError]=useState(""),[notice,setNotice]=useState(""),[loading,setLoading]=useState(false),[busy,setBusy]=useState("");
 useEffect(()=>{const t=localStorage.getItem("restaurantos_access_token"),raw=localStorage.getItem("restaurantos_user");try{if(!t||!raw||!JSON.parse(raw).authorities?.includes("PLATFORM_ADMIN")){router.replace("/login");return;}setToken(t);setTenant(new URLSearchParams(window.location.search).get("tenantId")||"");fetch(API+"/api/v1/platform/restaurants",{headers:{Authorization:"Bearer "+t}}).then(r=>r.json()).then(p=>{if(p.success&&Array.isArray(p.data))setRestaurants(p.data);}).catch(()=>{});}catch{router.replace("/login");}},[router]);
 async function parse(r:Response){const p=await r.json();if(!r.ok||!p.success)throw Error(p.message||"Request failed ("+r.status+")");return p.data;}
 const selectionPath="/platform/restaurants/"+encodeURIComponent(tenant)+"/service-type";
 async function load(){
  if(!token||!tenant) return;
  setLoading(true);setError("");setNotice("");setServiceType(null);setBranches([]);
  try {
   const headers={Authorization:"Bearer "+token};
   const [type, currentBranches]=await Promise.all([
    readRestaurantServiceType(selectionPath,{headers}),
    pickupRequest<Branch[]>("/platform/restaurant-service/"+encodeURIComponent(tenant),{headers})
   ]);
   setServiceType(type);setBranches(currentBranches);
  } catch(e) {setError(e instanceof Error?e.message:"Could not load restaurant.");}
  finally {setLoading(false);}
 }
 async function switchType(type:RestaurantServiceType){
  if(!serviceType||type===serviceType||busy) return;
  setBusy("restaurant");setError("");setNotice("");
  try {
   setServiceType(await readRestaurantServiceType(selectionPath,{
    method:"PUT",headers:{Authorization:"Bearer "+token,"Content-Type":"application/json"},
    body:JSON.stringify({serviceType:type}),
   }));
   setNotice("Restaurant service type saved.");
  } catch(e) {setError(e instanceof Error?e.message:"Unable to save service type.");}
  finally {setBusy("");}
 }
 async function update(branchId:string,mode:string){setBusy(branchId);setError("");setNotice("");try{await parse(await fetch(API+"/api/v1/platform/restaurant-service/"+encodeURIComponent(tenant.trim()),{method:"PUT",headers:{Authorization:"Bearer "+token,"Content-Type":"application/json"},body:JSON.stringify({branchId,mode})}));setBranches(prev=>prev.map(b=>b.branchId===branchId?{...b,mode}:b));setNotice("Service workflow saved.");}catch(e){setError(e instanceof Error?e.message:"Unable to save");}finally{setBusy("");}}
 return <main className="min-h-screen bg-[#f7f4ec] px-4 py-5 sm:px-8 sm:py-9 text-[#20241f]"><div className="mx-auto max-w-3xl"><h1 className="mt-6 text-3xl font-extrabold">Restaurant service workflow</h1><p className="mt-2 text-sm text-[#788078]">Choose one service type for the entire restaurant. Table Service can still have different handoff settings at each branch.</p><div className="mt-7 rounded-2xl border bg-white p-5"><label htmlFor="workflow-restaurant" className="block text-sm font-bold">Choose a restaurant</label><div className="mt-2 flex flex-wrap gap-2"><OrviloSelect id="workflow-restaurant" value={tenant} disabled={loading||!!busy} onChange={e=>{setTenant(e.target.value);setServiceType(null);setBranches([]);setError("");setNotice("");}} className="min-w-0 flex-1 rounded-xl border bg-white px-3 py-2 text-sm"><option value="">Select restaurant</option>{tenant&&!restaurants.some(r=>r.id===tenant)&&<option value={tenant}>Selected restaurant</option>}{restaurants.map(r=><option key={r.id} value={r.id}>{r.name} ({r.slug})</option>)}</OrviloSelect><button disabled={!token||loading||!!busy||!tenant.trim()} onClick={()=>void load()} className="rounded-xl bg-[#1b241f] px-5 py-2 text-sm font-semibold text-white disabled:opacity-50">{loading?"Loading…":"Load restaurant"}</button></div></div>{error&&<p role="alert" className="mt-4 rounded-xl bg-red-50 p-4 text-sm text-red-700">{error}</p>}{notice&&<p role="status" className="mt-4 rounded-xl bg-emerald-50 p-4 text-sm text-emerald-800">{notice}</p>}{serviceType&&<section className="mt-5 rounded-2xl border bg-white p-5">
   <h2 className="font-bold">Restaurant service type</h2>
   <div className="mt-3 grid gap-2 sm:grid-cols-2">
    {restaurantServiceTypes.map(option=><button type="button" key={option.value} aria-pressed={serviceType===option.value} disabled={!!busy} onClick={()=>void switchType(option.value)} className={`rounded-xl border p-4 text-left text-sm ${serviceType===option.value?"border-emerald-700 bg-emerald-50":"bg-white"}`}>
     <strong>{option.label}</strong><span className="mt-1 block text-xs">{option.description}</span>
    </button>)}
   </div>
  </section>}<div className="mt-5 space-y-3">{serviceType==="TABLE_SERVICE"&&branches.map(b=><section key={b.branchId} className="rounded-2xl border bg-white p-5"><h2 className="font-bold">{b.branchName}</h2><p className="mt-1 text-xs text-[#788078]">Choose who confirms that food has been served.</p><div className="mt-4 grid gap-2 sm:grid-cols-2"><button disabled={!!busy} onClick={()=>void update(b.branchId,"KITCHEN_MANAGED")} className={`rounded-xl border p-4 text-left text-sm disabled:opacity-50 ${b.mode==="KITCHEN_MANAGED"?"border-emerald-700 bg-emerald-50":"bg-white"}`}><strong>Kitchen-managed</strong><span className="mt-1 block text-xs">Kitchen marks served when waiter collects food. No waiter phone needed.</span>{b.mode==="KITCHEN_MANAGED"&&<span className="mt-2 block font-bold text-emerald-700">Selected</span>}</button><button disabled={!!busy} onClick={()=>void update(b.branchId,"WAITER_CONFIRMED")} className={`rounded-xl border p-4 text-left text-sm disabled:opacity-50 ${b.mode==="WAITER_CONFIRMED"?"border-emerald-700 bg-emerald-50":"bg-white"}`}><strong>Waiter-confirmed</strong><span className="mt-1 block text-xs">Waiter confirms delivery from the web app.</span>{b.mode==="WAITER_CONFIRMED"&&<span className="mt-2 block font-bold text-emerald-700">Selected</span>}</button></div></section>)}</div></div></main>;
}
