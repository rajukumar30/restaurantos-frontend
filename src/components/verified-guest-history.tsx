"use client";

import {useCallback, useEffect, useState, type FormEvent} from "react";

type Session = {accessToken: string; phone: string; expiresAt: string};
type Order = {orderId: string; orderNumber: string; status: string; totalAmount: number; createdAt: string; tableName: string};
type Challenge = {challengeId: string; expiresInSeconds: number; demoCode?: string | null};

class HistoryError extends Error {
  constructor(readonly status: number, message: string) { super(message); }
}

async function request<T>(endpoint: string, path: string, options: RequestInit = {}): Promise<T> {
  const result = await fetch(endpoint + path, {...options, cache: "no-store"});
  if (result.status === 204) return undefined as T;
  const json = await result.json().catch(() => null);
  if (!result.ok || !json?.success) throw new HistoryError(result.status, json?.detail || json?.message || "Could not reach verification. Please retry.");
  return json.data as T;
}

export function useVerifiedGuestSession(endpoint: string) {
  const key = "orvilo_guest_history_" + endpoint;
  const [current, setCurrent] = useState<{key: string; session: Session | null} | null>(null);
  const session = current?.key === key ? current.session : null;

  useEffect(() => {
    let saved: Session | null = null;
    try {
      const value = JSON.parse(sessionStorage.getItem(key) ?? "null") as Session | null;
      if (value && /^[a-f0-9]{64}$/.test(value.accessToken) &&
          /^\+91[6-9]\d{9}$/.test(value.phone) && Date.parse(value.expiresAt) > Date.now()) saved = value;
      else sessionStorage.removeItem(key);
    } catch { /* Verification remains usable without browser storage. */ }
    setCurrent({key, session: saved});
  }, [key]);

  const setSession = useCallback((next: Session | null) => {
    setCurrent({key, session: next});
    try {
      if (next) sessionStorage.setItem(key, JSON.stringify(next));
      else sessionStorage.removeItem(key);
    } catch { /* Verification remains usable without browser storage. */ }
  }, [key]);

  return {session, setSession};
}

const statusLabels: Record<string,string> = {
  NEW: "Order received", ACCEPTED: "Accepted", PREPARING: "Preparing", READY: "Ready",
  SERVED: "Served", COLLECTED: "Collected", CANCELLED: "Cancelled",
};

