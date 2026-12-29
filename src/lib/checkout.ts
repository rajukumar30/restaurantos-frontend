import type {BillGst} from "./gst";
export type Bill={visitId:string;tableId:string;tableName:string;billNumber:string;status:string;openedAt:string;total:number;paid:number;due:number;orderCount:number;unfinished:number;upiId:string|null;merchantName:string|null;requestedAt:string|null;couponRevision?:number;selectedCoupon?:string|null;disputes?:number};
export type Dispute={id:string;orderNumber:string;orderStatus:string;status:string;reason:string;resolution:string|null;createdAt:string};
export type PendingRound={orderId:string;orderNumber:string;amount:number};
export type BillDetail={bill:Bill;items:{orderNumber:string;itemName:string;quantity:number;lineTotal:number}[];disputes?:Dispute[];discount?:{code:string;subtotal:number;amount:number}|null;requestedCoupons?:string[];pendingRounds?:PendingRound[];gst?:BillGst|null};
export const money=(n:number)=>new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR"}).format(Number(n));
export function upiUri(b:Bill){
 if((b.disputes??0)>0||b.status!=="PAYMENT_PENDING"||!b.upiId||!b.merchantName||Number(b.due)<=0)return "";
 if(!/^[A-Za-z0-9._-]{2,100}@[A-Za-z0-9.-]{2,50}$/.test(b.upiId))return "";
 return "upi://pay?"+new URLSearchParams({pa:b.upiId,pn:b.merchantName,am:Number(b.due).toFixed(2),cu:"INR",tn:b.billNumber}).toString().replaceAll("+","%20");
}
export async function readCheckout(r:Response){const p=await r.json().catch(()=>null);if(!r.ok||!p?.success)throw Error(p?.detail||p?.message||"Request failed ("+r.status+")");return p.data;}
