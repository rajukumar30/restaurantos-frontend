"use client";

import { ArrowRight, LockKeyhole, QrCode, Smartphone } from "lucide-react";
import {
  GuestPaymentLayout,
  GuestPaymentMethods,
} from "@/components/guest-payment-layout";

const methods = ["upi", "card", "netbanking"] as const;
export type PickupPaymentMethod = (typeof methods)[number];
export const pickupPaymentNames = {
  upi: "UPI",
  card: "Credit or debit card",
  netbanking: "Net banking",
} as const;

export type UpiState = "idle" | "preparing" | "ready" | "unavailable" | "fallback" | "test";

type PaymentProps = {
  items: { id: string; name: string; quantity: number; total: number }[];
  total: number | null;
  method: PickupPaymentMethod;
  onMethod: (method: PickupPaymentMethod) => void;
  busy: boolean;
  canPay: boolean;
  error: string;
  notice: string;
  onBack: () => void;
  onContinue: () => void;
  upiState: UpiState;
  openingUpi: boolean;
  onUpiApp: () => void;
  onCancelUpi: () => void;
};

const action =
  "flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-[var(--guest-accent)] px-3 py-2.5 text-sm font-semibold text-[var(--guest-accent-text)] hover:opacity-90 disabled:opacity-50 motion-safe:transition-opacity";

export default function PickupPayment({
  items,
  total,
  method,
  onMethod,
  busy,
  canPay,
  error,
  notice,
  onBack,
  onContinue,
  upiState,
  openingUpi,
  onUpiApp,
  onCancelUpi,
}: PaymentProps) {
  const blocked = busy || !canPay;
  const useRazorpay = upiState === "test" || upiState === "fallback" || upiState === "unavailable";
  const details =
    method === "upi" ? (
      <>
        {openingUpi ? (
          <div className="text-sm">
            <p role="status">
              Approve the payment in your UPI app, then return here.
            </p>
            <button
              type="button"
              onClick={onCancelUpi}
              className="mt-1 min-h-11 font-bold text-[var(--guest-link)] underline"
            >
              Cancel payment attempt
            </button>
          </div>
        ) : useRazorpay ? (
          <p role="status" className="text-sm text-[var(--guest-muted)]">
            {upiState === "test"
              ? "Razorpay Test Mode. If asked for a UPI ID, use success@razorpay."
              : upiState === "fallback"
                ? "The UPI app payment didn’t complete. Continue in Razorpay for this order."
                : "This browser couldn’t open the UPI app chooser."}
          </p>
        ) : (
          <button
            type="button"
            disabled={blocked}
            onClick={onUpiApp}
            className={action}
          >
            <Smartphone size={17} aria-hidden />
            {upiState === "preparing"
              ? "Preparing UPI…"
              : upiState === "ready"
                ? "Open UPI app chooser"
                : "Choose a UPI app"}
          </button>
        )}
        <button
          type="button"
          disabled={blocked}
          onClick={onContinue}
          className={useRazorpay ? action + " mt-3" : "mt-1 flex min-h-10 w-full items-center justify-center gap-2 rounded-md px-2 text-center text-xs font-semibold text-[var(--guest-link)] hover:bg-[var(--guest-tint)] disabled:opacity-50"}
        >
          <QrCode size={17} aria-hidden />
          {useRazorpay
            ? busy ? "Opening Razorpay…" : upiState === "test" ? "Continue in Razorpay Test Mode" : "Continue with UPI in Razorpay"
            : "More UPI options in Razorpay"}
        </button>
      </>
    ) : (
      <>
        <p className="mb-3 text-sm text-[var(--guest-muted)]">
          {method === "card"
            ? "Enter your card details in Razorpay’s secure form."
            : "Choose your bank in Razorpay to continue."}
        </p>
        <button
          type="button"
          disabled={blocked}
          onClick={onContinue}
          className={action}
        >
          {busy
            ? "Opening Razorpay…"
            : method === "card"
              ? "Open secure card form"
              : "Choose your bank"}
          {!busy && <ArrowRight size={16} aria-hidden />}
        </button>
      </>
    );
  return (
    <GuestPaymentLayout
      title="Checkout"
      items={items}
      total={total}
      busy={busy}
      onBack={onBack}
      emptyMessage={
        canPay
          ? "Your total will appear in checkout."
          : "Add a dish to your cart to pay."
      }
    >
      <GuestPaymentMethods
        options={methods}
        selected={method}
        onSelect={onMethod}
        disabled={blocked}
        selectedContent={
          <>
            {details}
            {notice && <p role="status" className="mt-2 text-sm text-[var(--guest-muted)]">{notice}</p>}
            {error && (
              <p
                role="alert"
                className="mt-2 rounded-xl bg-[var(--guest-error-surface)] px-3 py-2 text-sm text-[var(--guest-danger)]"
              >
                {error}
              </p>
            )}
          </>
        }
      />
      <p className="mt-4 flex items-center justify-center gap-2 text-center text-xs text-[var(--guest-muted)]">
        <LockKeyhole size={13} aria-hidden /> Payments processed by Razorpay.
      </p>
    </GuestPaymentLayout>
  );
}
