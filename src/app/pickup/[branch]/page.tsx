"use client";

import {useParams} from "next/navigation";
import {useEffect, useRef, useState} from "react";
import {GuestMenuDishCard, type GuestDish} from "@/components/guest-dish-card";
import {brandStyle, resolveBranding, type Branding} from "@/lib/guest-branding";
import {PickupError, pickupMoney, pickupRequest, pickupStatus, type PickupOrder} from "@/lib/pickup";

type Menu = {restaurantName: string; branchName: string; branding?: Branding; categories: {id: string; name: string; items: GuestDish[]}[]};
type Choice = {itemId: string; quantity: number};
type Checkout = {keyId: string; gatewayOrderId: string; amountPaise: number; paid: boolean};
type Session = {token: string; items: Choice[]};
type RazorpayOptions = {
  key: string; order_id: string; amount: number; currency: "INR"; name: string;
  handler: (result: {razorpay_payment_id: string}) => void; modal: {ondismiss: () => void};
};
type CheckoutWindow = Window & {Razorpay?: new (options: RazorpayOptions) => {open(): void}};
const primary = "rounded-xl bg-[#213d32] px-5 py-3 font-bold text-white disabled:opacity-50";

let checkoutScript: Promise<void> | undefined;
function loadCheckout() {
  if ((window as CheckoutWindow).Razorpay) return Promise.resolve();
  checkoutScript ??= new Promise<void>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    const fail = () => {
      script.remove();
      reject(new Error("Could not open payment checkout. Please try again."));
    };
    const timeout = window.setTimeout(fail, 12000);
    script.onload = () => { window.clearTimeout(timeout); resolve(); };
    script.onerror = () => { window.clearTimeout(timeout); fail(); };
    document.head.appendChild(script);
  }).catch(error => {
    checkoutScript = undefined;
    throw error;
  });
  return checkoutScript;
}

export default function PickupPage() {
  const {branch} = useParams<{branch: string}>();
  return <PickupGuest key={branch} branch={branch} />;
}

