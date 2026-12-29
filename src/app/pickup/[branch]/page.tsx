"use client";

import {useParams} from "next/navigation";
import {useEffect, useRef, useState, type MouseEvent} from "react";
import {ArrowRight, CreditCard, LoaderCircle, ReceiptText, ShoppingBag, Utensils} from "lucide-react";
import {GuestPageHeader} from "@/components/guest-branding";
import VerifiedGuestHistory, {useVerifiedGuestSession} from "@/components/verified-guest-history";
import GuestBottomNav from "@/components/guest-bottom-nav";
import {GuestPageTitle,GuestProfile} from "@/components/guest-profile";
import GuestOrderLink from "@/components/guest-order-link";
import PickupOrderTracking, {pickupTrackingLabel} from "@/components/pickup-order-tracking";
import {GuestCart} from "@/components/guest-cart";
import GuestMenuRetry from "@/components/guest-menu-retry";
import {useGuestMenu} from "@/lib/use-guest-menu";
import {guestCartTotalPaise, retainPublishedDishes} from "@/lib/guest-menu";
import PickupPayment, {GuestContactFields, PickupContactForm, pickupPaymentNames, type PickupContact, type PickupPaymentMethod, type UpiState} from "@/components/pickup-payment";
import type {GuestDish} from "@/components/guest-dish-card";
import {GuestDishDetails, GuestMenuBrowse, GuestMenuCategories, GuestMenuHome, type GuestMenuCategory} from "@/components/guest-menu-views";
import {readGuestDraft} from "@/lib/guest-cart-draft";
import {guestViewFromUrl, trackingOrderFromUrl, type GuestView} from "@/lib/guest-routes";
import {brandStyle, resolveBranding, validColor, type Branding} from "@/lib/guest-branding";
import {PickupError, pickupApi, pickupIsCollected, pickupMoney, pickupRequest, pickupTrackingRequest, type PickupOrder, type PickupQuote} from "@/lib/pickup";
import {gstOnTop} from "@/lib/gst";
import {razorpayLoader, supportedUpiApps, type CustomUpiCheckout, type UpiAppCode} from "@/lib/pickup-upi";

type Menu = {restaurantName: string; branchName: string; branding?: Branding; categories: GuestMenuCategory[]; gstExtraRate?: number | null};
type Choice = {itemId: string; quantity: number};
type Checkout = {keyId: string; gatewayOrderId: string; amountPaise: number; paid: boolean};
type Session = {token: string; items: Choice[]; notes?: string; confirmationPending?: boolean; quote?: PickupQuote};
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

const loadCheckout = razorpayLoader<new (options: RazorpayOptions) => {
  on(event: "payment.failed", callback: () => void): void;
  open(): void;
}>("checkout.js");
const loadCustomCheckout = razorpayLoader<new (options: {key: string}) => CustomUpiCheckout>("razorpay.js");
type PreparedPayment = {checkout: Checkout; token: string};
type PreparedUpi = PreparedPayment & {
  create: Awaited<ReturnType<typeof loadCustomCheckout>>;
  supportedApps: readonly unknown[];
};

export default function PickupPage() {
  const {branch} = useParams<{branch: string}>();
  return <PickupGuest key={branch} branch={branch} />;
}

