"use client";

import {useEffect, useRef, useState} from "react";

type Receipt = {url: string; expiresAt: string; token: string};

function readReceipt(value: {url?: string; expiresAt?: string}, endpoint: string): Receipt {
  if (!value.url || !value.expiresAt) throw new Error("Receipt link unavailable.");
  const url = new URL(value.url);
  const match = url.pathname.match(/^\/api\/v1\/public\/receipts\/([a-f0-9]{64})\.pdf$/);
  if (url.protocol !== "https:" || url.origin !== new URL(endpoint).origin || url.username || url.password ||
      url.search || url.hash || !match || !(Date.parse(value.expiresAt) > Date.now())) {
    throw new Error("Receipt link unavailable.");
  }
  return {url: url.href, expiresAt: value.expiresAt, token: match[1]};
}

export default function GuestReceiptActions({endpoint, header, token, feedbackReady}: {
  endpoint: string;
  header: "X-Dining-Session" | "X-Pickup-Token";
  token: string;
  feedbackReady: boolean;
}) {
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const request = useRef<AbortController | null>(null);

  useEffect(() => () => request.current?.abort(), []);
  useEffect(() => {
    if (!receipt) return;
    const timer = window.setTimeout(() => {
      setReceipt(null);
      setMessage("Your receipt link expired. Create a new one to share it.");
    }, Math.max(0, Date.parse(receipt.expiresAt) - Date.now()));
    return () => window.clearTimeout(timer);
  }, [receipt]);

  async function create() {
    if (request.current) return;
    const abort = new AbortController();
    request.current = abort;
    setError("");
    setMessage("");
    setBusy(true);
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: {[header]: token},
        cache: "no-store",
        referrerPolicy: "no-referrer",
        signal: abort.signal,
      });
      const json = await response.json().catch(() => null);
      if (!response.ok || !json?.success) throw new Error(json?.detail || json?.message || "Could not create a receipt link.");
      setReceipt(readReceipt(json.data, endpoint));
    } catch (reason) {
      if (!abort.signal.aborted) setError(reason instanceof Error ? reason.message : "Could not create a receipt link.");
    } finally {
      request.current = null;
      if (!abort.signal.aborted) setBusy(false);
    }
  }

  async function share() {
    if (!receipt) return;
    setError("");
    setMessage("");
    const data = {title: "Orvilo receipt", url: receipt.url};
    try {
      if (navigator.share && (!navigator.canShare || navigator.canShare(data))) await navigator.share(data);
      else {
        await navigator.clipboard.writeText(receipt.url);
        setMessage("Receipt link copied.");
      }
    } catch (reason) {
      if (!(reason instanceof DOMException && reason.name === "AbortError")) {
        setError("Sharing was unavailable. You can open the receipt or share it on WhatsApp.");
      }
    }
  }

  return <div className="mt-4 rounded-xl border border-[var(--guest-border)] p-4">
    <h3 className="text-sm font-bold">Keep or share your receipt</h3>
    {receipt ? <>
      <p className="mt-1 text-xs text-[var(--guest-muted)]">
        This link can be opened by anyone you share it with. Expires {new Date(receipt.expiresAt).toLocaleString("en-IN")}.
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <a className="ghost-button" href={receipt.url} target="_blank" rel="noopener noreferrer">Open PDF</a>
        <button className="ghost-button" type="button" onClick={() => void share()}>Share receipt</button>
        <a className="ghost-button" href={"https://wa.me/?text=" + encodeURIComponent("Orvilo receipt " + receipt.url)}
          target="_blank" rel="noopener noreferrer">WhatsApp</a>
        {feedbackReady && <a className="ghost-button" href={"/feedback#" + receipt.token} rel="noreferrer">Leave feedback</a>}
      </div>
    </> : <button className="ghost-button mt-3" type="button" disabled={busy} onClick={() => void create()}>
      {busy ? "Creating link…" : feedbackReady ? "Get receipt and feedback link" : "Get receipt link"}
    </button>}
    {message && <p role="status" className="mt-2 text-xs">{message}</p>}
    {error && <p role="alert" className="mt-2 text-sm text-[var(--guest-danger)]">{error}</p>}
  </div>;
}
