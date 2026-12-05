"use client";

import {useId, type ReactNode} from "react";
import {ArrowLeft, Banknote, CreditCard, Landmark, QrCode, ReceiptText} from "lucide-react";
import {pickupMoney} from "@/lib/pickup";

export const guestPaymentMethods = {
  upi: {name: "UPI", tip: "Use a UPI app", icon: QrCode},
  card: {name: "Credit or debit card", tip: "Visa, Mastercard and other supported cards", icon: CreditCard},
  netbanking: {name: "Net banking", tip: "Pay from your bank account", icon: Landmark},
  staff: {name: "Pay staff", tip: "Cash or card at the restaurant", icon: Banknote},
} as const;

type Method = keyof typeof guestPaymentMethods;
type PaymentItem = {id: string; name: string; quantity: number; total: number; description?: string};

export function GuestPaymentMethods<T extends Method>({options, selected, onSelect, disabled, selectedContent}: {
  options: readonly T[];
  selected: T;
  onSelect: (method: T) => void;
  disabled?: boolean;
  selectedContent?: ReactNode;
}) {
  const field = useId();
  return <fieldset className="min-w-0">
    <legend className="mb-3 text-base font-semibold sm:text-lg">Choose how to pay</legend>
    <div className="overflow-hidden rounded-2xl border bg-[var(--guest-surface)] shadow-[0_2px_10px_rgb(0_0_0/0.025)] divide-y divide-[var(--guest-border)]">
      {options.map((id) => {
        const {name, tip, icon: Icon} = guestPaymentMethods[id];
        const isSelected = id === selected;
        const expanded = isSelected && selectedContent != null;
        return <div key={id} className={isSelected ? "bg-[var(--guest-tint)]" : ""}>
          <label className={"relative grid min-h-[68px] grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 px-3.5 py-3 sm:px-5 " +
            (disabled ? "cursor-default" : "cursor-pointer hover:bg-[var(--guest-tint)]")}>
            <span className={"grid size-9 place-items-center rounded-lg sm:size-10 " +
              (isSelected ? "bg-[var(--guest-surface)] text-[var(--guest-primary-link)]" : "bg-[var(--guest-soft)] text-[var(--guest-muted)]")}>
              <Icon size={18} strokeWidth={1.75} aria-hidden/>
            </span>
            <span className="min-w-0">
              <span className="block text-sm font-semibold">{name}</span>
              <span className="mt-0.5 block text-xs leading-4 text-[var(--guest-muted)]">{tip}</span>
            </span>
            <input type="radio" name={field} value={id} checked={isSelected} disabled={disabled}
              onChange={() => onSelect(id)} aria-controls={expanded ? field + "-details" : undefined}
              className="size-4 shrink-0 accent-[var(--guest-primary-link)]"/>
          </label>
          {expanded && <div id={field + "-details"} className="px-3.5 pb-3.5 sm:px-5 sm:pb-4">
            <div className="rounded-xl border bg-[var(--guest-surface)] p-3 sm:p-3.5">{selectedContent}</div>
          </div>}
        </div>;
      })}
    </div>
  </fieldset>;
}

export function GuestPaymentLayout({
  items, total, title = "Payment", totalLabel = "Total to pay", emptyMessage, summary, busy, onBack, children,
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
  const orderHeading = heading + "-summary";
  const scrollItems = items.length > 4;
  return <section aria-labelledby={heading} className="mx-auto w-full max-w-4xl">
    <header className="mb-5 border-b pb-4 sm:mb-7 sm:pb-5">
      <button type="button" disabled={busy} onClick={onBack}
        className="mb-1 inline-flex min-h-10 items-center gap-2 rounded-md text-sm font-semibold text-[var(--guest-muted)] hover:text-[var(--guest-link)] disabled:opacity-50">
        <ArrowLeft size={16} aria-hidden/> Back
      </button>
      <h2 id={heading} className="text-[clamp(1.8rem,5vw,2.4rem)] font-bold leading-tight">{title}</h2>
    </header>
    <div className="grid gap-5 md:grid-cols-[minmax(0,1.28fr)_minmax(0,1fr)] md:items-start md:gap-7">
      <section aria-labelledby={orderHeading} className="min-w-0 overflow-hidden rounded-2xl border bg-[var(--guest-surface)] shadow-[0_2px_10px_rgb(0_0_0/0.025)] md:col-start-2 md:row-start-1">
        <div className="flex items-center gap-2.5 border-b px-4 py-3.5 sm:px-5">
          <span className="grid size-8 place-items-center rounded-lg bg-[var(--guest-soft)] text-[var(--guest-muted)]">
            <ReceiptText size={16} strokeWidth={1.75} aria-hidden/>
          </span>
          <h3 id={orderHeading} className="text-sm font-semibold">Order summary</h3>
        </div>
        {!!items.length && <ul tabIndex={scrollItems ? 0 : undefined} aria-label="Order items"
          className={"divide-y divide-[var(--guest-border)] px-4 sm:px-5 " + (scrollItems ? "max-h-44 overflow-y-auto overscroll-contain md:max-h-72" : "")}>
          {items.map(item => <li key={item.id} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-2 py-3 text-sm">
            <span className="rounded-md bg-[var(--guest-soft)] px-1.5 py-0.5 text-xs font-semibold tabular-nums text-[var(--guest-muted)]" aria-label={"Quantity " + item.quantity}>
              {item.quantity}×
            </span>
            <span className="min-w-0 break-words font-medium">
              {item.name}
              {item.description && <span className="mt-0.5 block text-xs font-normal text-[var(--guest-muted)]">{item.description}</span>}
            </span>
            <span className="font-semibold tabular-nums">{pickupMoney(item.total)}</span>
          </li>)}
        </ul>}
        {!items.length && total === null && emptyMessage && <p className="px-4 py-4 text-sm text-[var(--guest-muted)] sm:px-5">{emptyMessage}</p>}
        {summary && <div className="border-t px-4 py-3 text-sm sm:px-5">{summary}</div>}
        {total !== null && <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 border-t bg-[var(--guest-tint)] px-4 py-3.5 sm:px-5">
          <span className="text-sm font-semibold">{totalLabel}</span>
          <strong className="text-2xl font-bold leading-none tracking-tight tabular-nums text-[var(--guest-primary-link)]">{pickupMoney(total)}</strong>
        </div>}
      </section>
      <div className="min-w-0 md:col-start-1 md:row-start-1">{children}</div>
    </div>
  </section>;
}