function PickupGuest({branch}: {branch: string}) {
  const path = "/public/pickup/" + encodeURIComponent(branch);
  const historyEndpoint = pickupApi + "/api/v1" + path + "/customer";
  const historyAuth = useVerifiedGuestSession(historyEndpoint);
  const storageKey = "orvilo_pickup_" + branch;
  const cartKey = "orvilo_pickup_cart_" + branch;
  const profileKey = "orvilo_pickup_profile_" + branch;
  const {menu, issue: menuIssue, refresh: refreshMenu} = useGuestMenu<Menu>(pickupApi + "/api/v1" + path + "/menu");
  const [cart, setCart] = useState<Record<string, number>>({});
  const [session, setSession] = useState<Session | null>(null);
  const [previous, setPrevious] = useState<string[]>([]);
  const [previousOrders, setPreviousOrders] = useState<Record<string, PickupOrder | null>>({});
  const [historyError, setHistoryError] = useState(false);
  const [tracking, setTracking] = useState<PickupOrder | null>(null);
  const [initialized, setInitialized] = useState(false);
  const [busy, setBusy] = useState(false);
  const [awaitingConfirmation, setAwaitingConfirmation] = useState(false);
  const [error, setError] = useState("");
  const [paymentNotice, setPaymentNotice] = useState("");
  const [trackingError, setTrackingError] = useState("");
  const [checkedTrackingToken, setCheckedTrackingToken] = useState<string | null>(null);
  const [trackingId, setTrackingId] = useState<string | null>(null);
  const [requestedView, setView] = useState<PickupView>("home");
  const [contact, setContact] = useState<PickupContact | null>(null);
  const [editingContact, setEditingContact] = useState(false);
  const [editingProfile, setEditingProfile] = useState(false);
  const [notes, setNotes] = useState("");
  const [couponInput, setCouponInput] = useState("");
  const [pricedCoupon, setPricedCoupon] = useState<{cart: string; quote: PickupQuote} | null>(null);
  const [couponBusy, setCouponBusy] = useState(false);
  const [couponError, setCouponError] = useState("");
  const [checkoutTotal, setCheckoutTotal] = useState<number | null>(null);
  const view = requestedView === "payment" && (tracking?.paidAt || awaitingConfirmation) ? "orders" : requestedView;
  const [activeCategory, setActiveCategory] = useState("all");
  const [search, setSearch] = useState("");
  const [categoryOpen, setCategoryOpen] = useState(false);
  const [showCart, setShowCart] = useState(false);
  const [dishId, setDishId] = useState<string | null>(null);
  const [upiState, setUpiState] = useState<UpiState>("idle");
  const [openingUpi, setOpeningUpi] = useState(false);
  const upiCheckout = useRef<PreparedUpi | null>(null);
  const upiAttempt = useRef<CustomUpiCheckout | null>(null);
  const lock = useRef(false);
  const sessionToken = useRef<string | null>(null);

  useEffect(() => {
    let restoredSession: Session | null = null;
    try {
      const stored: Session | SavedOrders | null = JSON.parse(localStorage.getItem(storageKey) ?? "null");
      const current = stored && "session" in stored ? stored.session : stored;
      const prior = stored && "previous" in stored && Array.isArray(stored.previous)
        ? [...new Set(stored.previous.filter(value => typeof value === "string" && orderToken.test(value) && value !== current?.token))]
        : [];
      const valid = current && orderToken.test(current.token) && Array.isArray(current.items) ? current : null;
      restoredSession = valid;
      sessionToken.current = valid?.token ?? null;
      setSession(valid);
      setAwaitingConfirmation(valid?.confirmationPending === true);
      setPrevious(prior);
      if ((valid || prior.length) && !new URLSearchParams(window.location.search).has("view")) setView("orders");
    } catch { /* Current session is still usable without storage. */ }
    try {
      const saved = JSON.parse(localStorage.getItem(profileKey) ?? "null");
      if (typeof saved?.name === "string" && saved.name.trim() && saved.name.length <= 120 &&
          typeof saved.phone === "string" && /^\+91[6-9]\d{9}$/.test(saved.phone)) setContact(saved);
    } catch { /* Checkout remains available without storage. */ }
    if (restoredSession) {
      setNotes(restoredSession.notes ?? "");
      setCart(Object.fromEntries(restoredSession.items.map(({itemId, quantity}) => [itemId, quantity])));
    } else {
      try {
        const draft = readGuestDraft(sessionStorage.getItem(cartKey), Date.now());
        setCart(draft.cart);
        setNotes(draft.notes);
      } catch { /* Cart remains usable in memory. */ }
    }
    setInitialized(true);
  }, [storageKey, cartKey, profileKey]);

  useEffect(() => {
    if (!initialized || !menu || session) return;
    const dishes = menu.categories.flatMap(category => category.items);
    setCart(current => retainPublishedDishes(current, dishes));
  }, [initialized, menu, session]);

  useEffect(() => {
    if (!initialized) return;
    try {
      if (!session && Object.values(cart).some(quantity => quantity > 0)) {
        sessionStorage.setItem(cartKey, JSON.stringify({cart, notes, updatedAt: Date.now()}));
      } else sessionStorage.removeItem(cartKey);
    } catch { /* Cart remains usable in memory. */ }
  }, [cart, cartKey, initialized, notes, session]);

  useEffect(() => {
    function syncView() {
      const requested = new URLSearchParams(window.location.search).get("view");
      setTrackingId(trackingOrderFromUrl(window.location.search));
      setView(requested === "payment" ? "payment" : requested === "service" ? "menu" : guestViewFromUrl(window.location.search, window.location.hash));
      setCategoryOpen(false);
      setShowCart(false);
      setEditingProfile(false);
      setDishId(null);
    }
    if (window.location.search || window.location.hash) syncView();
    window.addEventListener("popstate", syncView);
    return () => window.removeEventListener("popstate", syncView);
  }, []);

  function navigate(page: PickupView) {
    const target = page === "service" ? "menu" : page;
    setTrackingId(null);
    setView(target);
    setCategoryOpen(false);
    setShowCart(false);
    setEditingProfile(false);
    setDishId(null);
    if (target === "menu") setActiveCategory("all");
    const url = window.location.pathname + (target === "home" ? "" : "?view=" + target);
    window.history.replaceState(window.history.state, "", url);
    window.scrollTo({top: 0, behavior: "instant"});
  }

  function trackingHref(orderId: string) {
    return "/pickup/" + encodeURIComponent(branch) + "?view=tracking&orderId=" + encodeURIComponent(orderId);
  }

  function openTracking(event: MouseEvent<HTMLAnchorElement>, orderId: string) {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    setView("orders");
    setTrackingId(orderId);
    window.history.pushState(window.history.state, "", trackingHref(orderId));
    window.scrollTo({top: 0, behavior: "instant"});
  }

  function orderLink(order: PickupOrder) {
    return <GuestOrderLink key={order.id} href={trackingHref(order.id)} onClick={event => openTracking(event, order.id)}
      number={"Pickup #" + order.pickupNumber} status={pickupTrackingLabel(order)}
      description={[menu?.branchName, pickupMoney(order.amountPaise), order.paidAt ? new Date(order.paidAt).toLocaleDateString("en-IN") : ""].filter(Boolean).join(" · ")}/>;
  }

  const token = session?.token;
  const collected = tracking !== null && pickupIsCollected(tracking);
  useEffect(() => {
    if (!token || collected) return;
    const abort = new AbortController();
    let timer: number | undefined;
    let running = false;
    let nextRecovery = 0;
    async function poll() {
      if (running || abort.signal.aborted) return;
      running = true;
      const request = {headers: {"X-Pickup-Token": token!}, signal: abort.signal};
      try {
        let order = await pickupTrackingRequest(path + "/tracking", request);
        if (!order.paidAt && !lock.current && !document.hidden && Date.now() >= nextRecovery) {
          nextRecovery = Date.now() + 30000;
          try {
            order = await pickupTrackingRequest(path + "/verify", {...request, method: "POST"});
          } catch { /* Keep showing the last known order and continue polling. */ }
        }
        if (!abort.signal.aborted && sessionToken.current === token) {
          setCheckedTrackingToken(token!);
          setTracking(current => current?.paidAt && !order.paidAt ? current : order);
          setTrackingError("");
          if (order.paidAt) {
            setAwaitingConfirmation(false);
            setPaymentNotice("");
            if (upiAttempt.current) {
              upiAttempt.current = null;
              setOpeningUpi(false);
              lock.current = false;
              setBusy(false);
            }
          }
        }
      } catch (e) {
        if (!abort.signal.aborted && sessionToken.current === token) {
          if (e instanceof PickupError && e.status === 404) {
            setCheckedTrackingToken(token!);
            setTrackingError("");
          } else {
            setTrackingError("Tracking is temporarily unavailable. Reconnecting…");
          }
        }
      } finally {
        running = false;
        if (!abort.signal.aborted) timer = window.setTimeout(poll, document.hidden ? 12000 : 3500);
      }
    }
    function reconnect() {
      window.clearTimeout(timer);
      nextRecovery = 0;
      void poll();
    }
    function resumeTracking() {
      if (!document.hidden) reconnect();
    }
    void poll();
    window.addEventListener("online", reconnect);
    document.addEventListener("visibilitychange", resumeTracking);
    return () => {
      abort.abort();
      window.clearTimeout(timer);
      window.removeEventListener("online", reconnect);
      document.removeEventListener("visibilitychange", resumeTracking);
    };
  }, [token, path, collected]);

  useEffect(() => {
    if (view !== "orders" || !previous.length) return;
    const abort = new AbortController();
    const finished = new Set<string>();
    const unpaid = new Set<string>();
    let timer: number | undefined;
    let running = false;
    async function pollPrevious() {
      if (running || abort.signal.aborted) return;
      running = true;
      let failed = false;
      const updates: Record<string, PickupOrder | null> = {};
      for (const priorToken of previous) {
        if (abort.signal.aborted) return;
        if (finished.has(priorToken) || unpaid.has(priorToken)) continue;
        try {
          const order = await pickupTrackingRequest(path + "/tracking", {
            headers: {"X-Pickup-Token": priorToken}, signal: abort.signal,
          });
          updates[priorToken] = order;
          if (pickupIsCollected(order)) finished.add(priorToken);
          else if (!order.paidAt) unpaid.add(priorToken);
        } catch (e) {
          if (e instanceof PickupError && e.status === 404) {
            updates[priorToken] = null;
            finished.add(priorToken);
          } else failed = true;
        }
      }
      if (abort.signal.aborted) return;
      setPreviousOrders(current => ({...current, ...updates}));
      setHistoryError(failed);
      running = false;
      if (finished.size + unpaid.size < previous.length) {
        timer = window.setTimeout(pollPrevious, document.hidden ? 20000 : 5000);
      }
    }
    function reconnect() {
      window.clearTimeout(timer);
      unpaid.clear();
      void pollPrevious();
    }
    function resumeTracking() {
      if (!document.hidden) reconnect();
    }
    void pollPrevious();
    window.addEventListener("online", reconnect);
    document.addEventListener("visibilitychange", resumeTracking);
    return () => {
      abort.abort();
      window.clearTimeout(timer);
      window.removeEventListener("online", reconnect);
      document.removeEventListener("visibilitychange", resumeTracking);
    };
  }, [view, previous, path]);

  const items = menu?.categories.flatMap(category => category.items) ?? [];
  const paid = !!tracking?.paidAt;
  const cartLocked = busy || awaitingConfirmation;
  const earlierOrders = previous.flatMap(priorToken => {
    const order = previousOrders[priorToken];
    return order?.paidAt ? [order] : [];
  });
  const historyLoading = previous.some(priorToken => !(priorToken in previousOrders));
  const visibleCart = paid ? {} : cart;
  const cartItems = items.filter(item => visibleCart[item.id] > 0);
  const count = cartItems.reduce((quantity, item) => quantity + cart[item.id], 0);
  const total = guestCartTotalPaise(cart, cartItems);
  const payable = total + gstOnTop(total, menu?.gstExtraRate);
  const quoteKey = JSON.stringify([contact?.phone, historyAuth.session?.accessToken ?? null,
    cartItems.map(item => [item.id, cart[item.id], item.price]).sort((a,b) => String(a[0]).localeCompare(String(b[0])))]);
  const activeQuote = pricedCoupon?.cart === quoteKey ? pricedCoupon.quote : null;
  const couponNeedsReview = !session && !!pricedCoupon && !activeQuote;
  const displayedDiscount = tracking?.discountPaise ?? session?.quote?.discountPaise ?? activeQuote?.discountPaise ?? 0;
  const displayedGst = tracking ? tracking.gstPaise ?? 0
    : session?.quote ? session.quote.gstPaise ?? 0 : activeQuote ? activeQuote.gstPaise ?? 0 : payable - total;
  const displayedCode = tracking?.couponCode ?? session?.quote?.couponCode ?? activeQuote?.couponCode;
  const selectedDish = items.find(item => item.id === dishId);
  const branding = resolveBranding(menu);
  const browsing = view === "home" || view === "menu";
  function change(itemId: string, delta: number) {
    if (lock.current || cartLocked || (delta > 0 && (menuIssue || !items.some(item => item.id === itemId && item.available !== false)))) return;
    const quantity = visibleCart[itemId] ?? 0;
    const next = Math.max(0, Math.min(20, quantity + delta));
    if (next === quantity) return;
    if (session) archiveCheckout();
    if (paid) setNotes("");
    setCart(current => ({...(paid ? {} : current), [itemId]: next}));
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
    // Read the latest saved session because gateway callbacks can outlive a render.
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) ?? "null") as SavedOrders | null;
      if (saved?.session?.token === token) {
        localStorage.setItem(storageKey, JSON.stringify({...saved, session: {...saved.session, confirmationPending: true}}));
      }
    } catch { /* Tracking and provider verification are still available. */ }
    setPaymentNotice("");
    setAwaitingConfirmation(true);
    navigate("orders");
    releasePayment();
    if (!paymentId) return;
    void pickupTrackingRequest(path + "/verify?paymentId=" + encodeURIComponent(paymentId), {
      method: "POST", headers: {"X-Pickup-Token": token},
    }).then(order => {
      if (order.paidAt && sessionToken.current === token) {
        setTracking(current => current?.paidAt ? current : order);
        setAwaitingConfirmation(false);
      }
    }).catch(() => { /* The gateway webhook and tracking can still complete checkout. */ });
  }

  function saveProfile(details: PickupContact | null) {
    setContact(details);
    try {
      if (details) localStorage.setItem(profileKey, JSON.stringify(details));
      else localStorage.removeItem(profileKey);
    } catch { /* Profile remains available in this tab. */ }
  }

  async function applyCoupon() {
    if (!contact || session || !count || busy || couponBusy || menuIssue) return;
    const code = couponInput.trim().toUpperCase();
    if (!/^[A-Z0-9_-]{3,40}$/.test(code)) {
      setCouponError("Enter a valid promo code.");
      return;
    }
    const historySession = historyAuth.session?.phone === contact.phone ? historyAuth.session : null;
    setCouponBusy(true);
    setCouponError("");
    setError("");
    try {
      const quote = await pickupRequest<PickupQuote>(path + "/quote", {
        method: "POST",
        headers: {"Content-Type": "application/json",
          ...(historySession ? {Authorization: "Bearer " + historySession.accessToken} : {})},
        body: JSON.stringify({items: cartItems.map(item => ({itemId: item.id, quantity: cart[item.id]})),
          guestPhone: contact.phone, couponCode: code}),
      });
      setPricedCoupon({cart: quoteKey, quote});
      setCouponInput(code);
    } catch (reason) {
      if (reason instanceof PickupError && reason.status === 401) historyAuth.setSession(null);
      setCouponError(reason instanceof Error ? reason.message : "Could not apply the promo code.");
    } finally {
      setCouponBusy(false);
    }
  }

  function removeCoupon() {
    setCouponInput("");
    setPricedCoupon(null);
    setCouponError("");
    setError("");
  }

  async function preparePayment() {
    if (!contact || menuIssue || couponNeedsReview || couponBusy) return null;
    const shownAmount = tracking?.amountPaise ?? checkoutTotal ?? session?.quote?.amountPaise ?? activeQuote?.amountPaise ?? payable;
    const next = session ?? {
      token: Array.from(crypto.getRandomValues(new Uint8Array(32)), byte => byte.toString(16).padStart(2, "0")).join(""),
      items: cartItems.map(item => ({itemId: item.id, quantity: cart[item.id]})),
      quote: activeQuote ?? undefined,
    };
    if (!next.items.length) return null;
    const historySession = historyAuth.session?.phone === contact.phone ? historyAuth.session : null;
    save({...next, notes});
    try {
      const checkout = await pickupRequest<Checkout>(path + "/checkout", {
        method: "POST",
        headers: {"Content-Type": "application/json", "X-Pickup-Token": next.token,
          ...(historySession ? {Authorization: "Bearer " + historySession.accessToken} : {})},
        body: JSON.stringify({items: next.items, guestName: contact.name, guestPhone: contact.phone, notes: notes.trim() || null,
          ...(shownAmount > 0 ? {expectedAmountPaise: shownAmount} : {}),
          ...(next.quote?.couponCode ? {couponCode: next.quote.couponCode} : {})}),
      });
      if (checkout.paid) {
        verifyPayment(next.token);
        return null;
      }
      if (checkout.keyId.startsWith("rzp_test_")) setUpiState("test");
      setCheckoutTotal(checkout.amountPaise);
      if (checkout.amountPaise !== shownAmount) {
        setPaymentNotice("Review the confirmed total before continuing to payment.");
        return null;
      }
      return {checkout, token: next.token};
    } catch (e) {
      if (historySession && e instanceof PickupError && e.status === 401) {
        historyAuth.setSession(null);
        if (!session) save(null);
        throw new Error("Your history sign-in expired. Verify again from Account or retry checkout as a guest.");
      }
      if (e instanceof PickupError && [400, 403, 404, 409, 423].includes(e.status)) {
        refreshMenu();
        if (!session) {
          save(null);
          setCheckoutTotal(null);
          if (next.quote?.couponCode) {
            setPricedCoupon(current => current ? {...current, cart: ""} : null);
            setCouponError(e.message);
          } else if (e.status === 409) {
            navigate("menu");
            throw new Error("The menu changed. Review your cart before continuing.");
          }
        }
      }
      throw e;
    }
  }

  async function openStandardCheckout({checkout, token}: PreparedPayment, restaurantName: string, paymentMethod: PickupPaymentMethod) {
    const Razorpay = await loadCheckout();
    let finished = false;
    let failed = false;
    const modal = new Razorpay({
      key: checkout.keyId, order_id: checkout.gatewayOrderId, amount: checkout.amountPaise,
      currency: "INR", name: restaurantName,
      theme: {color: validColor(branding.primaryColor, "#213D32")},
      config: {display: {
        blocks: {selected: {name: pickupPaymentNames[paymentMethod], instruments: [{method: paymentMethod}]}},
        sequence: ["block.selected"],
        preferences: {show_default_blocks: false},
      }},
      handler: result => {
        if (finished || sessionToken.current !== token) return;
        finished = true;
        verifyPayment(token, result.razorpay_payment_id);
      },
      modal: {ondismiss: () => {
        if (finished || sessionToken.current !== token) return;
        finished = true;
        setPaymentNotice(failed ? "Payment failed. You can retry this order." : "Checkout closed before payment was confirmed.");
        releasePayment();
      }},
    });
    modal.on("payment.failed", () => { failed = true; });
    modal.open();
  }

  async function pay(method: PickupPaymentMethod) {
    if (lock.current || awaitingConfirmation || tracking?.paidAt || !menu || menuIssue) return;
    lock.current = true;
    setBusy(true);
    setError("");
    setPaymentNotice("");
    try {
      const prepared = await preparePayment();
      if (!prepared) { releasePayment(); return; }
      await openStandardCheckout(prepared, menu.restaurantName, method);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to open checkout.");
      releasePayment();
    }
  }

  async function chooseUpiApp(app: UpiAppCode) {
    if (lock.current || awaitingConfirmation || tracking?.paidAt || !menu || menuIssue) return;
    const existing = upiCheckout.current;
    if (existing && existing.token === sessionToken.current) {
      if (existing.supportedApps.includes(app)) launchUpi(existing, app);
      else setUpiState("unavailable");
      return;
    }
    lock.current = true;
    setBusy(true);
    setError("");
    setPaymentNotice("");
    setUpiState("preparing");
    let ready: PreparedUpi | null = null;
    let openedStandard = false;
    try {
      const prepared = await preparePayment();
      if (!prepared) {
        setUpiState("idle");
        return;
      }
      if (prepared.checkout.keyId.startsWith("rzp_test_")) {
        await openStandardCheckout(prepared, menu.restaurantName, "upi");
        openedStandard = true;
        return;
      }
      const create = await loadCustomCheckout();
      const supportedApps = await supportedUpiApps(new create({key: prepared.checkout.keyId}));
      const available = {...prepared, create, supportedApps};
      upiCheckout.current = available;
      if (supportedApps.includes(app)) {
        ready = available;
        setUpiState("ready");
      } else setUpiState("unavailable");
    } catch (e) {
      setUpiState(current => current === "test" ? current : "idle");
      setError(e instanceof Error ? e.message : "Could not prepare UPI payment.");
    } finally {
      if (!openedStandard) releasePayment();
    }
    // Ask for a fresh tap when the browser has already expired the original tap.
    if (ready && navigator.userActivation?.isActive) launchUpi(ready, app);
  }

  function launchUpi({checkout, token: attemptToken, create}: PreparedUpi, app: UpiAppCode) {
    if (sessionToken.current !== attemptToken || lock.current || awaitingConfirmation || tracking?.paidAt) return;
    lock.current = true;
    setBusy(true);
    setError("");
    setPaymentNotice("");
    setOpeningUpi(true);
    try {
      const attempt = new create({key: checkout.keyId});
      upiAttempt.current = attempt;
      const fail = (failed: boolean) => {
        if (upiAttempt.current !== attempt) return;
        upiAttempt.current = null;
        setOpeningUpi(false);
        if (failed) setUpiState("fallback");
        else setPaymentNotice("Payment cancelled before confirmation.");
        releasePayment();
      };
      attempt.on("payment.success", result => {
        if (upiAttempt.current !== attempt) return;
        upiAttempt.current = null;
        setOpeningUpi(false);
        verifyPayment(attemptToken, result?.razorpay_payment_id);
      });
      attempt.on("payment.error", () => fail(true));
      attempt.on("payment.failed", () => fail(true));
      attempt.on("payment.cancel", () => fail(false));
      // Launch directly from the app button's click so the browser permits switching apps.
      attempt.createPayment({order_id: checkout.gatewayOrderId, amount: checkout.amountPaise, currency: "INR", method: "upi"}, {app});
    } catch {
      upiAttempt.current = null;
      setOpeningUpi(false);
      setUpiState("fallback");
      releasePayment();
    }
  }

  function archiveCheckout() {
    if (!session) return;
    // A gateway order has a fixed amount. Keep its token so a late capture can
    // still be found in Orders, and price the edited cart under a fresh token.
    const prior = [session.token, ...previous];
    setPrevious(prior);
    if (tracking) setPreviousOrders(current => ({...current, [session.token]: tracking}));
    save(null, prior);
    setTracking(null);
    removeCoupon();
    setTrackingError("");
    setError("");
    setPaymentNotice("");
    setAwaitingConfirmation(false);
    setCheckoutTotal(null);
    setUpiState("idle");
    setOpeningUpi(false);
    upiCheckout.current = null;
    upiAttempt.current = null;
    releasePayment();
  }
  const hasDishes = items.length > 0;
  const paymentItems = tracking ? tracking.items.map(item => ({
    id: item.id, name: item.name, quantity: item.quantity, total: item.quantity * item.unitPricePaise,
  })) : cartItems.map(item => ({
    id: item.id, name: item.name, quantity: cart[item.id], total: cart[item.id] * Math.round(item.price * 100),
  }));
  const trackedOrder = tracking && tracking.id === trackingId && paid ? tracking : earlierOrders.find(order => order.id === trackingId);
  const trackingStopped = !!trackingError || historyError;
  const trackingLoading = !trackedOrder && !trackingStopped && (
    (!!token && checkedTrackingToken !== token && !tracking) || historyLoading
  );
  const menuProps = {
    branding, locationLabel: menu?.branchName, cart: visibleCart,
    onOpen: (item: GuestDish) => setDishId(item.id), onChange: change,
    selfService: true, readOnly: cartLocked,
  };
  const paymentTotal = tracking?.amountPaise ?? checkoutTotal ?? session?.quote?.amountPaise ?? activeQuote?.amountPaise ?? (count > 0 ? payable : null);
  function backToCart() {
    navigate("menu");
    if (count > 0) setShowCart(true);
  }
  const confirmingPayment = view === "orders" && !trackingId && awaitingConfirmation && !paid;
  const pageBranding = view === "payment" || confirmingPayment
    ? {...branding, backgroundColor: "#EEF2F5"}
    : branding;
  return <main className={"guest-theme min-h-screen " + (view === "payment" ? "pb-[calc(3rem+env(safe-area-inset-bottom))]" : "pb-[calc(11rem+env(safe-area-inset-bottom))]")} style={brandStyle(pageBranding)}>
    <GuestPageHeader branding={branding} tableName={menu?.branchName}/>
    <div className={"mx-auto px-4 py-5 sm:px-8 sm:py-8 " + (view === "payment" ? "max-w-5xl" : "max-w-3xl")}>
      {!initialized && <p role="status">Loading restaurant…</p>}
      {menuIssue && <GuestMenuRetry issue={menuIssue} onRetry={refreshMenu}/>}
      {initialized && browsing && !menu && !menuIssue && <div className="panel py-12 text-center text-sm text-[var(--guest-muted)]">
        <p role="status">Loading restaurant menu…</p>
      </div>}
      {initialized && menu && browsing && <>
        {(paid || earlierOrders.length > 0) && <button type="button" onClick={() => navigate("orders")}
          className="mb-5 flex min-h-14 w-full items-center gap-3 rounded-[var(--guest-radius)] border bg-[var(--guest-tint)] px-4 py-3 text-left font-bold text-[var(--guest-link)]">
          <ReceiptText size={20} aria-hidden/>
          <span className="flex-1">{paid ? "Track order #" + tracking?.pickupNumber : "Track your orders"}</span>
          <ArrowRight size={17} aria-hidden/>
        </button>}
        {view === "home" ? <GuestMenuHome {...menuProps} items={items} onExplore={() => navigate("menu")}/> : <>
          {hasDishes ? <GuestMenuBrowse {...menuProps} categories={menu.categories} search={search} onSearch={setSearch}
            activeCategory={activeCategory} onCategory={setActiveCategory}/> :
            <div className="rounded-[var(--guest-radius)] border bg-[var(--guest-surface)] px-5 py-9 text-center">
              <div className="mx-auto mb-3 grid size-11 place-items-center rounded-xl bg-[var(--guest-tint)] text-[var(--guest-link)]"><Utensils size={20} aria-hidden/></div>
              <h3 className="font-bold">No dishes are listed right now</h3>
              <p className="mx-auto mt-1 max-w-xs text-sm text-[var(--guest-muted)]">Ask the restaurant team what’s available.</p>
            </div>}
        </>}
        {error && <p role="alert" className="mb-3 text-[var(--guest-danger)]">{error}</p>}
      </>}
      {initialized && view === "payment" && (!contact || editingContact ? <PickupContactForm
        contact={contact} items={paymentItems} total={paymentTotal}
        onBack={contact ? () => setEditingContact(false) : backToCart}
        onContinue={details => {saveProfile(details); setEditingContact(false);}}/> :
        <PickupPayment items={paymentItems} total={paymentTotal}
        busy={busy}
        canPay={!!menu && !menuIssue && !couponNeedsReview && !couponBusy && (!!session || (count > 0 && !cartItems.some(item => item.available === false)))}
        couponSummary={(displayedDiscount > 0 || displayedGst > 0) && <>
          {displayedDiscount > 0 && <p className="flex justify-between gap-3 text-sm">
            <span>Promo code {displayedCode}</span><strong>−{pickupMoney(displayedDiscount)}</strong>
          </p>}
          {displayedGst > 0 && <p className="flex justify-between gap-3 text-sm">
            <span>GST</span><strong>{pickupMoney(displayedGst)}</strong>
          </p>}
        </>}
        couponForm={!session && count > 0 && <form className="panel mb-4 p-4" onSubmit={event => {event.preventDefault(); void applyCoupon();}}>
          <label className="text-sm font-semibold" htmlFor="pickup-promo-code">Promo code</label>
          <div className="mt-2 flex flex-wrap gap-2">
            <input id="pickup-promo-code" value={couponInput} disabled={busy || couponBusy}
              maxLength={40} autoComplete="off" autoCapitalize="characters"
              onChange={event => setCouponInput(event.target.value)}
              className="min-h-11 min-w-0 flex-1 rounded-xl border bg-[var(--guest-surface)] px-3 text-sm"/>
            <button type="submit" className="ghost-button" disabled={busy || couponBusy || !!menuIssue}>
              {couponBusy ? "Checking…" : "Apply"}</button>
            {pricedCoupon && <button type="button" className="ghost-button" disabled={busy || couponBusy} onClick={removeCoupon}>Remove</button>}
          </div>
          {couponError ? <p role="alert" className="mt-2 text-sm text-[var(--guest-danger)]">{couponError}</p> :
            couponNeedsReview ? <p role="status" className="mt-2 text-sm">Apply the code again or remove it to continue.</p> :
            activeQuote ? <p role="status" className="mt-2 text-sm">Promo code {activeQuote.couponCode} applied.</p> : null}
        </form>}
        error={error} notice={paymentNotice} onBack={backToCart}
        onContinue={method => void pay(method)} upiState={upiState} openingUpi={openingUpi}
        onEditContact={() => setEditingContact(true)}
        onSelectApp={() => {
          setUpiState(current => current === "test" ? current : "idle");
          setError("");
          setPaymentNotice("");
        }} onUpiApp={app => void chooseUpiApp(app)} onCancelUpi={() => {
          const attempt = upiAttempt.current;
          upiAttempt.current = null;
          try { attempt?.emit("payment.cancel"); } finally {
            setOpeningUpi(false);
            setPaymentNotice("Payment cancelled before confirmation.");
            releasePayment();
          }
        }}/> )}
      {initialized && view === "orders" && trackingId && <PickupOrderTracking order={trackedOrder} loading={trackingLoading}
        stopped={trackingStopped} receiptEndpoint={pickupApi + "/api/v1" + path + "/receipt-link"}
        receiptToken={trackedOrder?.id === tracking?.id ? token : previous.find(value => previousOrders[value]?.id === trackingId)}
        onBack={() => navigate("orders")} onMenu={() => navigate("menu")}/>}
      {initialized && confirmingPayment &&
        <section className="mx-auto grid min-h-[50svh] max-w-md place-content-center px-4 text-center" role="status">
          <div className="mx-auto mb-5 grid size-16 place-items-center rounded-2xl bg-[var(--guest-tint)] text-[var(--guest-primary-link)]">
            <LoaderCircle size={28} className="motion-safe:animate-spin" aria-hidden/>
          </div>
          <h2 className="text-2xl font-bold tracking-tight">Confirming payment</h2>
          <p className="mt-2 text-sm leading-relaxed text-[var(--guest-muted)]">
            Your pickup number appears here once payment is confirmed.
          </p>
          {trackingError && <p className="mt-3 text-sm text-[var(--guest-muted)]">{trackingError}</p>}
        </section>}
      {initialized && view === "orders" && !trackingId && (!awaitingConfirmation || paid) && <section className="mx-auto max-w-xl">
        <GuestPageTitle restaurant={menu?.restaurantName} title="My orders" description="Track your orders and revisit your past meals."/>
        {paid && tracking ? orderLink(tracking) : session ? <div className="overflow-hidden rounded-[var(--guest-radius)] border bg-[var(--guest-surface)] shadow-sm">
          <header className="flex items-center gap-3 border-b border-[var(--guest-border)] bg-[var(--guest-tint)] p-5">
            <div className="grid size-10 shrink-0 place-items-center rounded-lg bg-[var(--guest-surface)] text-[var(--guest-link)]"><CreditCard size={19} aria-hidden/></div>
            <h2 className="text-xl font-extrabold" aria-live="polite">{busy ? "Opening checkout…" : "Awaiting payment"}</h2>
          </header>
          <div className="p-5">
          {trackingError && <p className="mt-2 text-sm" role="status">{trackingError}</p>}
          {tracking && <>
            <h3 className="text-sm font-bold">Order items</h3>
            <ul className="mt-2 divide-y divide-[var(--guest-border)]">
              {tracking.items.map(item => <li key={item.id} className="flex items-center justify-between gap-3 py-3">
                <span>{item.quantity} × {item.name}</span>
                <span className="max-w-[55%] text-right text-xs font-semibold text-[var(--guest-muted)] sm:text-sm">{pickupMoney(item.unitPricePaise * item.quantity)}</span>
              </li>)}
            </ul>
            {!!tracking.discountPaise && <p className="mt-3 text-sm">Promo code {tracking.couponCode} · −{pickupMoney(tracking.discountPaise)}</p>}
            {!!tracking.gstPaise && <p className="mt-3 text-sm">GST · {pickupMoney(tracking.gstPaise)}</p>}
            <p className="mt-4 font-bold">Total {pickupMoney(tracking.amountPaise)}</p>
          </>}
          {!paid && <p className="mt-3 text-sm text-[var(--guest-muted)]">{paymentNotice ? paymentNotice + " " : ""}The kitchen receives your order after payment is confirmed.</p>}
          {!paid && !awaitingConfirmation && <button type="button" className={primary + " mt-4"} disabled={busy || !menu || !!menuIssue} onClick={() => navigate("payment")}>
            {busy ? "Opening checkout…" : "Continue to payment"}
          </button>}
          {count > 0 && <button type="button" disabled={cartLocked} className="ml-4 min-h-11 text-sm font-semibold text-[var(--guest-link)]"
            onClick={() => {navigate("menu"); setShowCart(true);}}>Edit cart</button>}
          {error && <p role="alert" className="mt-3 text-[var(--guest-danger)]">{error}</p>}
          </div>
        </div> : earlierOrders.length || historyLoading ? null : <div className="rounded-[var(--guest-radius)] border bg-[var(--guest-surface)] p-8 text-center">
          <div className="mx-auto mb-4 grid size-12 place-items-center rounded-xl bg-[var(--guest-tint)] text-[var(--guest-link)]"><ReceiptText size={22} aria-hidden/></div>
          <h2 className="font-bold">No current order</h2>
          <p className="mx-auto mt-2 max-w-xs text-sm text-[var(--guest-muted)]">After you pay, your pickup number and kitchen updates will appear here.</p>
          <button type="button" className={primary + " mt-5"} onClick={() => navigate("menu")}>Browse menu</button>
        </div>}
        {paid && trackingError && <p role="status" className="mt-3 text-sm text-[var(--guest-muted)]">{trackingError}</p>}
        {(earlierOrders.length > 0 || historyLoading || historyError) && <section className="mt-6 space-y-3" aria-labelledby="earlier-pickups">
          <h2 id="earlier-pickups" className="text-lg font-extrabold">Earlier orders</h2>
          {historyError && <p role="status" className="text-sm text-[var(--guest-muted)]">Some pickup updates are temporarily unavailable. Reconnecting…</p>}
          {!historyError && historyLoading && <p role="status" className="text-sm text-[var(--guest-muted)]">Loading earlier orders…</p>}
          {earlierOrders.map(orderLink)}
        </section>}
        <VerifiedGuestHistory endpoint={historyEndpoint} auth={historyAuth} pickup/>
      </section>}
      {initialized && view === "account" && <section className="mx-auto max-w-xl">
        <GuestPageTitle restaurant={branding.displayName} title="My account"/>
        {editingProfile ? <GuestContactFields contact={contact} heading={contact ? "Edit checkout details" : "Save checkout details"}
          description="Save your name and mobile number for faster checkout on this device."
          submitLabel={contact ? "Save details" : "Save guest profile"}
          onSubmit={details => {saveProfile(details); setEditingProfile(false);}}
          onCancel={() => setEditingProfile(false)}/> :
          <GuestProfile name={contact?.name ?? "Guest customer"} status={contact ? "Profile on this device" : "Guest account"}>
            {contact ? <div className="space-y-3">
              <p className="text-sm text-[var(--guest-muted)]">Mobile number <strong>{contact.phone}</strong></p>
              <button type="button" className="mr-4 min-h-11 text-sm font-semibold text-[var(--guest-link)]"
                onClick={() => setEditingProfile(true)}>Edit contact details</button>
              <button type="button" className="min-h-11 text-sm font-semibold text-[var(--guest-danger)]"
                onClick={() => saveProfile(null)}>Clear saved contact</button>
            </div> : <button type="button" className={primary + " mt-3"} onClick={() => setEditingProfile(true)}>Save checkout details</button>}
            <button type="button" className="mt-3 block min-h-11 text-sm font-semibold text-[var(--guest-link)]"
              onClick={() => navigate("orders")}>View my orders on this device</button>
          </GuestProfile>
          }
        <VerifiedGuestHistory endpoint={historyEndpoint} auth={historyAuth} pickup/>
      </section>}
    </div>
    {view === "menu" && menu && <GuestMenuCategories categories={menu.categories} items={items} activeCategory={activeCategory}
      open={categoryOpen} onOpen={() => setCategoryOpen(true)} onClose={() => setCategoryOpen(false)} onSelect={chooseCategory}/>}
    {initialized && view !== "payment" && (menu || session || previous.length > 0) && <GuestBottomNav selfService active={view} onNavigate={navigate}/>}
    {browsing && !showCart && !selectedDish && count > 0 && <div className="pointer-events-none fixed inset-x-4 bottom-[calc(76px+env(safe-area-inset-bottom))] z-40 flex justify-center">
      <button type="button" onClick={() => setShowCart(true)} disabled={cartLocked}
        className="pointer-events-auto inline-flex min-h-12 max-w-full items-center gap-2.5 rounded-full bg-[var(--guest-primary)] px-4 py-2.5 text-sm font-bold text-[var(--guest-primary-text)] shadow-xl disabled:opacity-60 sm:px-5">
        <ShoppingBag size={17} className="shrink-0" aria-hidden/>
        <span>View cart</span>
        <span className="rounded-full bg-white/15 px-2 py-0.5 text-xs" aria-label={count + (count === 1 ? " item" : " items")}>{count}</span>
        <span className="tabular-nums">{pickupMoney(total)}</span>
      </button>
    </div>}
    {selectedDish && <GuestDishDetails item={selectedDish} quantity={visibleCart[selectedDish.id] ?? 0} readOnly={cartLocked}
      onChange={delta => change(selectedDish.id, delta)} onClose={() => setDishId(null)}/>}
    {showCart && <GuestCart locationLabel={menu?.branchName} cartItems={cartItems} cart={cart} total={total/100} gstRate={menu?.gstExtraRate}
      onClose={()=>setShowCart(false)} change={change} error={error} disabled={cartLocked || !!menuIssue}
      onSubmit={()=>{setError("");navigate("payment");}} submitLabel={"Continue to payment · "+pickupMoney(payable)}>
      {menuIssue && <GuestMenuRetry issue={menuIssue} onRetry={refreshMenu}/>}
      <label className="mt-4 block text-sm font-semibold">Special instructions (optional)
        <textarea rows={2} maxLength={500} value={notes} disabled={cartLocked}
          onChange={event => {
            const nextNotes = event.target.value;
            setNotes(nextNotes);
            if (session && !paid) save({...session, notes: nextNotes});
          }} placeholder="Preparation notes"
          className="mt-2 w-full rounded-xl border bg-[var(--guest-surface)] p-3 font-normal"/>
      </label>
    </GuestCart>}
  </main>;
}