export default function VerifiedGuestHistory({endpoint, auth, pickup = false}: {
  endpoint: string;
  pickup?: boolean;
  auth: ReturnType<typeof useVerifiedGuestSession>;
}) {
  const {session, setSession} = auth;
  const [enabled, setEnabled] = useState<boolean | null>(null);
  const [phone, setPhone] = useState("");
  const [challenge, setChallenge] = useState<Challenge | null>(null);
  const [code, setCode] = useState("");
  const [orders, setOrders] = useState<{token: string; rows: Order[]} | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);
  const token = session?.accessToken;

  useEffect(() => {
    const abort = new AbortController();
    void request<boolean>(endpoint, "/availability", {signal: abort.signal})
      .then(setEnabled)
      .catch(() => { if (!abort.signal.aborted) setError("Could not check verification availability. Please retry."); });
    return () => abort.abort();
  }, [endpoint, reload]);

  useEffect(() => {
    if (!token || !session) return;
    const abort = new AbortController();
    const expires = Date.parse(session.expiresAt);
    const expire = () => {
      if (abort.signal.aborted) return;
      setSession(null);
      setOrders(null);
      setError("Verification expired. Verify your number again to recover your history.");
    };
    const timer = window.setTimeout(expire, Math.max(0, expires - Date.now()));
    void request<Order[]>(endpoint, "/orders", {headers: {Authorization: "Bearer " + token}, signal: abort.signal})
      .then(rows => { if (!abort.signal.aborted) setOrders({token, rows}); })
      .catch(reason => {
        if (abort.signal.aborted) return;
        if (reason instanceof HistoryError && reason.status === 401) expire();
        else setError("Could not load your verified orders. Please retry.");
      });
    return () => { abort.abort(); window.clearTimeout(timer); };
  }, [endpoint, reload, session, setSession, token]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const options = {method: "POST", headers: {"Content-Type": "application/json"}};
      if (!challenge) {
        setChallenge(await request<Challenge>(endpoint, "/otp/request", {...options, body: JSON.stringify({phone: "+91" + phone})}));
      } else {
        const verified = await request<Session>(endpoint, "/otp/verify", {...options,
          body: JSON.stringify({challengeId: challenge.challengeId, code})});
        setSession(verified);
        setChallenge(null);
        setCode("");
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Verification failed. Please retry.");
    } finally {
      setBusy(false);
    }
  }

  async function signOut() {
    if (busy || !token) return;
    setBusy(true);
    setError("");
    try {
      await request(endpoint, "/session", {method: "DELETE", headers: {Authorization: "Bearer " + token}});
      setSession(null);
      setOrders(null);
      setPhone("");
    } catch {
      setError("Could not sign out. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  const rows = orders?.token === token ? orders?.rows : undefined;
  const input = "mt-2 w-full rounded-xl border bg-[var(--guest-surface)] p-3";
  const button = "guest-cta mt-4 w-full justify-center disabled:opacity-60";
  return <section className="panel mt-6 p-5" aria-label="Order history across devices">
    <h2 className="font-bold">Order history across devices</h2>
    {pickup && <p className="mt-2 text-sm text-[var(--guest-muted)]">New pickup orders appear here when you use your verified number at checkout.</p>}
    {session ? <>
      <p className="mt-2 text-sm text-[var(--guest-muted)]">Verified mobile {session.phone}</p>
      {rows?.length ? <ul className="mt-3 divide-y divide-[var(--guest-border)]">
        {rows.map(order => <li key={order.orderId} className="flex justify-between gap-3 py-3 text-sm">
          <div><p className="font-semibold">#{order.orderNumber} · {statusLabels[order.status] ?? order.status}</p>
            <p className="text-xs text-[var(--guest-muted)]">{order.tableName} · {new Date(order.createdAt).toLocaleDateString("en-IN")}</p></div>
          <span className="shrink-0 font-semibold">₹{Number(order.totalAmount).toFixed(2)}</span>
        </li>)}
      </ul> : <p role="status" className="mt-3 text-sm text-[var(--guest-muted)]">
        {rows ? "No orders in your verified history yet." : error ? "Order history is unavailable." : "Loading verified orders…"}
      </p>}
      <button type="button" className="ghost-button mt-3" disabled={busy} onClick={() => void signOut()}>Sign out of history</button>
    </> : enabled ? <form onSubmit={submit}>
      <p className="mt-2 text-sm text-[var(--guest-muted)]">Verify your phone to see your orders at this restaurant on another device.</p>
      <label className="mt-4 block text-sm font-semibold">Mobile number
        <input className={input} type="tel" autoComplete="tel-national" inputMode="numeric" value={phone}
          onChange={event => setPhone(event.target.value.replace(/\D/g, "").slice(0, 10))} placeholder="10-digit mobile number" disabled={busy || !!challenge}/>
      </label>
      {challenge && <>
        <label className="mt-4 block text-sm font-semibold">Verification code
          <input className={input} autoComplete="one-time-code" inputMode="numeric" maxLength={6} value={code}
            onChange={event => setCode(event.target.value.replace(/\D/g,"").slice(0,6))} disabled={busy}/>
        </label>
        {challenge.demoCode && <p className="mt-2 text-sm">Local demo code {challenge.demoCode}</p>}
        <button type="button" className="ghost-button mt-3" disabled={busy} onClick={() => {setChallenge(null); setCode(""); setError("");}}>Use a different number or request a new code</button>
      </>}
      <button className={button} disabled={busy || (challenge ? code.length !== 6 : !/^[6-9]\d{9}$/.test(phone))}>
        {busy ? "Please wait…" : challenge ? "Verify and view orders" : "Send SMS code"}
      </button>
    </form> : <p className="mt-2 text-sm text-[var(--guest-muted)]">
      {enabled === false ? "Phone verification is unavailable at the moment. You can still place orders and view orders saved on this device." : error ? "Verification status is unavailable." : "Checking verification availability…"}
    </p>}
    {error && <p role="alert" className="mt-3 text-sm text-[var(--guest-danger)]">{error}</p>}
    {error && (session || enabled === null) && <button type="button" className="ghost-button mt-3"
      onClick={() => {setError(""); setReload(value => value + 1);}}>Retry</button>}
  </section>;
}
