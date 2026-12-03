"use client";

import {useParams} from "next/navigation";
import {useEffect, useRef, useState} from "react";
import {ArrowRight, BellRing, CheckCircle2, ChefHat, CreditCard, Minus, Plus, ReceiptText, ShoppingBag, Utensils, X} from "lucide-react";
import {GuestPageHeader} from "@/components/guest-branding";
import GuestBottomNav from "@/components/guest-bottom-nav";
import PickupGuestGuide from "@/components/pickup-guest-guide";
import PickupPayment, {pickupPaymentNames, type PickupPaymentMethod} from "@/components/pickup-payment";
import type {GuestDish} from "@/components/guest-dish-card";
import {GuestDishDetails, GuestMenuBrowse, GuestMenuCategories, GuestMenuHome, type GuestMenuCategory} from "@/components/guest-menu-views";
import {guestViewFromUrl, type GuestView} from "@/lib/guest-routes";
import {brandStyle, resolveBranding, validColor, type Branding} from "@/lib/guest-branding";
import {PickupError, pickupMoney, pickupRequest, pickupStatus, type PickupOrder} from "@/lib/pickup";
import {findUpiApps, razorpayLoader, type CustomUpiCheckout, type UpiApp, type UpiAppCode} from "@/lib/pickup-upi";

type Menu = {restaurantName: string; branchName: string; branding?: Branding; categories: GuestMenuCategory[]};
type Choice = {itemId: string; quantity: number};
type Checkout = {keyId: string; gatewayOrderId: string; amountPaise: number; paid: boolean};
type Session = {token: string; items: Choice[]};
type SavedOrders = {session: Session | null; previous: string[]};
const orderToken = /^[a-f0-9]{64}$/;
type PickupView = GuestView | "payment";
type RazorpayOptions = {
  key: string; order_id: string; amount: number; currency: "INR"; name: string;
  config: {display: {
    blocks: {selected: {name: string; instruments: {method: PickupPaymentMethod}[]}};
    sequence: ["block.selected"]; preferences: {show_default_blocks: false};
  }};
  theme: {color: string};
  handler: (result: {razorpay_payment_id: string}) => void; modal: {ondismiss: () => void};
};
const primary = "rounded-xl bg-[var(--guest-accent)] px-5 py-3 font-bold text-[var(--guest-accent-text)] disabled:opacity-50";

