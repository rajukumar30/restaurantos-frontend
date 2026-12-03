import {ChevronDown} from "lucide-react";
import {pickupMoney, pickupStatus, type PickupOrder} from "@/lib/pickup";

export default function PickupOrderCard({order}: {order: PickupOrder}) {
  const collected = order.items.every(item => item.status === "COLLECTED");
  const allReady = order.items.every(item => item.status !== "PREPARING");
  const someReady = order.items.some(item => item.status === "READY");
  const status = collected ? "Collected" : allReady ? "Ready to collect" : someReady ? "Some items ready" : "Preparing";
  const paidDate = order.paidAt ? new Date(order.paidAt).toLocaleString("en-IN", {dateStyle: "medium", timeStyle: "short"}) : null;
  return <details className="group overflow-hidden rounded-[var(--guest-radius)] border border-[var(--guest-border)] bg-[var(--guest-surface)]">
    <summary className="grid cursor-pointer list-none grid-cols-[1fr_auto] items-center gap-4 p-4 focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[var(--guest-link)] sm:p-5 [&::-webkit-details-marker]:hidden">
      <div className="min-w-0">
        <p className="text-lg font-extrabold">Pickup #{order.pickupNumber}</p>
        {paidDate && <p className="mt-1 text-xs text-[var(--guest-muted)]">{paidDate}</p>}
        <p className="mt-2 text-sm font-bold text-[var(--guest-link)]">{status}</p>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <strong className="text-sm tabular-nums">{pickupMoney(order.amountPaise)}</strong>
        <ChevronDown size={19} className="text-[var(--guest-muted)] group-open:rotate-180" aria-hidden/>
      </div>
    </summary>
    <div className="border-t border-[var(--guest-border)] px-4 py-4 sm:px-5">
      {!collected && someReady && <p className="mb-4 rounded-xl bg-[var(--guest-tint)] p-3 text-sm font-semibold">Show #{order.pickupNumber} at the pickup counter for your ready items.</p>}
      <h3 className="text-sm font-bold">Order items</h3>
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
      <p className="mt-2 flex justify-between gap-2 border-t border-[var(--guest-border)] pt-3 text-sm font-bold">
        <span>Total paid</span><span>{pickupMoney(order.amountPaise)}</span>
      </p>
    </div>
  </details>;
}