function PickupGuest({branch}: {branch: string}) {
  const path = "/public/pickup/" + encodeURIComponent(branch);
  const storageKey = "orvilo_pickup_" + branch;
  const [menu, setMenu] = useState<Menu | null>(null);
  const [menuError, setMenuError] = useState("");
  const [cart, setCart] = useState<Record<string, number>>({});
  const [session, setSession] = useState<Session | null>(null);
  const [tracking, setTracking] = useState<PickupOrder | null>(null);
  const [initialized, setInitialized] = useState(false);
  const [busy, setBusy] = useState(false);
  const [awaitingConfirmation, setAwaitingConfirmation] = useState(false);
  const [error, setError] = useState("");
  const [trackingError, setTrackingError] = useState("");
  const lock = useRef(false);
  const paymentReturn = useRef(false);

  useEffect(() => {
    try {
      const stored: Session | null = JSON.parse(localStorage.getItem(storageKey) ?? "null");
      if (stored && /^[a-f0-9]{64}$/.test(stored.token) && Array.isArray(stored.items)) setSession(stored);
    } catch { /* Current session is still usable without storage. */ }
    setInitialized(true);
    const abort = new AbortController();
    pickupRequest<Menu>(path + "/menu", {signal: abort.signal}).then(setMenu)
      .catch(e => { if (!abort.signal.aborted) setMenuError(e.message); });
    return () => abort.abort();
  }, [path, storageKey]);

  const token = session?.token;
  const collected = !!tracking?.paidAt && tracking.items.every(item => item.status === "COLLECTED");
  useEffect(() => {
    if (!token || collected) return;
    const abort = new AbortController();
    let timer: number | undefined;
    async function poll() {
      try {
        const order = await pickupRequest<PickupOrder>(path + "/tracking", {
          headers: {"X-Pickup-Token": token!}, signal: abort.signal,
        });
        if (!abort.signal.aborted) {
          setTracking(current => current?.paidAt && !order.paidAt ? current : order);
          setTrackingError("");
          if (order.paidAt) setAwaitingConfirmation(false);
        }
      } catch (e) {
        if (!abort.signal.aborted && (!(e instanceof PickupError) || e.status !== 404)) {
          setTrackingError("Tracking is temporarily unavailable. Reconnecting…");
        }
      } finally {
        if (!abort.signal.aborted) timer = window.setTimeout(poll, document.hidden ? 12000 : 3500);
      }
    }
    void poll();
    return () => { abort.abort(); window.clearTimeout(timer); };
  }, [token, path, collected]);

  const items = menu?.categories.flatMap(category => category.items) ?? [];
  const total = items.reduce((amount, item) => amount + Math.round(item.price * 100) * (cart[item.id] ?? 0), 0);
  const branding = resolveBranding(menu);
  function change(item: GuestDish, delta: number) {
    if (item.available === false) return;
    setCart(previous => ({...previous, [item.id]: Math.max(0, Math.min(20, (previous[item.id] ?? 0) + delta))}));
  }

  function save(next: Session | null) {
    setSession(next);
    try {
      if (next) localStorage.setItem(storageKey, JSON.stringify(next));
      else localStorage.removeItem(storageKey);
    } catch { /* Checkout remains available in this tab. */ }
  }

  async function pay() {
    if (lock.current || awaitingConfirmation || tracking?.paidAt || !menu) return;
    const next = session ?? {
      token: Array.from(crypto.getRandomValues(new Uint8Array(32)), byte => byte.toString(16).padStart(2, "0")).join(""),
      items: Object.entries(cart).filter(([, quantity]) => quantity > 0).map(([itemId, quantity]) => ({itemId, quantity})),
    };
    if (!next.items.length) return;
    lock.current = true;
    setBusy(true);
    setError("");
    save(next);
    try {
      const checkout = await pickupRequest<Checkout>(path + "/checkout", {
        method: "POST",
        headers: {"Content-Type": "application/json", "X-Pickup-Token": next.token},
        body: JSON.stringify({items: next.items}),
      });
      if (checkout.paid) {
        setAwaitingConfirmation(true);
        lock.current = false;
        setBusy(false);
        return;
      }
      await loadCheckout();
      const Razorpay = (window as CheckoutWindow).Razorpay;
      if (!Razorpay) throw new Error("Payment checkout is unavailable.");
      paymentReturn.current = false;
      new Razorpay({
        key: checkout.keyId, order_id: checkout.gatewayOrderId, amount: checkout.amountPaise,
        currency: "INR", name: menu.restaurantName,
        handler: result => {
          paymentReturn.current = true;
          setAwaitingConfirmation(true);
          lock.current = false;
          setBusy(false);
          void pickupRequest<PickupOrder>(path + "/verify?paymentId=" + encodeURIComponent(result.razorpay_payment_id), {
            method: "POST", headers: {"X-Pickup-Token": next.token},
          }).then(order => {
            if (order.paidAt) { setTracking(order); setAwaitingConfirmation(false); }
          }).catch(() => { /* Verified gateway webhook and tracking will complete checkout. */ });
        },
        modal: {ondismiss: () => {
          if (paymentReturn.current) return;
          lock.current = false;
          setBusy(false);
        }},
      }).open();
    } catch (e) {
      if (e instanceof PickupError && e.status === 409 && !session) save(null);
      setError(e instanceof Error ? e.message : "Unable to open checkout.");
      lock.current = false;
      setBusy(false);
    }
  }

  const paid = !!tracking?.paidAt;
  const ready = tracking?.items.some(item => item.status === "READY");
  const allReady = tracking?.items.every(item => item.status === "READY");
  return <main style={brandStyle(branding)} className="min-h-screen bg-[var(--guest-bg)] px-4 pb-24 text-[var(--guest-text)]">
    <div className="mx-auto max-w-3xl">
      <header className="py-7">
        <p className="text-sm font-semibold text-[var(--guest-muted)]">{menu?.branchName ?? "Orvilo"}</p>
        <h1 className="text-3xl font-extrabold">{menu?.restaurantName ?? "Self-Service Dine-In"}</h1>
        <p className="mt-2 text-sm">Order and pay here. Sit at any free table and collect your food at the counter when it’s ready.</p>
      </header>
      {!initialized && <p role="status">Opening pickup…</p>}
      {initialized && session && <section className="rounded-2xl border bg-white p-5">
        <p className="text-sm font-semibold text-[#49615e]">{paid ? "Pickup number" : "Online payment"}</p>
        <h2 className="mt-1 text-3xl font-extrabold" aria-live="polite">{paid ? "#" + tracking?.pickupNumber : awaitingConfirmation ? "Checking payment" : "Complete your payment"}</h2>
        {paid && <p className="mt-2" role="status">{collected ? "Order collected" : allReady ? "Ready to collect at the counter" : ready ? "Some items are ready to collect" : "Your order is being prepared"}</p>}
        {paid && !collected && <p className="mt-2 text-sm">Show this screen at the pickup counter.</p>}
        {trackingError && <p className="mt-2 text-sm" role="status">{trackingError}</p>}
        {tracking && <ul className="mt-4 divide-y">
          {tracking.items.map(item => <li key={item.id} className="flex items-center justify-between gap-3 py-3">
            <span>{item.quantity} × {item.name}</span><span className="text-sm font-semibold">{paid ? item.status === "PREPARING" ? "Preparing · " + item.prepMinutes + " min estimated prep" : pickupStatus[item.status] : pickupMoney(item.unitPricePaise * item.quantity)}</span>
          </li>)}
        </ul>}
        {tracking && <p className="mt-4 font-bold">Total {pickupMoney(tracking.amountPaise)}</p>}
        {!paid && !awaitingConfirmation && !menu && menuError && <p role="status" className="mt-3">{menuError}</p>}
        {!paid && !awaitingConfirmation && <button type="button" className={primary + " mt-4"} disabled={busy || !menu} onClick={() => void pay()}>{busy ? "Opening checkout…" : "Continue to payment"}</button>}
        {awaitingConfirmation && <p className="mt-3 text-sm">Keep this page open. Your pickup number appears after payment confirmation.</p>}
        {collected && <button type="button" className={primary + " mt-4"} onClick={() => { save(null); setTracking(null); setCart({}); }}>Start a new order</button>}
        {error && <p role="alert" className="mt-3 text-red-800">{error}</p>}
      </section>}
      {initialized && !session && <>
        {menuError && <p role="alert">{menuError}</p>}
        {!menu && !menuError && <p role="status">Loading menu…</p>}
        {menu?.categories.map(category => {
          const available = category.items.filter(item => item.available !== false);
          return available.length > 0 && <section key={category.id} className="mb-8">
            <h2 className="mb-4 text-xl font-bold">{category.name}</h2>
            <div className="grid grid-cols-2 gap-3 sm:gap-5">{available.map(item => <GuestMenuDishCard key={item.id} item={item} quantity={cart[item.id] ?? 0} onChange={delta => change(item, delta)} />)}</div>
          </section>;
        })}
        {menu && items.every(item => item.available === false) && <p>No dishes are available for pickup right now.</p>}
        {error && <p role="alert" className="mb-3 text-red-800">{error}</p>}
        {total > 0 && <div className="fixed inset-x-0 bottom-0 z-20 border-t bg-white p-3">
          <div className="mx-auto flex max-w-3xl items-center justify-between gap-3">
            <strong>{pickupMoney(total)}</strong><button type="button" className={primary} disabled={busy} onClick={() => void pay()}>Pay and order</button>
          </div>
        </div>}
      </>}
    </div>
  </main>;
}
