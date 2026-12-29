import {ArrowRight, ChefHat, HandPlatter} from "lucide-react";
import {GuestOrderStatusCard, GuestOrderTimeline, GuestOrderTrackingLayout} from "@/components/guest-order-tracking-layout";
import GuestReceiptActions from "@/components/guest-receipt-actions";
import {pickupIsCollected, pickupMoney, pickupStatus, type PickupOrder} from "@/lib/pickup";

const stages = [
  {key: "PREPARING", label: "Preparing", description: "The kitchen is preparing your order."},
  {key: "READY", label: "Ready to collect", description: "Your food is ready at the pickup counter."},
  {key: "COLLECTED", label: "Collected", description: "Your order has been collected."},
];

export function pickupTrackingStage(order: PickupOrder) {
  if (pickupIsCollected(order)) return 2;
  return order.items.length > 0 && order.items.every(item => item.status !== "PREPARING") ? 1 : 0;
}

export function pickupTrackingLabel(order: PickupOrder) {
  const stage = pickupTrackingStage(order);
  if (stage === 0 && order.items.some(item => item.status === "READY")) return "Some items ready";
  if (stage === 0 && order.items.some(item => item.status === "COLLECTED")) return "Preparing remaining items";
  return stages[stage].label;
}

export default function PickupOrderTracking({order, loading, stopped, receiptEndpoint, receiptToken, onBack, onMenu}: {
  order?: PickupOrder;
  loading: boolean;
  stopped: boolean;
  receiptEndpoint: string;
  receiptToken?: string;
  onBack: () => void;
  onMenu: () => void;
}) {
  const index = order ? pickupTrackingStage(order) : 0;
  const someReady = order?.items.some(item => item.status === "READY");
  return <GuestOrderTrackingLayout onBack={onBack}>
    {order ? <>
      <GuestOrderStatusCard icon={index > 0 || someReady ? <HandPlatter size={22} aria-hidden/> : <ChefHat size={22} aria-hidden/>}
        headline={pickupTrackingLabel(order)} summary={someReady
          ? "Show your pickup number at the counter for your ready items."
          : index === 0 && order.items.some(item => item.status === "COLLECTED")
            ? "The kitchen is still preparing the rest of your order."
            : stages[index].description}
        number={order.pickupNumber ?? ""} numberLabel="Pickup number" total={pickupMoney(order.amountPaise)}/>
      <GuestOrderTimeline stages={stages.map((stage, i) => ({
        ...stage,
        state: i === index ? "current" : i < index ? "complete" : "pending",
        description: i > index
          ? i === 1 ? "Check here for pickup updates." : "Collect your food at the pickup counter."
          : stage.description,
      }))} finalStage="COLLECTED"/>
      <section className="panel mt-4 p-5">
        <h2 className="text-base font-bold">Payment receipt</h2>
        {order.paidAt && <p className="mt-1 text-xs text-[var(--guest-muted)]">
          Paid {new Date(order.paidAt).toLocaleString("en-IN")}
        </p>}
        <ul className="mt-2 divide-y divide-[var(--guest-border)]">
          {order.items.map(item => <li key={item.id} className="flex justify-between gap-3 py-3 text-sm">
            <div className="min-w-0">
              <p className="break-words font-semibold">{item.quantity} × {item.name}</p>
              <p className="mt-1 text-xs text-[var(--guest-muted)]">{pickupStatus[item.status]}
                {item.status === "PREPARING" && item.prepMinutes > 0 && " · " + item.prepMinutes + " min estimated prep"}</p>
            </div>
            <p className="shrink-0 font-semibold tabular-nums">{pickupMoney(item.quantity * item.unitPricePaise)}</p>
          </li>)}
        </ul>
        {!!order.discountPaise && <p className="flex justify-between gap-3 border-t pt-3 text-sm">
          <span>Promo code {order.couponCode}</span><span>−{pickupMoney(order.discountPaise)}</span>
        </p>}
        {!!order.gstPaise && <p className="flex justify-between gap-3 border-t pt-3 text-sm">
          <span>GST</span><span>{pickupMoney(order.gstPaise)}</span>
        </p>}
        {order.notes && <p className="mt-2 whitespace-pre-wrap break-words text-sm text-[var(--guest-muted)]">{order.notes}</p>}
        <p className="mt-3 flex justify-between gap-3 border-t pt-3 text-sm font-bold">
          <span>Amount paid</span><span>{pickupMoney(order.amountPaise)}</span>
        </p>
      </section>
      {order.paidAt && receiptToken && <GuestReceiptActions key={order.id} endpoint={receiptEndpoint}
        token={receiptToken} header="X-Pickup-Token" feedbackReady={pickupIsCollected(order)}/>}
      {stopped && <p role="status" className="mt-3 text-sm text-[var(--guest-muted)]">Updates are temporarily unavailable. Showing the last known status.</p>}
      <button type="button" onClick={onMenu} className="guest-cta mt-5 flex w-full justify-center">
        Back to menu <ArrowRight size={16} aria-hidden/>
      </button>
    </> : <p role={loading ? "status" : undefined} className="panel p-6 text-sm text-[var(--guest-muted)]">
      {loading ? "Loading your order…" : stopped ? "Order updates are temporarily unavailable." : "This order is unavailable on this device."}
    </p>}
  </GuestOrderTrackingLayout>;
}