const loadCheckout = razorpayLoader<new (options: RazorpayOptions) => {open(): void}>("checkout.js");
const loadCustomCheckout = razorpayLoader<new (options: {key: string}) => CustomUpiCheckout>("razorpay.js");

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
  const [previous, setPrevious] = useState<string[]>([]);
  const [previousOrders, setPreviousOrders] = useState<Record<string, PickupOrder>>({});
  const [historyError, setHistoryError] = useState(false);
  const [tracking, setTracking] = useState<PickupOrder | null>(null);
  const [initialized, setInitialized] = useState(false);
  const [busy, setBusy] = useState(false);
  const [awaitingConfirmation, setAwaitingConfirmation] = useState(false);
  const [error, setError] = useState("");
  const [trackingError, setTrackingError] = useState("");
  const [requestedView, setView] = useState<PickupView>("menu");
  const [paymentMethod, setPaymentMethod] = useState<PickupPaymentMethod>("upi");
  const [checkoutTotal, setCheckoutTotal] = useState<number | null>(null);
  const view = requestedView === "payment" && tracking?.paidAt ? "orders" : requestedView;
  const [activeCategory, setActiveCategory] = useState("all");
  const [search, setSearch] = useState("");
  const [categoryOpen, setCategoryOpen] = useState(false);
  const [showCart, setShowCart] = useState(false);
  const [dishId, setDishId] = useState<string | null>(null);
  const [upiApps, setUpiApps] = useState<UpiApp[] | null>(null);
  const [launchingApp, setLaunchingApp] = useState("");
  const upiCheckout = useRef<{checkout: Checkout; token: string; create: Awaited<ReturnType<typeof loadCustomCheckout>>} | null>(null);
  const upiAttempt = useRef<CustomUpiCheckout | null>(null);
  const lock = useRef(false);
  const paymentReturn = useRef(false);
  const sessionToken = useRef<string | null>(null);

  useEffect(() => {
    try {
      const stored: Session | SavedOrders | null = JSON.parse(localStorage.getItem(storageKey) ?? "null");
      const current = stored && "session" in stored ? stored.session : stored;
      const prior = stored && "previous" in stored && Array.isArray(stored.previous)
        ? [...new Set(stored.previous.filter(value => typeof value === "string" && orderToken.test(value) && value !== current?.token))]
        : [];
      const valid = current && orderToken.test(current.token) && Array.isArray(current.items) ? current : null;
      sessionToken.current = valid?.token ?? null;
      setSession(valid);
      setPrevious(prior);
      if ((valid || prior.length) && !new URLSearchParams(window.location.search).has("view")) setView("orders");
    } catch { /* Current session is still usable without storage. */ }
    setInitialized(true);
    const abort = new AbortController();
    pickupRequest<Menu>(path + "/menu", {signal: abort.signal}).then(setMenu)
      .catch(e => { if (!abort.signal.aborted) setMenuError(e.message); });
    return () => abort.abort();
  }, [path, storageKey]);

  useEffect(() => {
    function syncView() {
      const requested = new URLSearchParams(window.location.search).get("view");
      setView(requested === "payment" ? "payment" : !requested || requested === "service" ? "menu" : guestViewFromUrl(window.location.search));
      setCategoryOpen(false);
      setShowCart(false);
      setDishId(null);
    }
    if (window.location.search || window.location.hash) syncView();
    window.addEventListener("popstate", syncView);
    return () => window.removeEventListener("popstate", syncView);
  }, []);

  function navigate(page: PickupView) {
    const target = page === "service" ? "menu" : page;
    setView(target);
    setCategoryOpen(false);
    setShowCart(false);
    setDishId(null);
    if (target === "menu") setActiveCategory("all");
    const url = window.location.pathname + (target === "menu" ? "" : "?view=" + target);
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
        if (!abort.signal.aborted && sessionToken.current === token) {
          setTracking(current => current?.paidAt && !order.paidAt ? current : order);
          setTrackingError("");
          if (order.paidAt) {
            setAwaitingConfirmation(false);
            if (upiAttempt.current) {
              upiAttempt.current = null;
              setLaunchingApp("");
              lock.current = false;
              setBusy(false);
            }
          }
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

  useEffect(() => {
    if (view !== "orders" || !previous.length) return;
    const abort = new AbortController();
    const finished = new Set<string>();
    let timer: number | undefined;
    async function pollPrevious() {
      let failed = false;
      const updates: Record<string, PickupOrder> = {};
      for (const priorToken of previous) {
        if (abort.signal.aborted) return;
        if (finished.has(priorToken)) continue;
        try {
          const order = await pickupRequest<PickupOrder>(path + "/tracking", {
            headers: {"X-Pickup-Token": priorToken}, signal: abort.signal,
          });
          updates[priorToken] = order;
          if (order.items.every(item => item.status === "COLLECTED")) finished.add(priorToken);
        } catch {
          failed = true;
        }
      }
      if (abort.signal.aborted) return;
      setPreviousOrders(current => ({...current, ...updates}));
      setHistoryError(failed);
      if (finished.size < previous.length) timer = window.setTimeout(pollPrevious, document.hidden ? 20000 : 5000);
    }
    void pollPrevious();
    return () => { abort.abort(); window.clearTimeout(timer); };
  }, [view, previous, path]);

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

  function save(next: Session | null, prior = previous) {
    sessionToken.current = next?.token ?? null;
    setSession(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify({session: next, previous: prior}));
    } catch { /* Checkout remains available in this tab. */ }
  }

  function releasePayment() {
    lock.current = false;
    setBusy(false);
  }

  function verifyPayment(token: string, paymentId?: string) {
    if (sessionToken.current !== token) return;
    setAwaitingConfirmation(true);
    navigate("orders");
    releasePayment();
    if (!paymentId) return;
    void pickupRequest<PickupOrder>(path + "/verify?paymentId=" + encodeURIComponent(paymentId), {
      method: "POST", headers: {"X-Pickup-Token": token},
    }).then(order => {
      if (order.paidAt && sessionToken.current === token) { setTracking(order); setAwaitingConfirmation(false); }
    }).catch(() => { /* The gateway webhook and tracking can still complete checkout. */ });
  }

  async function preparePayment() {
    const next = session ?? {
      token: Array.from(crypto.getRandomValues(new Uint8Array(32)), byte => byte.toString(16).padStart(2, "0")).join(""),
      items: Object.entries(cart).filter(([, quantity]) => quantity > 0).map(([itemId, quantity]) => ({itemId, quantity})),
    };
    if (!next.items.length) return null;
    save(next);
    try {
      const checkout = await pickupRequest<Checkout>(path + "/checkout", {
        method: "POST",
        headers: {"Content-Type": "application/json", "X-Pickup-Token": next.token},
        body: JSON.stringify({items: next.items}),
      });
      if (checkout.paid) {
        verifyPayment(next.token);
        return null;
      }
      setCheckoutTotal(checkout.amountPaise);
      return {checkout, token: next.token};
    } catch (e) {
      if (e instanceof PickupError && e.status === 409 && !session) {
        save(null);
        setCheckoutTotal(null);
        navigate("menu");
      }
      throw e;
    }
  }

  async function pay(useStandardUpi = false) {
    if (lock.current || awaitingConfirmation || tracking?.paidAt || !menu) return;
    lock.current = true;
    setBusy(true);
    setError("");
    try {
      const prepared = await preparePayment();
      if (!prepared) { releasePayment(); return; }
      const {checkout, token} = prepared;
      if (paymentMethod === "upi" && !useStandardUpi) {
        upiCheckout.current = null;
        try {
          const create = await loadCustomCheckout();
          const supported = await findUpiApps(new create({key: checkout.keyId}));
          upiCheckout.current = {checkout, token, create};
          setUpiApps(supported);
        } catch {
          setUpiApps([]);
        } finally {
          releasePayment();
        }
        return;
      }
      const Razorpay = await loadCheckout();
      paymentReturn.current = false;
      new Razorpay({
        key: checkout.keyId, order_id: checkout.gatewayOrderId, amount: checkout.amountPaise,
        currency: "INR", name: menu.restaurantName,
        theme: {color: validColor(branding.primaryColor, "#213D32")},
        config: {display: {
          blocks: {selected: {name: pickupPaymentNames[paymentMethod], instruments: [{method: paymentMethod}]}},
          sequence: ["block.selected"],
          preferences: {show_default_blocks: false},
        }},
        handler: result => {
          paymentReturn.current = true;
          verifyPayment(token, result.razorpay_payment_id);
        },
        modal: {ondismiss: () => { if (sessionToken.current === token && !paymentReturn.current) releasePayment(); }},
      }).open();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to open checkout.");
      releasePayment();
    }
  }

  function launchUpi(code: UpiAppCode) {
    const prepared = upiCheckout.current;
    const app = upiApps?.find(option => option.code === code);
    if (!prepared || !app || prepared.token !== token || lock.current || awaitingConfirmation || tracking?.paidAt) return;
    const {checkout, token: attemptToken, create} = prepared;
    lock.current = true;
    setBusy(true);
    setError("");
    setLaunchingApp(code === "any" ? "your UPI app" : app.name);
    try {
      const attempt = new create({key: checkout.keyId});
      upiAttempt.current = attempt;
      const fail = (message: string) => {
        if (upiAttempt.current !== attempt) return;
        upiAttempt.current = null;
        setLaunchingApp("");
        setError(message);
        releasePayment();
      };
      attempt.on("payment.success", result => {
        if (upiAttempt.current !== attempt) return;
        upiAttempt.current = null;
        setLaunchingApp("");
        verifyPayment(attemptToken, result?.razorpay_payment_id);
      });
      attempt.on("payment.error", () => fail("UPI payment did not complete. Try another app or use more UPI options."));
      attempt.on("payment.failed", () => fail("UPI payment did not complete. Try another app or use more UPI options."));
      attempt.on("payment.cancel", () => fail("Payment attempt cancelled. You can try again."));
      // Launch directly from the app button's click so the browser permits switching apps.
      attempt.createPayment({order_id: checkout.gatewayOrderId, amount: checkout.amountPaise, currency: "INR", method: "upi"}, {app: code});
    } catch {
      upiAttempt.current = null;
      setLaunchingApp("");
      setError("Could not open your UPI app. Try more UPI options.");
      releasePayment();
    }
  }

  const paid = !!tracking?.paidAt;
  function startNewOrder() {
    if (!session || !tracking?.paidAt) return;
    const prior = [session.token, ...previous];
    setPrevious(prior);
    setPreviousOrders(current => ({...current, [session.token]: tracking}));
    save(null, prior);
    setTracking(null);
    setTrackingError("");
    setError("");
    setAwaitingConfirmation(false);
    setCheckoutTotal(null);
    setUpiApps(null);
    setLaunchingApp("");
    upiCheckout.current = null;
    upiAttempt.current = null;
    setCart({});
    releasePayment();
    navigate("menu");
  }
  const ready = tracking?.items.some(item => item.status === "READY");
  const allReady = tracking?.items.every(item => item.status !== "PREPARING");
  const hasDishes = items.length > 0;
  const orderState = collected ? "Order collected" : allReady ? "Ready to collect" : ready ? "Some items are ready" : "Preparing your order";
  const PickupStateIcon = collected ? CheckCircle2 : ready ? BellRing : ChefHat;
  const paymentItems = tracking ? tracking.items.map(item => ({
    id: item.id, name: item.name, quantity: item.quantity, total: item.quantity * item.unitPricePaise,
  })) : cartItems.map(item => ({
    id: item.id, name: item.name, quantity: cart[item.id], total: cart[item.id] * Math.round(item.price * 100),
  }));
  const menuProps = {
    branding, locationLabel: menu?.branchName, cart,
    onOpen: (item: GuestDish) => setDishId(item.id), onChange: change,
    selfService: true, readOnly: !!session,
  };
  return <main className="guest-theme min-h-screen pb-[calc(11rem+env(safe-area-inset-bottom))]" style={brandStyle(branding)}>
    <GuestPageHeader branding={branding} tableName={menu?.branchName}/>
    <div className="mx-auto max-w-3xl px-4 py-5 sm:px-8 sm:py-8">
      {!initialized && <p role="status">Loading restaurant…</p>}
      {initialized && browsing && !menu && <div className="panel py-12 text-center text-sm text-[var(--guest-muted)]">
        <p role={menuError ? "alert" : "status"}>{menuError || "Loading restaurant menu…"}</p>
      </div>}
      {initialized && menu && browsing && <>
        {view === "menu" && !session && <PickupGuestGuide branding={branding} onTrack={() => navigate("orders")}/>}
        {(session || previous.length > 0) && <button type="button" onClick={() => navigate("orders")}
          className="mb-5 flex min-h-14 w-full items-center gap-3 rounded-[var(--guest-radius)] border bg-[var(--guest-tint)] px-4 py-3 text-left font-bold text-[var(--guest-link)]">
          <ReceiptText size={20} aria-hidden/>
          <span className="flex-1">{session ? !paid ? "Finish paying for your order" : "Track order #" + tracking?.pickupNumber : "Track your orders"}</span>
          <ArrowRight size={17} aria-hidden/>
        </button>}
        {paid && <button type="button" className={primary + " mb-5"} onClick={startNewOrder}>Start a new order</button>}
        {view === "home" ? <GuestMenuHome {...menuProps} items={items} onExplore={() => navigate("menu")}/> : <>
          <h2 className="mb-3 text-xl font-extrabold">Menu</h2>
          {hasDishes ? <GuestMenuBrowse {...menuProps} categories={menu.categories} search={search} onSearch={setSearch}
            activeCategory={activeCategory} onCategory={setActiveCategory} showHero={false}/> :
            <div className="rounded-[var(--guest-radius)] border bg-[var(--guest-surface)] px-5 py-9 text-center">
              <div className="mx-auto mb-3 grid size-11 place-items-center rounded-xl bg-[var(--guest-tint)] text-[var(--guest-link)]"><Utensils size={20} aria-hidden/></div>
              <h3 className="font-bold">No dishes are listed right now</h3>
              <p className="mx-auto mt-1 max-w-xs text-sm text-[var(--guest-muted)]">Ask the restaurant team what’s available.</p>
            </div>}
        </>}
        {error && <p role="alert" className="mb-3 text-[var(--guest-danger)]">{error}</p>}
      </>}
      {initialized && view === "payment" && <PickupPayment items={paymentItems}
        total={tracking?.amountPaise ?? checkoutTotal ?? (count > 0 ? total : null)}
        method={paymentMethod} onMethod={setPaymentMethod} busy={busy}
        canPay={!!menu && (!!session || (count > 0 && !cartItems.some(item => item.available === false)))}
        error={error || menuError} onBack={() => {
          navigate(session ? "orders" : "menu");
          if (!session && count > 0) setShowCart(true);
        }} onContinue={() => void pay()} upiApps={upiApps} launchingApp={launchingApp}
        onUpiApp={launchUpi} onUpiFallback={() => void pay(true)} onCancelUpi={() => {
          const attempt = upiAttempt.current;
          upiAttempt.current = null;
          try { attempt?.emit("payment.cancel"); } finally {
            setLaunchingApp("");
            releasePayment();
          }
        }}/> }
      {initialized && view === "orders" && <section className="mx-auto max-w-xl">
        <h1 className="mb-5 text-3xl font-black">My orders</h1>
        {session ? <div className="overflow-hidden rounded-[var(--guest-radius)] border bg-[var(--guest-surface)] shadow-sm">
          {paid ? <div className="bg-[var(--guest-primary)] px-5 py-6 text-center text-[var(--guest-primary-text)]" aria-live="polite">
            <p className="text-sm font-semibold">Pickup number</p>
            <h2 className="mt-1 text-5xl font-black tabular-nums tracking-tight sm:text-6xl">#{tracking?.pickupNumber}</h2>
            <p className="mx-auto mt-4 inline-flex min-h-9 items-center gap-2 rounded-full bg-[var(--guest-surface)] px-4 py-1.5 text-sm font-bold text-[var(--guest-link)]">
              <PickupStateIcon size={16} aria-hidden/> {orderState}
            </p>
            {!collected && <p className="mt-3 text-sm opacity-90">{ready ? "Show this number at the pickup counter." : "Take a seat and check back here for updates."}</p>}
          </div> : <header className="flex items-center gap-3 border-b border-[var(--guest-border)] bg-[var(--guest-tint)] p-5">
            <div className="grid size-10 shrink-0 place-items-center rounded-lg bg-[var(--guest-surface)] text-[var(--guest-link)]"><CreditCard size={19} aria-hidden/></div>
            <h2 className="text-xl font-extrabold" aria-live="polite">{busy ? "Opening checkout…" : awaitingConfirmation ? "Confirming payment" : "Complete your payment"}</h2>
          </header>}
          <div className="p-5">
          {trackingError && <p className="mt-2 text-sm" role="status">{trackingError}</p>}
          {tracking && <>
            <h3 className="text-sm font-bold">Order items</h3>
            <ul className="mt-2 divide-y divide-[var(--guest-border)]">
              {tracking.items.map(item => <li key={item.id} className="flex items-center justify-between gap-3 py-3">
                <span>{item.quantity} × {item.name}</span>
                <span className="max-w-[55%] text-right text-xs font-semibold text-[var(--guest-muted)] sm:text-sm">{paid ? item.status === "PREPARING" ? "Preparing · " + item.prepMinutes + " min estimated prep" : pickupStatus[item.status] : pickupMoney(item.unitPricePaise * item.quantity)}</span>
              </li>)}
            </ul>
            <p className="mt-4 font-bold">Total {pickupMoney(tracking.amountPaise)}</p>
          </>}
          {!paid && !awaitingConfirmation && !menu && menuError && <p role="status" className="mt-3">{menuError}</p>}
          {!paid && !awaitingConfirmation && <button type="button" className={primary + " mt-4"} disabled={busy || !menu} onClick={() => navigate("payment")}>
            {busy ? "Opening checkout…" : "Continue to payment"}
          </button>}
          {awaitingConfirmation && <p className="mt-3 text-sm">Keep this page open. Your pickup number appears after payment confirmation.</p>}
          {paid && <button type="button" className={primary + " mt-4"} onClick={startNewOrder}>Start a new order</button>}
          {error && <p role="alert" className="mt-3 text-[var(--guest-danger)]">{error}</p>}
          </div>
        </div> : previous.length > 0 ? <button type="button" className={primary} onClick={() => navigate("menu")}>Browse menu</button> : <div className="rounded-[var(--guest-radius)] border bg-[var(--guest-surface)] p-8 text-center">
          <div className="mx-auto mb-4 grid size-12 place-items-center rounded-xl bg-[var(--guest-tint)] text-[var(--guest-link)]"><ReceiptText size={22} aria-hidden/></div>
          <h2 className="font-bold">No current order</h2>
          <p className="mx-auto mt-2 max-w-xs text-sm text-[var(--guest-muted)]">After you pay, your pickup number and kitchen updates will appear here.</p>
          <button type="button" className={primary + " mt-5"} onClick={() => navigate("menu")}>Browse menu</button>
        </div>}
        {previous.length > 0 && <section className="mt-6 space-y-3" aria-labelledby="earlier-pickups">
          <h2 id="earlier-pickups" className="text-lg font-extrabold">Earlier orders</h2>
          {historyError && <p role="status" className="text-sm text-[var(--guest-muted)]">Some pickup updates are temporarily unavailable. Reconnecting…</p>}
          {!historyError && previous.some(priorToken => !previousOrders[priorToken]) && <p role="status" className="text-sm text-[var(--guest-muted)]">Loading earlier orders…</p>}
          {previous.map(priorToken => {
            const order = previousOrders[priorToken];
            if (!order?.paidAt) return null;
            const status = order.items.every(item => item.status === "COLLECTED") ? "Order collected"
              : order.items.every(item => item.status !== "PREPARING") ? "Ready to collect"
              : order.items.some(item => item.status === "READY") ? "Some items are ready" : "Preparing your order";
            return <article key={order.id} className="rounded-[var(--guest-radius)] border bg-[var(--guest-surface)] p-4">
              <h3 className="text-lg font-extrabold">Pickup #{order.pickupNumber}</h3>
              <p className="mt-1 text-sm font-semibold text-[var(--guest-link)]">{status}</p>
              <ul className="mt-2 divide-y divide-[var(--guest-border)] border-t border-[var(--guest-border)]">
                {order.items.map(item => <li key={item.id} className="flex justify-between gap-3 py-2 text-sm">
                  <span>{item.quantity} × {item.name}</span>
                  <span className="shrink-0 text-[var(--guest-muted)]">{pickupStatus[item.status]}</span>
                </li>)}
              </ul>
              <p className="mt-2 text-sm font-bold">Total {pickupMoney(order.amountPaise)}</p>
            </article>;
          })}
        </section>}
      </section>}
      {initialized && view === "account" && <section className="mx-auto max-w-xl">
        <p className="text-xs font-bold uppercase tracking-widest text-[var(--guest-link)]">{branding.displayName}</p>
        <h1 className="mt-2 text-3xl font-black">My account</h1>
        <div className="mt-5 rounded-[var(--guest-radius)] border bg-[var(--guest-surface)] p-5">
          <h2 className="font-bold">Guest checkout</h2>
          <p className="mt-2 text-sm text-[var(--guest-muted)]">You can order without signing in. Track your orders on this device.</p>
          <button type="button" className={primary + " mt-4"} onClick={() => navigate("orders")}>View my orders</button>
        </div>
      </section>}
    </div>
    {view === "menu" && menu && menu.categories.filter(category => category.items.length > 0).length > 4 && <GuestMenuCategories categories={menu.categories} items={items} activeCategory={activeCategory}
      open={categoryOpen} onOpen={() => setCategoryOpen(true)} onClose={() => setCategoryOpen(false)} onSelect={chooseCategory}/>}
    {initialized && view !== "payment" && (menu || session || previous.length > 0) && <GuestBottomNav selfService active={view} onNavigate={navigate}/>}
    {browsing && !session && count > 0 && <div className="fixed inset-x-0 bottom-[calc(70px+env(safe-area-inset-bottom))] z-40 px-3 pb-2">
      <button type="button" onClick={() => setShowCart(true)}
        className="mx-auto flex min-h-14 w-full max-w-lg items-center gap-3 rounded-xl bg-[var(--guest-accent)] px-4 py-3 text-left text-[var(--guest-accent-text)] shadow-lg">
        <ShoppingBag size={19} aria-hidden/>
        <span className="grow"><span className="block font-extrabold">View cart</span>
          <span className="block text-xs opacity-90">{count} {count === 1 ? "item" : "items"}</span></span>
        <strong className="text-base tabular-nums">{pickupMoney(total)}</strong>
        <ArrowRight size={17} aria-hidden/>
      </button>
    </div>}
    {selectedDish && <GuestDishDetails item={selectedDish} quantity={cart[selectedDish.id] ?? 0} readOnly={!!session}
      onChange={delta => change(selectedDish.id, delta)} onClose={() => setDishId(null)}/>}
    {showCart && !session && <div className="fixed inset-0 z-50 flex items-end justify-center bg-[var(--guest-overlay)] sm:items-center sm:p-4" onClick={() => setShowCart(false)}>
      <section role="dialog" aria-modal="true" aria-label="Your cart" className="max-h-[85dvh] w-full max-w-lg overflow-y-auto rounded-t-2xl bg-[var(--guest-surface)] p-5 sm:rounded-[var(--guest-radius)]" onClick={event => event.stopPropagation()}>
        <div className="flex items-center justify-between">
          <div><h2 className="text-xl font-bold">Your cart</h2><p className="mt-1 text-sm text-[var(--guest-muted)]">Pay online to send your order to the kitchen.</p></div>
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
        <button type="button" onClick={() => {setError(""); navigate("payment");}} disabled={!count || busy || cartItems.some(item => item.available === false)}
          className={primary + " mt-5 w-full"}><CreditCard aria-hidden size={17} className="mr-2 inline"/> Continue to payment · {pickupMoney(total)}</button>
      </section>
    </div>}
  </main>;
}
