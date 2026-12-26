"use client";

import {useEffect, useId, useRef, useState, type FormEvent} from "react";
import {ArrowRight, ChevronRight, LoaderCircle, LockKeyhole, QrCode, Smartphone} from "lucide-react";
import {GuestPaymentLayout, guestPaymentMethods} from "@/components/guest-payment-layout";
import type {UpiAppCode} from "@/lib/pickup-upi";

export type PickupPaymentMethod = "upi" | "card" | "netbanking";
export const pickupPaymentNames = {
  upi: guestPaymentMethods.upi.name,
  card: guestPaymentMethods.card.name,
  netbanking: guestPaymentMethods.netbanking.name,
};
export type UpiState = "idle" | "preparing" | "ready" | "unavailable" | "test" | "fallback";

const apps = {
  gpay: {name: "Google Pay", mark: "G Pay", color: "#174EA6", background: "#EDF3FD"},
  phonepe: {name: "PhonePe", mark: "पे", color: "#5F259F", background: "#F3ECFB"},
  paytm: {name: "Paytm", mark: "Paytm", color: "#004567", background: "#E6F4FA"},
  navi: {name: "Navi", mark: "Navi", color: "#5C236F", background: "#F6EDF8"},
  cred: {name: "CRED UPI", mark: "CRED", color: "#222827", background: "#EDF0EF"},
  bhim: {name: "BHIM", mark: "BHIM", color: "#005949", background: "#E6F5ED"},
  any: {name: "Another UPI app", mark: "", color: "#284A38", background: "#ECF3EF"},
} satisfies Record<UpiAppCode, {name: string; mark: string; color: string; background: string}>;

const appCodes = ["gpay", "phonepe", "paytm", "navi", "cred", "bhim"] as const;
const surface = "overflow-hidden rounded-2xl border border-[var(--guest-border)] bg-[var(--guest-surface)] shadow-[0_3px_14px_rgb(20_35_28/0.04)]";
const primary = "inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[var(--guest-primary-link)] px-4 py-3 text-sm font-semibold text-white transition hover:brightness-90 disabled:opacity-50";
const row = "flex min-h-14 w-full items-center gap-3 px-4 py-3 text-left transition hover:bg-[var(--guest-tint)] disabled:opacity-50 sm:px-5";

function AppMark({code}: {code: UpiAppCode}) {
  const {mark, color, background} = apps[code];
  return <span aria-hidden style={{color, backgroundColor: background}}
    className={"grid size-12 shrink-0 place-items-center rounded-xl font-bold leading-none " + (code === "phonepe" ? "text-2xl" : "text-[11px]")}>
    {mark || <Smartphone size={20}/>}
  </span>;
}

export type PickupContact = {name: string; phone: string};

export function PickupContactForm({contact, items, total, onBack, onContinue}: {
  contact: PickupContact | null;
  items: Props["items"];
  total: number | null;
  onBack: () => void;
  onContinue: (contact: PickupContact) => void;
}) {
  return <GuestPaymentLayout items={items} total={total} title="Checkout" onBack={onBack}>
    <GuestContactFields contact={contact} heading="Contact details" description="So the restaurant can contact you about your order."
      submitLabel="Continue to payment" onSubmit={onContinue}/>
  </GuestPaymentLayout>;
}

