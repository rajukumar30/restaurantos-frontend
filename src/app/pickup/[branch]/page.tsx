"use client";

import {useParams} from "next/navigation";
import {useEffect, useRef, useState} from "react";
import {Minus, Plus, ShoppingBag, X} from "lucide-react";
import {GuestPageHeader} from "@/components/guest-branding";
import GuestBottomNav from "@/components/guest-bottom-nav";
import type {GuestDish} from "@/components/guest-dish-card";
import {GuestDishDetails, GuestMenuBrowse, GuestMenuCategories, GuestMenuHome, type GuestMenuCategory} from "@/components/guest-menu-views";
import {guestViewFromUrl, type GuestView} from "@/lib/guest-routes";
import {brandStyle, resolveBranding, type Branding} from "@/lib/guest-branding";
import {PickupError, pickupMoney, pickupRequest, pickupStatus, type PickupOrder} from "@/lib/pickup";

type Menu = {restaurantName: string; branchName: string; branding?: Branding; categories: GuestMenuCategory[]};
type Choice = {itemId: string; quantity: number};
type Checkout = {keyId: string; gatewayOrderId: string; amountPaise: number; paid: boolean};
type Session = {token: string; items: Choice[]};
type RazorpayOptions = {
  key: string; order_id: string; amount: number; currency: "INR"; name: string;
  handler: (result: {razorpay_payment_id: string}) => void; modal: {ondismiss: () => void};
};
type CheckoutWindow = Window & {Razorpay?: new (options: RazorpayOptions) => {open(): void}};
const primary = "rounded-xl bg-[var(--guest-accent)] px-5 py-3 font-bold text-[var(--guest-accent-text)] disabled:opacity-50";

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
  const [view, setView] = useState<GuestView>("home");
  const [activeCategory, setActiveCategory] = useState("all");
  const [search, setSearch] = useState("");
  const [categoryOpen, setCategoryOpen] = useState(false);
  const [showCart, setShowCart] = useState(false);
  const [dishId, setDishId] = useState<string | null>(null);
  const lock = useRef(false);
  const paymentReturn = useRef(false);

  useEffect(() => {
    try {
      const stored: Session | null = JSON.parse(localStorage.getItem(storageKey) ?? "null");
      if (stored && /^[a-f0-9]{64}$/.test(stored.token) && Array.isArray(stored.items)) {
        setSession(stored);
        if (!new URLSearchParams(window.location.search).has("view")) setView("orders");
      }
    } catch { /* Current session is still usable without storage. */ }
    setInitialized(true);
    const abort = new AbortController();
    pickupRequest<Menu>(path + "/menu", {signal: abort.signal}).then(setMenu)
      .catch(e => { if (!abort.signal.aborted) setMenuError(e.message); });
    return () => abort.abort();
  }, [path, storageKey]);

  useEffect(() => {
    function syncView() {
      const requested = guestViewFromUrl(window.location.search, window.location.hash);
      setView(requested === "service" ? "home" : requested);
      setCategoryOpen(false);
      setShowCart(false);
      setDishId(null);
    }
    if (window.location.search || window.location.hash) syncView();
    window.addEventListener("popstate", syncView);
    return () => window.removeEventListener("popstate", syncView);
  }, []);

  function navigate(page: GuestView) {
    const target = page === "service" ? "home" : page;
    setView(target);
    setCategoryOpen(false);
    setShowCart(false);
    setDishId(null);
    if (target === "menu") setActiveCategory("all");
    const url = window.location.pathname + (target === "home" ? "" : "?view=" + target);
    window.history.replaceState(window.history.state, "", url);
    window.scrollTo({top: 0, behavior: "instant"});
  }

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
  const cartItems = items.filter(item => cart[item.id] > 0);
  const count = cartItems.reduce((quantity, item) => quantity + cart[item.id], 0);
  const total = cartItems.reduce((amount, item) => amount + Math.round(item.price * 100) * cart[item.id], 0);
  const selectedDish = items.find(item => item.id === dishId);
  const branding = resolveBranding(menu);
  const browsing = view === "home" || view === "menu";
  function change(itemId: string, delta: number) {
    if (session || (delta > 0 && !items.some(item => item.id === itemId && item.available !== false))) return;
    setCart(previous => ({...previous, [itemId]: Math.max(0, Math.min(20, (previous[itemId] ?? 0) + delta))}));
  }
  function chooseCategory(id: string) {
    setActiveCategory(id);
    setCategoryOpen(false);
    document.getElementById("guest-menu")?.scrollIntoView({behavior: "smooth"});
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
    navigate("orders");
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
      if (e instanceof PickupError && e.status === 409 && !session) {
        save(null);
        navigate("menu");
      }
      setError(e instanceof Error ? e.message : "Unable to open checkout.");
      lock.current = false;
      setBusy(false);
    }
  }

  const paid = !!tracking?.paidAt;
  const ready = tracking?.items.some(item => item.status === "READY");
  const allReady = tracking?.items.every(item => item.status === "READY");
  const menuProps = {
    branding, locationLabel: menu?.branchName, cart,
    onOpen: (item: GuestDish) => setDishId(item.id), onChange: change,
    selfService: true, readOnly: !!session,
  };
  return <main className="guest-theme min-h-screen pb-36" style={brandStyle(branding)}>
    <GuestPageHeader branding={branding} tableName={menu?.branchName}/>
    <div className="mx-auto max-w-3xl px-4 py-5 sm:px-8 sm:py-8">
      {!initialized && <p role="status">Loading restaurant…</p>}
      {initialized && browsing && !menu && <div className="panel py-12 text-center text-sm text-[var(--guest-muted)]">
        <p role={menuError ? "alert" : "status"}>{menuError || "Loading restaurant menu…"}</p>
      </div>}
      {initialized && menu && browsing && <>
        {session && <p className="mb-4 rounded-xl border bg-[var(--guest-surface)] px-4 py-3 text-sm">
          <button type="button" onClick={() => navigate("orders")} className="font-bold text-[var(--guest-link)] underline">View your current order</button>
          {" "}before starting a new one.
        </p>}
        {view === "home" ? <GuestMenuHome {...menuProps} items={items} onExplore={() => navigate("menu")}/> :
          <GuestMenuBrowse {...menuProps} categories={menu.categories} search={search} onSearch={setSearch}
            activeCategory={activeCategory} onCategory={setActiveCategory}/>}
        {error && <p role="alert" className="mb-3 text-[var(--guest-danger)]">{error}</p>}
      </>}
      {initialized && view === "orders" && <section className="mx-auto max-w-xl">
        <div className="mb-6">
          <p className="text-xs font-bold uppercase tracking-widest text-[var(--guest-link)]">{branding.displayName}</p>
          <h1 className="mt-2 text-3xl font-black">My orders</h1>
          <p className="mt-2 text-sm text-[var(--guest-muted)]">Track your order and see when it’s ready to collect.</p>
        </div>
        {session ? <div className="rounded-[var(--guest-radius)] border bg-[var(--guest-surface)] p-5">
          <p className="text-sm font-semibold text-[var(--guest-muted)]">{paid ? "Pickup number" : "Online payment"}</p>
          <h2 className="mt-1 text-3xl font-extrabold" aria-live="polite">{paid ? "#" + tracking?.pickupNumber : busy ? "Opening checkout…" : awaitingConfirmation ? "Checking payment" : "Complete your payment"}</h2>
          {paid && <p className="mt-2" role="status">{collected ? "Order collected" : allReady ? "Ready to collect at the counter" : ready ? "Some items are ready to collect" : "Your order is being prepared"}</p>}
          {paid && !collected && <p className="mt-2 text-sm">Show this screen at the pickup counter.</p>}
          {trackingError && <p className="mt-2 text-sm" role="status">{trackingError}</p>}
          {tracking && <>
            <ul className="mt-4 divide-y divide-[var(--guest-border)]">
              {tracking.items.map(item => <li key={item.id} className="flex items-center justify-between gap-3 py-3">
                <span>{item.quantity} × {item.name}</span>
                <span className="text-sm font-semibold">{paid ? item.status === "PREPARING" ? "Preparing · " + item.prepMinutes + " min estimated prep" : pickupStatus[item.status] : pickupMoney(item.unitPricePaise * item.quantity)}</span>
              </li>)}
            </ul>
            <p className="mt-4 font-bold">Total {pickupMoney(tracking.amountPaise)}</p>
          </>}
          {!paid && !awaitingConfirmation && !menu && menuError && <p role="status" className="mt-3">{menuError}</p>}
          {!paid && !awaitingConfirmation && <button type="button" className={primary + " mt-4"} disabled={busy || !menu} onClick={() => void pay()}>
            {busy ? "Opening checkout…" : "Continue to payment"}
          </button>}
          {awaitingConfirmation && <p className="mt-3 text-sm">Keep this page open. Your pickup number appears after payment confirmation.</p>}
          {collected && <button type="button" className={primary + " mt-4"} onClick={() => {save(null); setTracking(null); setCart({}); navigate("menu");}}>Start a new order</button>}
          {error && <p role="alert" className="mt-3 text-[var(--guest-danger)]">{error}</p>}
        </div> : <div className="rounded-[var(--guest-radius)] border bg-[var(--guest-surface)] p-8 text-center">
          <p>No orders found yet.</p>
          <button type="button" className="mt-4 font-bold text-[var(--guest-link)]" onClick={() => navigate("menu")}>Explore the menu</button>
        </div>}
      </section>}
      {initialized && view === "account" && <section className="mx-auto max-w-xl">
        <p className="text-xs font-bold uppercase tracking-widest text-[var(--guest-link)]">{branding.displayName}</p>
        <h1 className="mt-2 text-3xl font-black">My account</h1>
        <div className="mt-5 rounded-[var(--guest-radius)] border bg-[var(--guest-surface)] p-5">
          <h2 className="font-bold">Guest checkout</h2>
          <p className="mt-2 text-sm text-[var(--guest-muted)]">You can order without signing in. Track your current order on this device.</p>
          <button type="button" className={primary + " mt-4"} onClick={() => navigate("orders")}>View my orders</button>
        </div>
      </section>}
    </div>
    {view === "menu" && menu && <GuestMenuCategories categories={menu.categories} items={items} activeCategory={activeCategory}
      open={categoryOpen} onOpen={() => setCategoryOpen(true)} onClose={() => setCategoryOpen(false)} onSelect={chooseCategory}/>}
    {initialized && (menu || session) && <GuestBottomNav selfService active={view} onNavigate={navigate}/>}
    {browsing && !session && count > 0 && <div className="fixed inset-x-0 bottom-[72px] z-40 border-t border-[var(--guest-border)] bg-[var(--guest-surface)] p-4 shadow-lg">
      <div className="mx-auto flex max-w-3xl items-center justify-between gap-3">
        <div><div className="text-xs font-bold">{count} {count === 1 ? "item" : "items"} in your cart</div>
          <div className="mt-1 text-sm font-bold">{pickupMoney(total)}</div></div>
        <button type="button" onClick={() => setShowCart(true)} className="inline-flex items-center gap-2 rounded-full bg-[var(--guest-accent)] px-6 py-3 text-sm font-bold text-[var(--guest-accent-text)]"><ShoppingBag size={15}/> View cart</button>
      </div>
    </div>}
    {selectedDish && <GuestDishDetails item={selectedDish} quantity={cart[selectedDish.id] ?? 0} readOnly={!!session}
      onChange={delta => change(selectedDish.id, delta)} onClose={() => setDishId(null)}/>}
    {showCart && !session && <div className="fixed inset-0 z-50 flex items-end justify-center bg-[var(--guest-overlay)] sm:items-center sm:p-4" onClick={() => setShowCart(false)}>
      <section role="dialog" aria-modal="true" aria-label="Your cart" className="max-h-[85dvh] w-full max-w-lg overflow-y-auto rounded-t-2xl bg-[var(--guest-surface)] p-5 sm:rounded-[var(--guest-radius)]" onClick={event => event.stopPropagation()}>
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold">Your order</h2>
          <button type="button" aria-label="Close cart" onClick={() => setShowCart(false)}><X size={20}/></button>
        </div>
        {!count && <p className="mt-4 text-sm text-[var(--guest-muted)]">Your cart is empty.</p>}
        <ul className="my-5 divide-y divide-[var(--guest-border)]">
          {cartItems.map(item => <li key={item.id} className="flex items-start justify-between gap-3 py-4">
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold">{item.name}</p>
              <p className="mt-1 text-xs text-[var(--guest-muted)]">{pickupMoney(Math.round(item.price * 100))} each</p>
              <button type="button" onClick={() => change(item.id, -cart[item.id])} aria-label={`Remove ${item.name} from cart`}
                className="mt-2 text-xs font-semibold text-[var(--guest-danger)] underline underline-offset-2">Remove</button>
            </div>
            <div className="flex shrink-0 flex-col items-end gap-2">
              <strong className="text-sm">{pickupMoney(Math.round(item.price * 100) * cart[item.id])}</strong>
              <div className="flex items-center gap-3 rounded-lg border border-[var(--guest-accent)] px-2 py-1.5 text-[var(--guest-primary-link)]">
                <button type="button" aria-label={`Decrease ${item.name} quantity`} onClick={() => change(item.id, -1)} className="grid h-7 w-7 place-items-center"><Minus size={16}/></button>
                <span className="min-w-4 text-center text-sm font-bold">{cart[item.id]}</span>
                <button type="button" aria-label={`Increase ${item.name} quantity`} onClick={() => change(item.id, 1)}
                  disabled={cart[item.id] >= 20 || item.available === false} className="grid h-7 w-7 place-items-center disabled:opacity-40"><Plus size={16}/></button>
              </div>
            </div>
          </li>)}
        </ul>
        <div className="flex justify-between border-t border-[var(--guest-border)] pt-4 text-sm font-bold"><span>Item total</span><span>{pickupMoney(total)}</span></div>
        <button type="button" onClick={() => void pay()} disabled={!count || busy || cartItems.some(item => item.available === false)}
          className={primary + " mt-5 w-full"}>Pay and order · {pickupMoney(total)}</button>
      </section>
    </div>}
  </main>;
}
