"use client";

import {ArrowRight, LockKeyhole, QrCode, Smartphone, ExternalLink} from "lucide-react";
import {GuestPaymentLayout, GuestPaymentMethods} from "@/components/guest-payment-layout";
import type {UpiApp, UpiAppCode} from "@/lib/pickup-upi";

const methods = ["upi", "card", "netbanking"] as const;
export type PickupPaymentMethod = (typeof methods)[number];
const actions = {card: "Continue with card", netbanking: "Continue to your bank"};
export const pickupPaymentNames = {upi: "UPI", card: "Credit or debit card", netbanking: "Net banking"} as const;

type PaymentProps = {
  items: {id: string; name: string; quantity: number; total: number}[];
  total: number | null;
  method: PickupPaymentMethod;
  onMethod: (method: PickupPaymentMethod) => void;
  busy: boolean;
  canPay: boolean;
  error: string;
  onBack: () => void;
  onContinue: () => void;
  upiApps: UpiApp[] | null;
  launchingApp: string;
  onUpiApp: (code: UpiAppCode) => void;
  onUpiFallback: () => void;
  onCancelUpi: () => void;
};

export default function PickupPayment({items, total, method, onMethod, busy, canPay, error, onBack, onContinue, upiApps, launchingApp, onUpiApp, onUpiFallback, onCancelUpi}: PaymentProps) {
  return <GuestPaymentLayout items={items} total={total} busy={busy} onBack={onBack}
    emptyMessage={canPay ? "Your total will appear in checkout." : "Add a dish to your cart to pay."}>
        <GuestPaymentMethods options={methods} selected={method} onSelect={onMethod} disabled={busy || !canPay}/>
        {error && <p role="alert" className="mt-3 rounded-xl bg-[var(--guest-error-surface)] px-3 py-2 text-sm text-[var(--guest-danger)]">{error}</p>}
        {method === "upi" && upiApps !== null ? <section aria-label="UPI apps" className="mt-5">
          {!!upiApps.length && <>
            <h2 className="mb-2 text-base font-extrabold">Pay with a UPI app</h2>
            <div className="grid grid-cols-2 gap-2">
              {upiApps.map(app => <button key={app.code} type="button" disabled={busy || !canPay} onClick={() => onUpiApp(app.code)}
                className="flex min-h-12 items-center justify-between gap-1.5 rounded-xl border bg-[var(--guest-surface)] px-2.5 py-2 text-left text-sm font-bold text-[var(--guest-link)] disabled:opacity-50">
                <Smartphone size={16} className="shrink-0" aria-hidden/> <span className="grow">{app.name}</span>
                <ExternalLink size={13} className="shrink-0" aria-hidden/>
              </button>)}
            </div>
          </>}
          {launchingApp && <div className="mt-3 rounded-xl bg-[var(--guest-tint)] p-3 text-sm">
            <p role="status">Approve the payment in {launchingApp}, then return here.</p>
            <button type="button" onClick={onCancelUpi} className="mt-2 min-h-9 font-bold text-[var(--guest-link)] underline">Cancel payment attempt</button>
          </div>}
          {!upiApps.length && <p role="status" className="text-sm text-[var(--guest-muted)]">Direct app launch is unavailable on this device.</p>}
          <button type="button" disabled={busy || !canPay} onClick={onUpiFallback}
            className="mt-2 inline-flex min-h-11 items-center gap-2 text-sm font-bold text-[var(--guest-link)] disabled:opacity-50">
            <QrCode size={17} aria-hidden/> More UPI options in Razorpay
          </button>
        </section> : <button type="button" disabled={busy || !canPay} onClick={onContinue}
          className="mt-4 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[var(--guest-accent)] px-4 py-3 text-sm font-extrabold text-[var(--guest-accent-text)] disabled:opacity-50">
          {busy ? method === "upi" ? "Finding UPI apps…" : "Opening Razorpay…" : method === "upi" ? "Choose UPI app" : actions[method]}{!busy && <ArrowRight size={16} aria-hidden/>}
        </button>}
        <p className="mt-3 flex items-center justify-center gap-1.5 text-center text-xs text-[var(--guest-muted)]">
          <LockKeyhole size={13} aria-hidden/> Payments processed by Razorpay.
        </p>
  </GuestPaymentLayout>;
}