export function GuestContactFields({contact, heading, description, submitLabel, onSubmit, onCancel}: {
  contact: PickupContact | null;
  heading: string;
  description: string;
  submitLabel: string;
  onSubmit: (contact: PickupContact) => void;
  onCancel?: () => void;
}) {
  const headingId = useId();
  const [name, setName] = useState(contact?.name ?? "");
  const [phone, setPhone] = useState(contact?.phone.slice(3) ?? "");
  const [error, setError] = useState("");

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fullName = name.trim();
    const mobile = phone.replace(/[\s()-]/g, "").replace(/^(?:\+91|91|0)(?=[6-9]\d{9}$)/, "");
    if (!fullName) {
      setError("Enter your name.");
      return;
    }
    if (!/^[6-9]\d{9}$/.test(mobile)) {
      setError("Enter a valid 10-digit Indian mobile number.");
      return;
    }
    onSubmit({name: fullName, phone: "+91" + mobile});
  }

  const field = "mt-1.5 w-full rounded-xl border bg-[var(--guest-surface)] px-3 py-3 text-base font-normal focus-visible:outline-2 focus-visible:outline-[var(--guest-primary-link)]";
  return <form onSubmit={submit} className={surface + " space-y-4 p-4 sm:p-5"} aria-labelledby={headingId}>
      <div>
        <h3 id={headingId} className="text-base font-bold">{heading}</h3>
        <p className="mt-1 text-sm text-[var(--guest-muted)]">{description}</p>
      </div>
      <label className="block text-sm font-semibold">
        Full name
        <input className={field} name="name" autoComplete="name" required maxLength={120}
          value={name} onChange={event => setName(event.target.value)}/>
      </label>
      <label className="block text-sm font-semibold">
        Mobile number
        <span className="relative block">
          <span aria-hidden className="pointer-events-none absolute bottom-3 left-3 text-sm text-[var(--guest-muted)]">+91</span>
          <input className={field + " pl-12"} name="phone" autoComplete="tel-national" type="tel" inputMode="numeric"
            aria-describedby={headingId + "-phone"} required maxLength={24} value={phone} onChange={event => setPhone(event.target.value)}/>
        </span>
      </label>
      <p id={headingId + "-phone"} className="text-xs text-[var(--guest-muted)]">10-digit Indian mobile number</p>
      {error && <p role="alert" className="text-sm text-[var(--guest-danger)]">{error}</p>}
      <button className={primary} type="submit">{submitLabel} <ArrowRight size={16} aria-hidden/></button>
      {onCancel && <button type="button" onClick={onCancel}
        className="min-h-11 w-full rounded-xl border text-sm font-semibold">Cancel</button>}
    </form>;
}

type Props = {
  items: {id: string; name: string; quantity: number; total: number}[];
  total: number | null;
  busy: boolean;
  canPay: boolean;
  couponForm?: React.ReactNode;
  couponSummary?: React.ReactNode;
  error: string;
  notice: string;
  upiState: UpiState;
  openingUpi: boolean;
  onBack: () => void;
  onContinue: (method: PickupPaymentMethod) => void;
  onEditContact: () => void;
  onSelectApp: () => void;
  onUpiApp: (app: UpiAppCode) => void;
  onCancelUpi: () => void;
};

