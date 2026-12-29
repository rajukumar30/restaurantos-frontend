"use client";

import type { ReactNode } from "react";
import { Minus, Plus, ShoppingBag } from "lucide-react";
import type { GuestDish } from "./guest-dish-card";
import { gstOnTop } from "@/lib/gst";

export function GuestCartBar({
  count,
  total,
  cartBlocked,
  onOpen,
}: {
  count: number;
  total: number;
  cartBlocked: boolean;
  onOpen: () => void;
}) {
  return (
    <div className="fixed inset-x-0 bottom-[calc(72px+env(safe-area-inset-bottom))] z-40 border-t border-[var(--guest-border)] bg-[var(--guest-surface)] p-4 shadow-lg">
      <div className="mx-auto flex max-w-3xl items-center justify-between gap-3">
        <div>
          <div className="text-xs font-bold">
            {count} {count === 1 ? "item" : "items"} in your cart
            {cartBlocked && (
              <span className="ml-2 text-[var(--guest-danger)]">
                Review sold-out items
              </span>
            )}
          </div>
          <div className="mt-1 text-sm font-bold">₹{total.toFixed(2)}</div>
        </div>
        <button
          onClick={onOpen}
          className="inline-flex items-center gap-2 rounded-full bg-[var(--guest-accent)] px-6 py-3 text-sm font-bold text-[var(--guest-accent-text)]"
        >
          <ShoppingBag size={15} /> View cart
        </button>
      </div>
    </div>
  );
}

export function GuestCart({
  locationLabel,
  cartItems,
  cart,
  total,
  onClose,
  change,
  access,
  children,
  error,
  disabled,
  onSubmit,
  submitLabel,
  gstRate,
}: {
  locationLabel?: string;
  cartItems: GuestDish[];
  cart: Record<string, number>;
  total: number;
  onClose: () => void;
  change: (id: string, delta: number) => void;
  access?: ReactNode;
  children?: ReactNode;
  error?: string;
  disabled?: boolean;
  onSubmit: () => void;
  submitLabel: string;
  gstRate?: number | null;
}) {
  const gst = gstOnTop(Math.round(total * 100), gstRate) / 100;
  const cartBlocked = cartItems.some((item) => item.available === false);
  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[var(--guest-overlay)] p-0 sm:items-center sm:p-4"
      onClick={onClose}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-label="Your cart"
        className="max-h-[85dvh] w-full max-w-lg overflow-y-auto rounded-t-2xl bg-[var(--guest-surface)] p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:rounded-[var(--guest-radius)] sm:pb-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div>
            <div className="eyebrow">{locationLabel}</div>
            <h2 className="mt-1 text-xl font-bold">Your order</h2>
          </div>
          <button onClick={onClose} className="ghost-button">
            Close
          </button>
        </div>
        {access}
        {cartBlocked && (
          <p
            role="alert"
            className="mt-4 rounded-xl bg-[var(--guest-error-surface)] p-3 text-xs font-semibold text-[var(--guest-danger)]"
          >
            Some dishes are sold out. Please remove them or wait until they are
            available again.
          </p>
        )}
        {!cartItems.length && (
          <p className="mt-4 text-sm text-[var(--guest-muted)]">
            Your cart is empty.
          </p>
        )}
        <div className="my-5 divide-y divide-[var(--guest-border)]">
          {cartItems.map((item) => (
            <div
              key={item.id}
              className="flex items-start justify-between gap-3 py-4"
            >
              <div className="min-w-0 flex-1">
                <div className="text-sm font-semibold">{item.name}</div>
                {item.available === false && (
                  <p className="mt-1 text-xs font-bold text-[var(--guest-danger)]">
                    Sold out
                  </p>
                )}
                <div className="mt-1 text-xs text-[var(--guest-muted)]">
                  ₹{Number(item.price).toFixed(2)} each
                </div>
                <button
                  type="button"
                  onClick={() => change(item.id, -(cart[item.id] ?? 0))}
                  aria-label={`Remove ${item.name} from cart`}
                  className="mt-2 text-xs font-semibold text-[var(--guest-danger)] underline underline-offset-2"
                >
                  Remove
                </button>
              </div>
              <div className="flex shrink-0 flex-col items-end gap-2">
                <div className="text-sm font-bold">
                  ₹{(item.price * cart[item.id]).toFixed(2)}
                </div>
                <div className="flex items-center gap-3 rounded-lg border border-[var(--guest-accent)] bg-[var(--guest-surface)] px-2 py-1.5 text-[var(--guest-primary-link)]">
                  <button
                    type="button"
                    onClick={() => change(item.id, -1)}
                    aria-label={`Decrease ${item.name} quantity`}
                    className="grid h-7 w-7 place-items-center"
                  >
                    <Minus size={16} />
                  </button>
                  <span className="min-w-4 text-center text-sm font-bold">
                    {cart[item.id]}
                  </span>
                  <button
                    type="button"
                    onClick={() => change(item.id, 1)}
                    disabled={
                      item.available === false || (cart[item.id] ?? 0) >= 20
                    }
                    aria-label={`Increase ${item.name} quantity`}
                    className="grid h-7 w-7 place-items-center disabled:opacity-40"
                  >
                    <Plus size={16} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
        <div className="flex justify-between border-t border-[var(--guest-border)] pt-4 text-sm font-bold">
          <span>Item total</span>
          <span>₹{total.toFixed(2)}</span>
        </div>
        {gst > 0 && (
          <div className="mt-2 space-y-2 text-sm">
            <p className="flex justify-between">
              <span>GST ({Number(gstRate)}%)</span>
              <span>₹{gst.toFixed(2)}</span>
            </p>
            <p className="flex justify-between font-bold">
              <span>Total with GST</span>
              <span>₹{(total + gst).toFixed(2)}</span>
            </p>
            <p className="text-xs text-[var(--guest-muted)]">
              A coupon lowers the price first, then GST is added.
            </p>
          </div>
        )}
        {children}
        {error && (
          <p
            role="alert"
            className="mt-3 rounded-lg bg-[var(--guest-error-surface)] px-3 py-2 text-xs text-[var(--guest-danger)]"
          >
            {error}
          </p>
        )}
        <button
          onClick={onSubmit}
          disabled={disabled || !cartItems.length || cartBlocked}
          className="mt-5 w-full rounded-[var(--guest-radius)] bg-[var(--guest-accent)] px-5 py-4 font-bold text-[var(--guest-accent-text)] disabled:opacity-50"
        >
          {submitLabel}
        </button>
      </section>
    </div>
  );
}
