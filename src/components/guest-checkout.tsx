"use client";
import OrviloSelect from "@/components/ui/orvilo-select";
import {useCallback,useEffect,useRef,useState} from "react";
import {ReceiptText,RefreshCw} from "lucide-react";
import {GuestPaymentLayout,GuestPaymentMethods} from "@/components/guest-payment-layout";
import GuestReceiptActions from "@/components/guest-receipt-actions";
import BillGstLines from "@/components/bill-gst";
import {amountDue} from "@/lib/gst";
import GuestOffers from "@/components/guest-offers";
import {useGuestServiceEvents} from "@/lib/realtime/use-guest-service-events";
import {money,upiUri,readCheckout,type BillDetail} from "@/lib/checkout";
const API=process.env.NEXT_PUBLIC_API_BASE_URL??"https://krlio-g5egfgctbteadvc4.westus3-01.azurewebsites.net";
export default function GuestCheckout({qrToken,tableId,sessionToken,onSessionCheck}:{qrToken:string;tableId:string;sessionToken:string;onSessionCheck:()=>Promise<void>}){
 const [detail,setDetail]=useState<BillDetail|null>(null),[open,setOpen]=useState(false),[error,setError]=useState(""),[busy,setBusy]=useState(false);
 async function selectCoupon(code:string){
  if(!detail||lock.current)return;
  lock.current=true;setBusy(true);setError("");++seq.current;
  try{
   const response=await fetch(url+"/coupon-selection",{method:"PUT",cache:"no-store",headers:{"Content-Type":"application/json","X-Dining-Session":sessionToken},body:JSON.stringify({code:code||null,revision:detail.bill.couponRevision})});
   if(response.status===403)void onSessionCheck();
   const updated=await readCheckout(response);
   if(mounted.current){++seq.current;setDetail(updated);}
  }catch(e){if(mounted.current)setError(e instanceof Error?e.message:"Could not update the table coupon.");}
  finally{lock.current=false;if(mounted.current)setBusy(false);}
 }
 const [method,setMethod]=useState<"upi"|"staff"|null>(null);
 const [reportOpen,setReportOpen]=useState(false),[reportOrder,setReportOrder]=useState(""),[reportReason,setReportReason]=useState("");
 const seq=useRef(0),lock=useRef(false),mounted=useRef(false);
 const url=API+"/api/v1/public/qr/"+encodeURIComponent(qrToken)+"/visit/bill";
 const load=useCallback(async()=>{const id=++seq.current;try{const d=await readCheckout(await fetch(url,{cache:"no-store",headers:{"X-Dining-Session":sessionToken}}).then(r=>{if(r.status===403)void onSessionCheck();return r;}));if(mounted.current&&id===seq.current){setDetail(d);setError("");}}catch(e){if(mounted.current&&id===seq.current)setError(e instanceof Error?e.message:"Bill unavailable");}},[url,sessionToken,onSessionCheck]);
 useEffect(()=>{mounted.current=true;void load();return()=>{mounted.current=false;seq.current++;};},[load]);
 useGuestServiceEvents(qrToken,tableId,()=>{void load();},"bill",sessionToken);
 async function begin(){if(lock.current)return;lock.current=true;setBusy(true);setError("");seq.current++;try{const d=await readCheckout(await fetch(url+"/checkout"+(detail?.bill.couponRevision===undefined?"":"?couponRevision="+detail.bill.couponRevision),{method:"POST",cache:"no-store",headers:{"X-Dining-Session":sessionToken}}).then(r=>{if(r.status===403)void onSessionCheck();return r;}));if(mounted.current)setDetail(d);}catch(e){if(mounted.current)setError(e instanceof Error?e.message:"Checkout failed");}finally{lock.current=false;if(mounted.current)setBusy(false);}}
 async function report(){if(lock.current||!reportOrder||!reportReason.trim())return;lock.current=true;setBusy(true);setError("");seq.current++;try{const d=await readCheckout(await fetch(url+"/disputes",{method:"POST",cache:"no-store",headers:{"Content-Type":"application/json","X-Dining-Session":sessionToken},body:JSON.stringify({orderNumber:reportOrder,reason:reportReason.trim()})}).then(r=>{if(r.status===403)void onSessionCheck();return r;}));if(mounted.current){setDetail(d);setReportOpen(false);setReportReason("");setReportOrder("");}}catch(e){if(mounted.current)setError(e instanceof Error?e.message:"Unable to report order");}finally{lock.current=false;if(mounted.current)setBusy(false);}}
 const b=detail?.bill,paid=b&&(b.status==="PAID"||b.status==="CLOSED")&&Number(b.total)>0&&Number(b.paid)>=Number(b.total);
 const upi=b?upiUri(b):null;
 const pendingRounds=detail?.pendingRounds??[];
 const selected=upi?(method??"upi"):"staff";
 const disputed=(b?.disputes??0)>0,disputes=detail?.disputes??[];
 const reportable=Array.from(new Set(detail?.items.map(i=>i.orderNumber)??[])).filter(n=>!disputes.some(d=>d.orderNumber===n));
 const btn="w-full rounded-xl border p-3 text-sm font-bold";
 const primary=btn+" bg-[var(--guest-primary)] text-[var(--guest-primary-text)]";
 return <section className="mb-4 rounded-[var(--guest-radius)] border bg-[var(--guest-surface)] p-4"><div className="flex items-center justify-between gap-3"><div><h2 className="flex items-center gap-2 font-bold"><ReceiptText size={18}/> {paid?"Current visit receipt":"Your table bill"}</h2><p className="mt-1 text-xs text-[var(--guest-muted)]">{b?b.orderCount+" orders · "+b.tableName:"Consolidated visit"}</p></div>{b&&<strong className="text-lg">{money(paid?b.total:amountDue(b,detail.gst))}</strong>}</div>{error&&!open&&<p role="alert" className="mt-2 text-xs text-[var(--guest-danger)]">{error}</p>}<button className={primary+" mt-3"} onClick={()=>{setOpen(true);void load();}}>{paid?"View receipt":"View bill & payment"}</button>
 {open&&<div className="fixed inset-0 z-[65] flex items-end justify-center bg-[var(--guest-overlay)] sm:items-center sm:p-4" onClick={()=>{if(!busy)setOpen(false);}}><section role="dialog" aria-modal="true" aria-label="Table bill payment" className="max-h-[90dvh] w-full max-w-3xl overflow-y-auto rounded-t-2xl bg-[var(--guest-surface)] p-4 sm:rounded-[var(--guest-radius)]" onClick={e=>e.stopPropagation()}>
 <GuestPaymentLayout items={detail?.items.map((item,index)=>({id:String(index),name:item.itemName,quantity:item.quantity,total:Math.round(Number(item.lineTotal)*100),description:item.orderNumber}))??[]}
  title={paid?"Payment receipt":"Payment"} totalLabel={paid?"Amount paid":"Total to pay"} total={b?Math.round((paid?Number(b.total):amountDue(b,detail.gst))*100):null}
  onBack={()=>setOpen(false)} busy={busy} emptyMessage="Loading your bill…"
  summary={b&&<div className="space-y-2"><p className="text-xs text-[var(--guest-muted)]">{b.billNumber} · {b.tableName} · {b.orderCount} orders</p>
   {detail.discount&&<><div className="flex justify-between"><span>Subtotal</span><b>{money(detail.discount.subtotal)}</b></div><div className="flex justify-between"><span>Coupon {detail.discount.code}</span><b>−{money(detail.discount.amount)}</b></div></>}
   <BillGstLines gst={detail.gst}/>
   <div className="flex justify-between"><span>{detail.gst&&!detail.gst.applied?"Bill before GST":"Bill total"}</span><b>{money(b.total)}</b></div><div className="flex justify-between"><span>Recorded payments</span><b>{money(b.paid)}</b></div>
  </div>}>
  {paid&&b&&<GuestReceiptActions key={b.visitId} endpoint={url.replace(/\/bill$/, "/receipt-link")}
    token={sessionToken} header="X-Dining-Session" feedbackReady/>}
  {b&&<div>{disputes.length>0&&<div className="mt-3 space-y-2">{disputes.map(d=><div key={d.id} className="rounded-xl border p-3 text-xs"><p className="font-bold">{d.orderNumber} · {d.status==="OPEN"?"Under review":d.status==="VOIDED"?"Removed from bill":"Reviewed — retained"}</p><p className="mt-1">{d.reason}</p>{d.resolution&&<p className="mt-1 text-[var(--guest-muted)]">Staff: {d.resolution}</p>}</div>)}</div>}{["OPEN","PAYMENT_PENDING"].includes(b.status)&&reportable.length>0&&<div className="mt-3"><button disabled={busy} onClick={()=>setReportOpen(v=>!v)} className={btn+" text-[var(--guest-danger)]"}>{reportOpen?"Cancel report":"Report an unfamiliar order"}</button>{reportOpen&&<div className="mt-2 space-y-2 rounded-xl border p-3"><label className="block text-xs font-bold">Order<OrviloSelect className="mt-1 w-full rounded-xl border p-2 text-sm" value={reportOrder} disabled={busy} onChange={e=>setReportOrder(e.target.value)}><option value="">Choose order</option>{reportable.map(n=><option key={n} value={n}>{n}</option>)}</OrviloSelect></label><label className="block text-xs font-bold">Reason<textarea maxLength={250} rows={2} className="mt-1 w-full rounded-xl border p-2 text-sm" value={reportReason} disabled={busy} onChange={e=>setReportReason(e.target.value)} placeholder="We did not order this"/></label><button className={primary} disabled={busy||!reportOrder||!reportReason.trim()} onClick={()=>void report()}>Send for staff review</button></div>}</div>}{disputed?<p role="status" className="mt-4 rounded-xl bg-[var(--guest-error-surface)] p-3 text-sm font-bold text-[var(--guest-danger)]">Payment on hold. Please ask staff to review the reported order before paying.</p>:paid?<p className="mt-4 rounded-xl bg-[var(--guest-success-surface)] p-3 text-center font-bold text-[var(--guest-success)]">Payment confirmed. Thank you!</p>:b.status==="PAYMENT_PENDING"?<div className="mt-4 space-y-3"><p className="rounded-xl bg-[var(--guest-soft)] p-3 text-sm">Checkout requested. Staff can collect payment now. Additional orders are paused.</p><GuestPaymentMethods options={upi?["upi","staff"]:["staff"]} selected={selected} onSelect={setMethod} disabled={busy}
  selectedContent={selected==="upi"&&upi?<>{!error&&<a className={primary+" block text-center"} href={upi}>Pay with UPI app</a>}
    <p className="mt-2 text-center text-xs text-[var(--guest-muted)]">Pay {b.merchantName} · {b.upiId}. Staff will verify the transfer before confirming payment.</p>
  </>:<p className="text-xs text-[var(--guest-muted)]">For cash or card, pay staff. If you wish to continue ordering, ask staff to reopen the bill after checking that no payment is in progress.</p>}/></div>:b.status==="OPEN"&&pendingRounds.length>0?<section className="mt-4 space-y-3">
  <h3 className="font-bold">Pay before preparation</h3>
  <p className="text-sm text-[var(--guest-muted)]">The kitchen receives each order after staff confirm its payment.</p>
  {pendingRounds.map(round=><div key={round.orderId} className="space-y-2 rounded-xl border p-3">
   <div className="flex justify-between gap-3 text-sm font-bold"><span>{round.orderNumber}</span><span>{money(round.amount)}</span></div>
   <p className="text-xs text-[var(--guest-muted)]">Give staff this order number when paying.</p>
  </div>)}
 </section>:b.status==="OPEN"&&Number(b.paid)>0&&Number(b.due)===0?<p className="mt-4 rounded-xl bg-[var(--guest-success-surface)] p-3 text-sm font-bold text-[var(--guest-success)]">Payment confirmed. You can order another round from the menu.</p>:b.status==="OPEN"?<>{!b.couponRevision&&!!detail.requestedCoupons?.length&&<p className="mt-3 rounded-xl border p-3 text-xs">Requested for this visit: {detail.requestedCoupons.join(", ")}. The final coupon is confirmed at checkout. Choose one for the table or clear the requests below.</p>}{b.couponRevision!==undefined&&Number(b.paid)===0&&<GuestOffers qrToken={qrToken} subtotal={Number(b.total)} code={b.selectedCoupon??""} onChange={selectCoupon} disabled={busy}/>}
{b.couponRevision===0&&!!detail.requestedCoupons?.length&&<button className={btn+" mt-2"} disabled={busy} onClick={()=>void selectCoupon("")}>Clear submitted coupons for this table</button>}
{!!b.couponRevision&&!b.selectedCoupon&&<p className="mt-2 text-xs" role="status">No coupon selected for this table.</p>}
<button className={primary+" mt-4 disabled:opacity-50"} disabled={busy||b.unfinished>0||Number(b.due)<=0} onClick={()=>void begin()}>{busy?"Requesting…":b.selectedCoupon?"Apply coupon & request checkout":"Request checkout / pay to staff"}</button>{b.unfinished>0&&<p className="mt-2 text-xs text-[var(--guest-muted)]">Checkout opens after all orders are served.</p>}</>:<p className="mt-3 text-xs">This visit is closed.</p>}</div>}{error&&<p role="alert" className="mt-3 text-xs text-[var(--guest-danger)]">{error}</p>}<button className={btn+" mt-3 flex items-center justify-center gap-2"} disabled={busy} onClick={()=>void load()}><RefreshCw size={15}/> Refresh payment status</button></GuestPaymentLayout></section></div>}
 </section>;
}