export default function PickupPayment({
  items, total, busy, canPay, error, notice, onBack, onContinue, couponForm, couponSummary,
  upiState, openingUpi, onEditContact, onSelectApp, onUpiApp, onCancelUpi,
}: Props) {
  const [app, setApp] = useState<UpiAppCode | null>(null);
  const sectionHeading = useRef<HTMLHeadingElement>(null);
  const focusSection = useRef(false);

  useEffect(() => {
    if (focusSection.current) {
      sectionHeading.current?.focus({preventScroll: true});
      focusSection.current = false;
    }
  }, [app]);
  const disabled = busy || !canPay;
  const useRazorpay = upiState === "test" || upiState === "fallback" || upiState === "unavailable";
  const status = error || notice;
  const statusMessage = status && <p role={error ? "alert" : "status"}
    className="rounded-xl border border-[var(--guest-border)] bg-[var(--guest-surface)] px-4 py-3 text-sm text-[var(--guest-muted)]">
    {status}
  </p>;

  function selectApp(code: UpiAppCode | null) {
    onSelectApp();
    focusSection.current = true;
    setApp(code);
    window.scrollTo({top: 0, behavior: "instant"});
  }

  return <GuestPaymentLayout items={items} total={total} title={app ? "Complete payment" : "Checkout"}
    emptyMessage="Add items from the menu to continue." summary={couponSummary} busy={busy} onBack={app ? () => selectApp(null) : onBack}>
    {!app && couponForm}
    {app ? <div className="space-y-3">
      <section className={surface + " px-5 py-6 text-center sm:px-7 sm:py-8"} aria-labelledby="upi-handoff-title">
        <div className="mb-4 flex justify-center"><AppMark code={app}/></div>
        <h3 ref={sectionHeading} tabIndex={-1} id="upi-handoff-title" className="text-lg font-bold tracking-tight">
          {app === "any" ? "Pay with a UPI app" : "Pay with " + apps[app].name}
        </h3>
        <p className="mx-auto mb-5 mt-2 max-w-xs text-sm leading-relaxed text-[var(--guest-muted)]">
          {upiState === "test" ? "Razorpay Test Mode simulates this payment."
            : upiState === "unavailable" ? "Direct app opening is unavailable here. Continue with UPI in Razorpay."
            : upiState === "fallback" ? "The app payment couldn’t complete. Continue in Razorpay or choose another app."
            : openingUpi ? "Approve the payment in your app, then return here."
            : app === "any" ? "Choose a compatible UPI app on your device."
            : "Make sure " + apps[app].name + " is installed on this device."}
        </p>
        <button type="button" className={primary} disabled={disabled}
          onClick={useRazorpay ? () => onContinue("upi") : () => onUpiApp(app)}>
          {busy ? <LoaderCircle size={16} className="motion-safe:animate-spin" aria-hidden/> : <ArrowRight size={16} aria-hidden/>}
          {openingUpi ? "Waiting for payment" : busy ? "Preparing payment…" : upiState === "test" ? "Continue in Razorpay Test Mode"
            : useRazorpay ? "Continue with UPI in Razorpay" : app === "any" ? "Open app chooser" : "Open " + apps[app].name}
        </button>
        {openingUpi && <button type="button" onClick={onCancelUpi}
          className="mt-2 min-h-11 px-3 text-sm font-semibold text-[var(--guest-link)]">Cancel payment</button>}
      </section>
      {statusMessage}
    </div> : <div className="space-y-5">
      <button type="button" disabled={busy} onClick={onEditContact}
        className="min-h-11 text-sm font-semibold text-[var(--guest-link)] underline underline-offset-4 disabled:opacity-50">
        Edit contact details
      </button>
      {statusMessage}
      <section aria-labelledby="upi-options-heading">
        <h3 ref={sectionHeading} tabIndex={-1} id="upi-options-heading" className="mb-2.5 flex items-center gap-2 text-sm font-bold sm:text-base">
          <QrCode size={17} aria-hidden/> Pay with UPI
        </h3>
        <div className={surface}>
          <div className="grid grid-cols-3 gap-1.5 p-2.5 sm:gap-2 sm:p-3.5">
            {appCodes.map(code => <button key={code} type="button" disabled={disabled} onClick={() => selectApp(code)}
              className="flex min-h-[88px] min-w-0 flex-col items-center justify-center gap-2 rounded-xl border border-transparent px-1 py-2 text-center text-xs font-semibold transition hover:border-[var(--guest-border)] hover:bg-[var(--guest-tint)] disabled:opacity-50 sm:text-sm">
              <AppMark code={code}/>
              {apps[code].name}
            </button>)}
          </div>
          <div className="divide-y divide-[var(--guest-border)] border-t border-[var(--guest-border)]">
            <button type="button" className={row} disabled={disabled} onClick={() => selectApp("any")}>
              <Smartphone size={17} className="text-[var(--guest-muted)]" aria-hidden/>
              <span className="flex-1 text-sm font-semibold">Use another UPI app</span>
              <ChevronRight size={16} className="text-[var(--guest-muted)]" aria-hidden/>
            </button>
            <button type="button" className={row} disabled={disabled} onClick={() => onContinue("upi")}>
              <QrCode size={17} className="text-[var(--guest-muted)]" aria-hidden/>
              <span className="flex-1 text-sm font-semibold">More UPI options in Razorpay</span>
              <ChevronRight size={16} className="text-[var(--guest-muted)]" aria-hidden/>
            </button>
          </div>
        </div>
      </section>
      <section aria-labelledby="other-options-heading">
        <h3 id="other-options-heading" className="mb-2.5 text-sm font-bold sm:text-base">Other payment methods</h3>
        <div className={surface + " divide-y divide-[var(--guest-border)]"}>
          {(["card", "netbanking"] as const).map(method => {
            const {name, tip, icon: Icon} = guestPaymentMethods[method];
            return <button key={method} type="button" className={row} disabled={disabled} onClick={() => onContinue(method)}>
              <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-[var(--guest-tint)] text-[var(--guest-primary-link)]">
                <Icon size={17} aria-hidden/>
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold">{name}</span>
                <span className="mt-0.5 block text-xs text-[var(--guest-muted)]">{tip}</span>
              </span>
              <ChevronRight size={16} className="shrink-0 text-[var(--guest-muted)]" aria-hidden/>
            </button>;
          })}
        </div>
      </section>
    </div>}
    <p className="mt-5 flex items-center justify-center gap-1.5 text-center text-xs text-[var(--guest-muted)]">
      <LockKeyhole size={13} aria-hidden/> Payments processed by Razorpay
    </p>
  </GuestPaymentLayout>;
}
