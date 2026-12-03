"use client";

import { useId, type ReactNode } from "react";
import {
  ArrowLeft,
  Banknote,
  CreditCard,
  Landmark,
  QrCode,
  ReceiptText,
} from "lucide-react";
import { pickupMoney } from "@/lib/pickup";

export const guestPaymentMethods = {
  upi: { name: "UPI", tip: "Use a UPI app", icon: QrCode },
  card: {
    name: "Credit or debit card",
    tip: "Enter your card details securely with Razorpay",
    icon: CreditCard,
  },
  netbanking: {
    name: "Net banking",
    tip: "Choose your bank and approve the payment",
    icon: Landmark,
  },
  staff: {
    name: "Pay staff",
    tip: "Pay by cash or card with a staff member",
    icon: Banknote,
  },
} as const;

type Method = keyof typeof guestPaymentMethods;
type PaymentItem = {
  id: string;
  name: string;
  quantity: number;
  total: number;
  description?: string;
};

export function GuestPaymentMethods<T extends Method>({
  options,
  selected,
  onSelect,
  disabled,
  selectedContent,
}: {
  options: readonly T[];
  selected: T;
  onSelect: (method: T) => void;
  disabled?: boolean;
  selectedContent?: ReactNode;
}) {
  const field = useId();
  return (
    <fieldset>
      <legend className="mb-3 text-lg font-extrabold">Choose how to pay</legend>
      <div className="grid gap-2">
        {options.map((id) => {
          const { name, tip, icon: Icon } = guestPaymentMethods[id];
          const expanded = id === selected && selectedContent != null;
          return (
            <div
              key={id}
              className={
                "overflow-hidden rounded-xl border bg-[var(--guest-surface)] " +
                (id === selected ? "border-[var(--guest-accent)]" : "")
              }
            >
              <label
                className={
                  "grid min-h-[70px] cursor-pointer grid-cols-[2.5rem_1fr_auto] items-center gap-3 px-3 py-3 " +
                  (id === selected ? "bg-[var(--guest-tint)]" : "")
                }
              >
                <span className="grid size-10 place-items-center rounded-lg bg-[var(--guest-soft)] text-[var(--guest-link)]">
                  <Icon size={19} aria-hidden />
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-bold">{name}</span>
                  <span className="mt-1 block text-xs leading-4 text-[var(--guest-muted)]">
                    {tip}
                  </span>
                </span>
                <input
                  type="radio"
                  name={field}
                  value={id}
                  checked={selected === id}
                  disabled={disabled}
                  onChange={() => onSelect(id)}
                  aria-controls={expanded ? field + "-details" : undefined}
                  className="size-[17px] accent-[var(--guest-accent)]"
                />
              </label>
              {expanded && (
                <div
                  id={field + "-details"}
                  className="border-t border-[var(--guest-border)] p-3 sm:p-4"
                >
                  {selectedContent}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </fieldset>
  );
}

export function GuestPaymentLayout({
  items,
  total,
  title = "Payment",
  totalLabel = "Total to pay",
  emptyMessage,
  summary,
  busy,
  onBack,
  children,
}: {
  items: PaymentItem[];
  total: number | null;
  title?: string;
  totalLabel?: string;
  emptyMessage?: string;
  summary?: ReactNode;
  busy?: boolean;
  onBack: () => void;
  children: ReactNode;
}) {
  const heading = useId();
  return (
    <section aria-labelledby={heading} className="mx-auto w-full max-w-3xl">
      <button
        type="button"
        disabled={busy}
        onClick={onBack}
        className="mb-4 inline-flex min-h-10 items-center gap-2 text-sm font-bold text-[var(--guest-link)] disabled:opacity-50"
      >
        <ArrowLeft size={16} aria-hidden /> Back
      </button>
      <h2 id={heading} className="mb-5 text-3xl font-black sm:text-4xl">
        {title}
      </h2>
      <div className="grid gap-5 md:grid-cols-[1fr_1.3fr] md:items-start">
        <section
          aria-label="Order summary"
          className="min-w-0 overflow-hidden rounded-[var(--guest-radius)] border bg-[var(--guest-surface)]"
        >
          <div className="flex items-center justify-between gap-3 bg-[var(--guest-primary)] px-4 py-4 text-[var(--guest-primary-text)]">
            <h3 className="inline-flex items-center gap-2 text-sm font-bold">
              <ReceiptText size={17} aria-hidden /> {totalLabel}
            </h3>
            {total !== null && (
              <strong className="text-lg tabular-nums">
                {pickupMoney(total)}
              </strong>
            )}
          </div>
          {!!items.length && (
            <ul className="divide-y divide-[var(--guest-border)] px-4">
              {items.map((item) => (
                <li
                  key={item.id}
                  className="flex justify-between gap-3 py-3 text-sm"
                >
                  <span className="min-w-0 break-words">
                    {item.quantity} × {item.name}
                    {item.description && (
                      <span className="block text-xs text-[var(--guest-muted)]">
                        {item.description}
                      </span>
                    )}
                  </span>
                  <span className="shrink-0 font-semibold tabular-nums">
                    {pickupMoney(item.total)}
                  </span>
                </li>
              ))}
            </ul>
          )}
          {!items.length && total === null && emptyMessage && (
            <p className="p-4 text-sm text-[var(--guest-muted)]">
              {emptyMessage}
            </p>
          )}
          {summary && (
            <div className="border-t px-4 py-3 text-sm">{summary}</div>
          )}
        </section>
        <div className="min-w-0">{children}</div>
      </div>
    </section>
  );
}
