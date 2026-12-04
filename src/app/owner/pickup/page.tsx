"use client";

import {ArrowUpRight, Check, CircleAlert, Copy, CreditCard, Download, Monitor, Pause, Play, QrCode, Store} from "lucide-react";
import QRCode from "qrcode";
import Link from "next/link";
import {useEffect, useState} from "react";
import BranchCloseout from "@/components/branch-closeout";
import OrviloSelect from "@/components/ui/orvilo-select";
import {pickupRequest, PickupError, type PickupBranch} from "@/lib/pickup";

type Settings = {enabled: boolean; paymentsConfigured: boolean};
type LoadedSettings = {branch: string; settings: Settings};
type PaymentReview = {paymentId: string; gatewayOrderId: string; amountPaise: number; currency: string; observedAt: string};

const button = "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-center text-sm font-bold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#213d32] disabled:opacity-50";
const primary = button + " bg-[#213d32] text-white hover:bg-[#305344]";
const secondary = button + " border border-[#dadfd6] bg-white text-[#213d32] hover:bg-[#f1f5ef]";
const card = "min-w-0 rounded-2xl border border-[#dfe4da] bg-white shadow-sm";

export default function OwnerPickup() {
  const [branches, setBranches] = useState<PickupBranch[]>([]);
  const [loadingBranches, setLoadingBranches] = useState(true);
  const [branch, setBranch] = useState("");
  const [session, setSession] = useState<{token: string; tenant: string} | null>(null);
  const [loaded, setLoaded] = useState<LoadedSettings | null>(null);
  const [review, setReview] = useState<{base: string; rows?: PaymentReview[]; failed?: boolean} | null>(null);
  const [reviewVersion, setReviewVersion] = useState(0);
  const [qr, setQr] = useState<{url: string; image?: string} | null>(null);
  const [origin, setOrigin] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [copyResult, setCopyResult] = useState<{url: string; copied: boolean} | null>(null);

  useEffect(() => {
    const abort = new AbortController();
    try {
      const token = localStorage.getItem("restaurantos_access_token");
      const tenant = JSON.parse(localStorage.getItem("restaurantos_user") ?? "{}").memberships?.[0]?.tenantId;
      if (!token || !tenant) throw new Error("Sign in to configure self-service ordering.");
      setSession({token, tenant});
      setOrigin(window.location.origin);
      pickupRequest<PickupBranch[]>("/tenants/" + encodeURIComponent(tenant) + "/branches", {
        headers: {Authorization: "Bearer " + token}, signal: abort.signal,
      }).then(list => {
        if (!abort.signal.aborted) {
          setBranches(list);
          setBranch(list[0]?.id ?? "");
        }
      }).catch(e => {
        if (!abort.signal.aborted) setError(e.message);
      }).finally(() => {
        if (!abort.signal.aborted) setLoadingBranches(false);
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load self-service settings.");
      setLoadingBranches(false);
    }
    return () => abort.abort();
  }, []);

  const pickupBase = session && branch ? "/tenants/" + encodeURIComponent(session.tenant) + "/branches/" + encodeURIComponent(branch) + "/pickup" : "";
  const base = pickupBase ? pickupBase + "/settings" : "";
  const currentReview = review?.base === pickupBase ? review : null;
  const menuLink = branch && origin ? origin + "/pickup/" + encodeURIComponent(branch) : "";
  const settings = loaded?.branch === branch ? loaded.settings : null;
  const active = settings?.enabled === true;
  const currentQr = qr?.url === menuLink ? qr : null;
  const currentCopy = copyResult?.url === menuLink ? copyResult : null;

  useEffect(() => {
    if (!base || !session) return;
    const abort = new AbortController();
    pickupRequest<Settings>(base, {headers: {Authorization: "Bearer " + session.token}, signal: abort.signal})
      .then(result => { if (!abort.signal.aborted) setLoaded({branch, settings: result}); })
      .catch(e => { if (!abort.signal.aborted) setError(e.message); });
    return () => abort.abort();
  }, [base, branch, session]);

  useEffect(() => {
    if (!pickupBase || !session) return;
    const abort = new AbortController();
    pickupRequest<PaymentReview[]>(pickupBase + "/payment-review", {
      headers: {Authorization: "Bearer " + session.token}, signal: abort.signal,
    }).then(rows => {
      if (!abort.signal.aborted) setReview({base: pickupBase, rows});
    }).catch(error => {
      if (!abort.signal.aborted && (!(error instanceof PickupError) || error.status !== 403)) {
        setReview({base: pickupBase, failed: true});
      }
    });
    return () => abort.abort();
  }, [pickupBase, reviewVersion, session]);

  useEffect(() => {
    let current = true;
    if (active && menuLink) void QRCode.toDataURL(menuLink, {width: 640, margin: 4, errorCorrectionLevel: "M"})
      .then(image => { if (current) setQr({url: menuLink, image}); })
      .catch(() => { if (current) setQr({url: menuLink}); });
    return () => { current = false; };
  }, [active, menuLink]);

  async function toggle() {
    if (!session || !settings || (!settings.paymentsConfigured && !active) || busy) return;
    setBusy(true);
    setError("");
    try {
      const next = await pickupRequest<Settings>(base + "?enabled=" + !active, {
        method: "PUT", headers: {Authorization: "Bearer " + session.token},
      });
      setLoaded({branch, settings: next});
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save self-service settings.");
    } finally {
      setBusy(false);
    }
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(menuLink);
      setCopyResult({url: menuLink, copied: true});
    } catch {
      setCopyResult({url: menuLink, copied: false});
    }
  }

  return <main className="mx-auto max-w-5xl px-4 py-6 text-[#202c25] sm:px-8 sm:py-9">
    <section aria-labelledby="self-service-heading" className="mb-6 sm:flex sm:items-end sm:justify-between sm:gap-6">
      <div>
        <h1 id="self-service-heading" className="text-3xl font-black tracking-tight sm:text-4xl">Self-service setup</h1>
        <p className="mt-2 max-w-lg text-sm leading-6 text-[#56625a]">Set up QR ordering for guests and a pickup screen for the counter.</p>
        <Link className={primary + " mt-4"} href={branch ? "/owner/orders?branch=" + encodeURIComponent(branch) : "/owner/orders"}>View orders &amp; kitchen <ArrowUpRight size={16} aria-hidden/></Link>
      </div>
      {branches.length > 0 && <div className="mt-4 min-w-0 sm:mt-0 sm:w-64 sm:shrink-0">
        <label htmlFor="pickup-branch" className="mb-1.5 flex items-center gap-1.5 text-sm font-bold">
          <Store size={15} aria-hidden/> Branch
        </label>
        <OrviloSelect id="pickup-branch" aria-label="Branch" value={branch} disabled={busy}
          onChange={event => {
            setBranch(event.target.value);
            setLoaded(null);
            setQr(null);
            setError("");
            setCopyResult(null);
          }} className="w-full">
          {branches.map(item => <option value={item.id} key={item.id}>{item.name}</option>)}
        </OrviloSelect>
      </div>}
    </section>

    {error && <p role="alert" className="mb-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-800">
      <CircleAlert size={17} className="mt-0.5 shrink-0" aria-hidden/>{error}
    </p>}
    {!settings && !error && <p role="status" className={card + " p-5 text-sm text-[#56625a]"}>
      {loadingBranches ? "Loading branches…" : branch ? "Loading branch settings…" : "No branches are available to set up."}
    </p>}

    {settings && <>
      {session && branch && <BranchCloseout key={session.tenant + "/" + branch} tenant={session.tenant} branch={branch} token={session.token}/>}
      <section aria-labelledby="ordering-heading" className={card + " mb-4 p-4 sm:mb-5 sm:p-5"}>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
              <h2 id="ordering-heading" className="text-lg font-extrabold">Branch ordering</h2>
              <span role="status" className={active
                ? "inline-flex items-center gap-1 rounded-full bg-[#e2efe5] px-2.5 py-1 text-xs font-bold text-[#235135]"
                : "inline-flex items-center gap-1 rounded-full bg-[#f4eee3] px-2.5 py-1 text-xs font-bold text-[#6b4c24]"}>
                {active ? <Check size={13} aria-hidden/> : <Pause size={12} aria-hidden/>}{active ? "Accepting orders" : "Paused"}
              </span>
            </div>
            <p className="mt-1.5 text-sm text-[#56625a]">{active
              ? "Guests can order and pay from the QR menu."
              : "Start ordering when the branch is ready to accept orders."}</p>
          </div>
          <button type="button" onClick={() => void toggle()} disabled={busy || (!settings.paymentsConfigured && !active)}
            className={(active ? secondary : primary) + " w-full sm:w-auto"}>
            {active ? <Pause size={15} aria-hidden/> : <Play size={15} aria-hidden/>}
            {busy ? "Saving…" : active ? "Pause ordering" : "Start ordering"}
          </button>
        </div>
        <p className="mt-4 flex items-start gap-2 border-t border-[#e7ebe3] pt-3 text-xs leading-5 text-[#56625a]">
          <CreditCard size={15} className="mt-0.5 shrink-0" aria-hidden/>
          {settings.paymentsConfigured ? "Razorpay payment settings saved." :
            "Razorpay setup is required before guests can place paid orders. Contact your Orvilo administrator."}
        </p>
      </section>

      {currentReview && <section aria-labelledby="payment-review-heading" className={card + " mb-4 p-4 sm:p-5"}>
        <div className="flex items-center justify-between gap-3">
          <h2 id="payment-review-heading" className="text-lg font-extrabold">Payment review</h2>
          <button type="button" className={secondary} onClick={() => setReviewVersion(value => value + 1)}>Refresh</button>
        </div>
        {currentReview.failed ? <p role="status" className="mt-2 text-sm text-[#56625a]">Payment review is temporarily unavailable.</p>
          : currentReview.rows?.length ? <>
            <p className="mt-2 text-sm text-[#56625a]">Check these captured payments in the branch’s Razorpay account before asking the guest to pay again.</p>
            <ul className="mt-3 divide-y divide-[#e7ebe3]">
              {currentReview.rows.map(row => <li key={row.paymentId} className="flex flex-wrap justify-between gap-x-4 gap-y-1 py-3 text-sm">
                <div className="min-w-0">
                  <p className="break-all font-bold">{row.paymentId}</p>
                  <p className="break-all text-xs text-[#56625a]">{row.gatewayOrderId}</p>
                </div>
                <div className="text-right">
                  <p className="font-bold">{row.currency === "INR" ? (row.amountPaise / 100).toLocaleString("en-IN", {style: "currency", currency: "INR"}) : row.amountPaise + " " + row.currency + " minor units"}</p>
                  <p className="text-xs text-[#56625a]">{new Date(row.observedAt).toLocaleString("en-IN")}</p>
                </div>
              </li>)}
            </ul>
          </> : <p className="mt-2 text-sm text-[#56625a]">No unmatched captured payments for this branch.</p>}
      </section>}

      {active && menuLink && <section aria-label="Guest ordering tools" className="grid items-start gap-4 md:grid-cols-[1.55fr_1fr] md:gap-5">
        <section aria-labelledby="guest-qr-heading" className={card + " overflow-hidden"}>
          <div className="flex items-start gap-3 border-b border-[#e7ebe3] bg-[#f0f5ee] px-4 py-4 sm:px-5">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#e1ebdf] text-[#213d32]"><QrCode size={21} aria-hidden/></span>
            <div>
              <h2 id="guest-qr-heading" className="text-lg font-extrabold">Guest ordering QR</h2>
              <p className="text-sm text-[#56625a]">Print it and place it where guests can scan it.</p>
            </div>
          </div>
          <div className="grid gap-4 p-4 min-[420px]:grid-cols-[8.75rem_1fr] min-[420px]:items-center sm:p-5">
            <div className="mx-auto grid h-[140px] w-[140px] place-items-center overflow-hidden rounded-xl border border-[#e1e6de] bg-white">
              {currentQr?.image ?
                // eslint-disable-next-line @next/next/no-img-element -- QR is a locally generated data URL.
                <img src={currentQr.image} alt="Guest ordering QR code" width={140} height={140}/> :
                <span className="px-2 text-center text-xs text-[#56625a]">{currentQr ? "QR unavailable" : "Generating QR…"}</span>}
            </div>
            <div className="grid min-w-0 gap-2">
              <a href={menuLink} target="_blank" rel="noopener noreferrer" className={primary}>Open guest menu <ArrowUpRight size={16} aria-hidden/></a>
              {currentQr?.image && <a href={currentQr.image} download="orvilo-pickup-qr.png" className={secondary}><Download size={16} aria-hidden/> Download QR</a>}
              <button type="button" onClick={() => void copyLink()} className={button + " text-[#213d32] hover:bg-[#f1f5ef]"}>
                {currentCopy?.copied ? <Check size={15} aria-hidden/> : <Copy size={15} aria-hidden/>}
                {currentCopy?.copied ? "Link copied" : "Copy menu link"}
              </button>
            </div>
          </div>
          {currentCopy && <p role="status" className="px-4 pb-3 text-xs text-[#56625a]">
            {currentCopy.copied ? "Guest menu link copied." : "Open the guest menu and copy its address from the browser."}
          </p>}
        </section>

        <section aria-labelledby="pickup-display-heading" className={card + " p-4 sm:p-5"}>
          <div className="flex items-start gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#f2ebe0] text-[#634927]"><Monitor size={21} aria-hidden/></span>
            <div>
              <h2 id="pickup-display-heading" className="text-lg font-extrabold">Pickup display</h2>
              <p className="mt-1 text-sm leading-5 text-[#56625a]">Open it on the counter screen to show guests which order numbers are ready.</p>
            </div>
          </div>
          <a href={menuLink + "/board"} target="_blank" rel="noopener noreferrer" className={secondary + " mt-4 w-full"}>
            Open pickup display <ArrowUpRight size={16} aria-hidden/>
          </a>
        </section>
      </section>}
    </>}
  </main>;
}
