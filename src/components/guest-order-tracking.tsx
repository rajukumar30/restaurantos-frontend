"use client";
import {useCallback,useEffect,useRef,useState} from "react";
import {type GuestView} from "@/lib/guest-routes";
import {GuestOrderTrackingLayout, GuestOrderStatusCard, GuestOrderTimeline} from "@/components/guest-order-tracking-layout";
import {orderProgress} from "@/lib/guest-order-progress";
import {useGuestOrderEvents} from "@/lib/realtime/use-guest-order-events";
import {ArrowRight,RefreshCw,ShoppingBag,ChefHat,HandPlatter,CircleAlert} from "lucide-react";
const API=process.env.NEXT_PUBLIC_API_BASE_URL??"https://krlio-g5egfgctbteadvc4.westus3-01.azurewebsites.net";
export type OrderStatus={orderNumber:string;status:string;totalAmount:number;createdAt:string};
const headlines:Record<string,string>={AWAITING_PAYMENT:"Awaiting payment",AWAITING_REVIEW:"Awaiting staff review",NEW:"We've received your order",ACCEPTED:"Your order is confirmed",PREPARING:"Your food is being prepared",READY:"Your food is ready",SERVED:"Enjoy your meal!",CANCELLED:"Order cancelled"};
const summaries:Record<string,string>={AWAITING_PAYMENT:"The kitchen will receive this order after your payment is confirmed.",AWAITING_REVIEW:"This order is not in the kitchen or bill yet. Staff will confirm the order with your table.",NEW:"The restaurant will confirm your order shortly.",ACCEPTED:"The kitchen will start preparing your food.",PREPARING:"Our kitchen is working on your order.",READY:"The restaurant team will serve your food.",SERVED:"Your food has been served. Thank you for dining with us.",CANCELLED:"Please speak to the restaurant team if you need assistance."};
export default function GuestOrderTracking({qrToken,orderId,onNavigate,onStatus}:{qrToken:string;orderId:string;onNavigate:(view:GuestView)=>void;onStatus?:(order:OrderStatus)=>void}){
 const [order,setOrder]=useState<OrderStatus|null>(null);
 const [loading,setLoading]=useState(true),[refreshing,setRefreshing]=useState(false),[error,setError]=useState(""),[lastChecked,setLastChecked]=useState<Date|null>(null);
 const refreshRef=useRef<()=>void>(()=>{});
 const refresh=useCallback(()=>refreshRef.current(),[]);
 const statusRef=useRef(onStatus);
 useEffect(()=>{statusRef.current=onStatus;},[onStatus]);
 useEffect(()=>{
  let active=true,inFlight=false,queued=false;const controller=new AbortController();
  setOrder(null);setError("");setLoading(true);setLastChecked(null);setRefreshing(false);
  async function load(){
   if(!active)return;if(inFlight){queued=true;return;}inFlight=true;setRefreshing(true);
   try{
    const r=await fetch(API+"/api/v1/public/qr/"+encodeURIComponent(qrToken)+"/orders/"+encodeURIComponent(orderId),{cache:"no-store",signal:controller.signal});
    const p=await r.json();if(!r.ok||!p.success)throw Error(p.message||"Unable to load this order.");
    if(active){setOrder(p.data);setError("");setLastChecked(new Date());statusRef.current?.(p.data);}
   }catch(e){if(active)setError(e instanceof Error?e.message:"Unable to check your order.");}
   finally{inFlight=false;if(active){setLoading(false);setRefreshing(false);if(queued){queued=false;void load();}}}
  }
  refreshRef.current=()=>void load();void load();
  return()=>{active=false;controller.abort();refreshRef.current=()=>{};};
 },[qrToken,orderId]);
 const live=useGuestOrderEvents(qrToken,orderId,refresh);
 const progress=orderProgress(order?.status||"");
 const Icon=progress.cancelled?CircleAlert:order?.status==="SERVED"||order?.status==="READY"?HandPlatter:order?.status==="PREPARING"?ChefHat:ShoppingBag;
 const connected=live==="connected"&&!error&&lastChecked!==null;
 return <GuestOrderTrackingLayout onBack={()=>onNavigate("orders")} status={<span className="inline-flex items-center gap-1.5 rounded-full border bg-[var(--guest-surface)] px-2.5 py-1.5 text-[10px] font-semibold text-[var(--guest-muted)]"><span className={"h-2 w-2 rounded-full "+(connected?"bg-[var(--guest-success)]":"bg-[var(--guest-muted)]")}/>{connected?"Live":!error&&(loading||live==="connecting")?"Connecting":"Offline"}</span>}>
   {loading&&!order?<section className="panel p-6 text-sm text-[var(--guest-muted)]">Loading your order…</section>:!order?<section className="panel p-6"><p role="alert" className="text-sm text-[var(--guest-danger)]">{error||"Order not found."}</p><button onClick={refresh} disabled={refreshing} className="ghost-button mt-4 inline-flex items-center gap-2"><RefreshCw size={15}/>{refreshing?"Checking…":"Try again"}</button></section>:<>
    <GuestOrderStatusCard icon={<Icon size={22} aria-hidden/>} headline={headlines[order.status]||"Order status: "+order.status}
      summary={summaries[order.status]||"Check with the restaurant team for more information."}
      number={order.orderNumber} total={"₹"+Number(order.totalAmount).toFixed(2)}/>
    {progress.known&&!progress.cancelled&&<GuestOrderTimeline stages={progress.stages} finalStage="SERVED"/>}
    {order.status==="AWAITING_PAYMENT"&&<button type="button" onClick={()=>onNavigate("orders")} className="ghost-button mt-4 w-full">View bill &amp; payment</button>}
    {progress.cancelled&&<p role="status" className="mt-4 rounded-xl bg-[var(--guest-error-surface)] p-4 text-sm font-semibold text-[var(--guest-danger)]">This order was cancelled. Please contact the restaurant team.</p>}
    {error&&<p role="alert" className="mt-4 rounded-xl bg-[var(--guest-error-surface)] p-3 text-xs text-[var(--guest-danger)]">{error} Showing the last known status.</p>}
    <div className="mt-4 flex flex-wrap items-center justify-between gap-3"><p className="text-xs text-[var(--guest-muted)]">{lastChecked?"Updated "+lastChecked.toLocaleTimeString("en-IN",{hour:"numeric",minute:"2-digit"}):"Waiting for update"}{!connected?" · Refresh for latest status":""}</p><button type="button" disabled={refreshing} onClick={refresh} className="ghost-button inline-flex items-center gap-2 disabled:opacity-60"><RefreshCw size={14} className={refreshing?"animate-spin":""}/>{refreshing?"Checking…":"Refresh"}</button></div>
    <button type="button" onClick={()=>onNavigate("menu")} className="guest-cta mt-5 flex w-full justify-center">Back to menu <ArrowRight size={16}/></button>
    <p className="mt-4 text-center text-[11px] leading-5 text-[var(--guest-muted)]">Keep your order link private.</p>
   </>}
  </GuestOrderTrackingLayout>;
}
