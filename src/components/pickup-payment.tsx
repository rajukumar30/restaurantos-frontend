"use client";

import {ArrowLeft, ArrowRight, CreditCard, Landmark, LockKeyhole, QrCode, ReceiptText, Smartphone, ExternalLink} from "lucide-react";
import {pickupMoney} from "@/lib/pickup";
import type {UpiApp, UpiAppCode} from "@/lib/pickup-upi";

const methods = [
  {id: "upi", name: "UPI", tip: "Use a UPI app or scan a QR", action: "Continue with UPI", icon: QrCode},
  {id: "card", name: "Credit or debit card", tip: "Enter your card details securely with Razorpay", action: "Continue with card", icon: CreditCard},
  {id: "netbanking", name: "Net banking", tip: "Choose your bank and approve the payment", action: "Continue to your bank", icon: Landmark},
] as const;

export type PickupPaymentMethod = (typeof methods)[number]["id"];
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
  const selection = methods.find(option => option.id === method)!;
  return <section aria-labelledby="pickup-payment-heading" className="mx-auto max-w-3xl">
    <button type="button" disabled={busy} onClick={onBack} className="mb-4 inline-flex min-h-10 items-center gap-2 text-sm font-bold text-[var(--guest-link)] disabled:opacity-50">
      <ArrowLeft size={16} aria-hidden/> Back
    </button>
    <h1 id="pickup-payment-heading" className="mb-5 text-3xl font-black sm:text-4xl">Payment</h1>
    <div className="grid gap-5 md:grid-cols-[1fr_1.3fr] md:items-start">
      <section aria-label="Order summary" className="min-w-0 overflow-hidden rounded-[var(--guest-radius)] border bg-[var(--guest-surface)]">
        <div className="flex items-center justify-between gap-3 bg-[var(--guest-primary)] px-4 py-4 text-[var(--guest-primary-text)]">
          <h2 className="inline-flex items-center gap-2 text-sm font-bold"><ReceiptText size={17} aria-hidden/> Total to pay</h2>
          {total !== null && <strong className="text-lg tabular-nums">{pickupMoney(total)}</strong>}
        </div>
        {items.length > 0 && <ul className="divide-y divide-[var(--guest-border)] px-4">
          {items.map(item => <li key={item.id} className="flex justify-between gap-3 py-3 text-sm">
            <span className="min-w-0 break-words">{item.quantity} × {item.name}</span>
            <span className="shrink-0 font-semibold tabular-nums">{pickupMoney(item.total)}</span>
          </li>)}
        </ul>}
        {!items.length && total === null && <p className="p-4 text-sm text-[var(--guest-muted)]">{canPay ? "Your total will appear in checkout." : "Add a dish to your cart to pay."}</p>}
      </section>
      <div className="min-w-0">
        <fieldset disabled={busy || !canPay}>
          <legend className="mb-3 text-lg font-extrabold">Choose how to pay</legend>
          <div className="grid gap-2">
            {methods.map(({id, name, tip, icon: Icon}) => <label key={id}
              className={"grid min-h-[70px] cursor-pointer grid-cols-[2.5rem_1fr_auto] items-center gap-3 rounded-xl border px-3 py-3 " +
                (id === method ? "border-[var(--guest-accent)] bg-[var(--guest-tint)]" : "bg-[var(--guest-surface)]")}>
              <span className="grid size-10 place-items-center rounded-lg bg-[var(--guest-soft)] text-[var(--guest-link)]"><Icon size={19} aria-hidden/></span>
              <span className="min-w-0">
                <span className="block text-sm font-bold">{name}</span>
                <span className="mt-1 block text-xs leading-4 text-[var(--guest-muted)]">{tip}</span>
              </span>
              <input type="radio" name="pickup-payment-method" value={id} checked={method === id} onChange={() => onMethod(id)}
                className="size-[17px] accent-[var(--guest-accent)]"/>
            </label>)}
          </div>
        </fieldset>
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
          {busy ? method === "upi" ? "Finding UPI apps…" : "Opening Razorpay…" : method === "upi" ? "Choose UPI app" : selection.action}{!busy && <ArrowRight size={16} aria-hidden/>}
        </button>}
        <p className="mt-3 flex items-center justify-center gap-1.5 text-center text-xs text-[var(--guest-muted)]">
          <LockKeyhole size={13} aria-hidden/> Payments processed by Razorpay.
        </p>
      </div>
    </div>
  </section>;
}
