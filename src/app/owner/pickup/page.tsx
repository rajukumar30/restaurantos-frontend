"use client";

import QRCode from "qrcode";
import {useEffect, useState} from "react";
import OrviloSelect from "@/components/ui/orvilo-select";
import {pickupRequest, type PickupBranch} from "@/lib/pickup";

type Settings = {enabled: boolean; paymentsConfigured: boolean};

export default function OwnerPickup() {
  const [branches, setBranches] = useState<PickupBranch[]>([]);
  const [branch, setBranch] = useState("");
  const [session, setSession] = useState<{token: string; tenant: string} | null>(null);
  const [settings, setSettings] = useState<Settings | null>(null);
  const [qr, setQr] = useState("");
  const [origin, setOrigin] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const abort = new AbortController();
    try {
      const token = localStorage.getItem("restaurantos_access_token");
      const tenant = JSON.parse(localStorage.getItem("restaurantos_user") ?? "{}").memberships?.[0]?.tenantId;
      if (!token || !tenant) throw new Error("Sign in to configure pickup.");
      setSession({token, tenant});
      setOrigin(window.location.origin);
      pickupRequest<PickupBranch[]>("/tenants/" + tenant + "/branches", {headers: {Authorization: "Bearer " + token}, signal: abort.signal})
        .then(list => { if (!abort.signal.aborted) { setBranches(list); setBranch(list[0]?.id ?? ""); } })
        .catch(e => { if (!abort.signal.aborted) setError(e.message); });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load pickup settings.");
    }
    return () => abort.abort();
  }, []);

  const base = session && branch ? "/tenants/" + session.tenant + "/branches/" + branch + "/pickup/settings" : "";
  const menuLink = branch ? origin + "/pickup/" + branch : "";
  useEffect(() => {
    if (!base || !session) return;
    const abort = new AbortController();
    setSettings(null);
    setError("");
    pickupRequest<Settings>(base, {headers: {Authorization: "Bearer " + session.token}, signal: abort.signal})
      .then(result => { if (!abort.signal.aborted) setSettings(result); })
      .catch(e => { if (!abort.signal.aborted) setError(e.message); });
    return () => abort.abort();
  }, [base, session]);

  useEffect(() => {
    let active = true;
    setQr("");
    if (settings?.enabled && menuLink) void QRCode.toDataURL(menuLink, {width: 280, margin: 4})
      .then(image => { if (active) setQr(image); })
      .catch(() => { if (active) setError("Could not generate a QR image. The menu link is still available."); });
    return () => { active = false; };
  }, [settings?.enabled, menuLink]);

  async function toggle() {
    if (!session || !settings || (!settings.paymentsConfigured && !settings.enabled) || busy) return;
    setBusy(true);
    setError("");
    try {
      const next = await pickupRequest<Settings>(base + "?enabled=" + !settings.enabled, {
        method: "PUT", headers: {Authorization: "Bearer " + session.token},
      });
      setSettings(next);
    } catch (e) { setError(e instanceof Error ? e.message : "Could not save pickup settings."); }
    finally { setBusy(false); }
  }

  return <main className="mx-auto max-w-4xl p-4 sm:p-8">
    <h1 className="text-3xl font-black">Self-service setup</h1>
    <p className="mt-2 text-[#49615e]">Guests scan this branch’s QR code, pay online, and can eat at any free table.</p>
    {branches.length > 0 && <label className="mt-6 block max-w-sm font-semibold">Branch
      <OrviloSelect value={branch} onChange={e => setBranch(e.target.value)} disabled={busy} className="mt-2 w-full rounded-lg border bg-white p-3">
        {branches.map(item => <option value={item.id} key={item.id}>{item.name}</option>)}
      </OrviloSelect>
    </label>}
    {settings && <section className="mt-6 rounded-2xl border bg-white p-5">
      <h2 className="text-lg font-bold">{settings.enabled ? "Accepting self-service orders" : "Self-service ordering paused"}</h2>
      {!settings.paymentsConfigured && <p className="mt-2">This branch needs payment gateway setup before guests can order.</p>}
      <button type="button" onClick={() => void toggle()} disabled={busy || !settings.paymentsConfigured && !settings.enabled} className="mt-4 rounded-xl bg-[#213d32] px-4 py-2 font-bold text-white disabled:opacity-50">
        {busy ? "Saving…" : settings.enabled ? "Pause branch ordering" : "Start branch ordering"}
      </button>
      {settings.enabled && <div className="mt-5 flex flex-wrap items-start gap-5">
        {qr && <a href={qr} download="orvilo-pickup-qr.png" aria-label="Download pickup QR">
          {/* eslint-disable-next-line @next/next/no-img-element -- QR is a locally generated data URL. */}
          <img src={qr} alt="Branch pickup QR code" width={160} height={160} />
        </a>}
        <div className="space-y-2">
          <a className="block underline" href={menuLink} target="_blank" rel="noreferrer">Open guest menu</a>
          <a className="block underline" href={menuLink + "/board"} target="_blank" rel="noreferrer">Open pickup display</a>
        </div>
      </div>}
    </section>}
    {error && <p className="mt-4 text-red-800" role="alert">{error}</p>}
  </main>;
}
