"use client";

import {useEffect, useRef, useState} from "react";
import {Search} from "lucide-react";
import OrviloSelect from "@/components/ui/orvilo-select";
import {pickupIsCollected, pickupRequest, pickupStatus, type PickupOrder, type PickupItem} from "@/lib/pickup";
import {useStaffBootstrap} from "../bootstrap-context";

export default function StaffPickup() {
  const staff = useStaffBootstrap();
  const branches = staff?.branches;
  const [branch, setBranch] = useState("");
  const [orders, setOrders] = useState<PickupOrder[]>([]);
  const [pickupNumber, setPickupNumber] = useState("");
  const [lookup, setLookup] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [busy, setBusy] = useState("");
  const [refresh, setRefresh] = useState(0);
  const queueRequest = useRef<AbortController | null>(null);
  const selected = branch || branches?.[0]?.id || "";
  const base = staff && selected ? "/tenants/" + staff.tenantId + "/branches/" + selected + "/pickup" : "";

  useEffect(() => {
    if (!base || !staff) return;
    const abort = new AbortController();
    queueRequest.current = abort;
    const path = base + "/queue" + (lookup ? "?" + new URLSearchParams({pickupNumber: lookup}) : "");
    let timer: number | undefined;
    async function load() {
      try {
        const result = await pickupRequest<PickupOrder[]>(path, {
          headers: {Authorization: "Bearer " + staff!.token}, signal: abort.signal,
        });
        if (!abort.signal.aborted) { setOrders(result); setError(""); }
      } catch (e) {
        if (!abort.signal.aborted) setError(e instanceof Error ? e.message : "Could not refresh pickup orders.");
      } finally {
        if (!abort.signal.aborted) {
          setLoading(false);
          timer = window.setTimeout(load, document.hidden ? 12000 : 3500);
        }
      }
    }
    void load();
    return () => { abort.abort(); window.clearTimeout(timer); };
  }, [base, staff, lookup, refresh]);

  function showQueue(nextLookup: string) {
    queueRequest.current?.abort();
    setOrders([]);
    setError("");
    setActionError("");
    setLoading(true);
    setLookup(nextLookup);
    setRefresh(current => current + 1);
  }

  async function advance(item: PickupItem) {
    if (!staff || !base || busy || item.status === "COLLECTED") return;
    const status: PickupItem["status"] = item.status === "READY" ? "COLLECTED" : "READY";
    setBusy(item.id);
    setActionError("");
    queueRequest.current?.abort();
    try {
      await pickupRequest(base + "/items/" + item.id + "?status=" + status, {
        method: "PATCH", headers: {Authorization: "Bearer " + staff.token},
      });
      setOrders(current => current.map(order => ({
        ...order, items: order.items.map(line => line.id === item.id ? {...line, status} : line),
      })).filter(order => lookup || order.items.some(line => line.status !== "COLLECTED")));
    } catch (e) { setActionError(e instanceof Error ? e.message : "Could not update the item."); }
    finally {
      setRefresh(current => current + 1);
      setBusy("");
    }
  }

  return <main className="mx-auto max-w-6xl p-4 sm:p-8">
    <h1 className="text-3xl font-black">Pickup orders</h1>
    <p className="mt-2 text-sm text-[#49615e]">Match the pickup number on the guest’s order screen before handing over their ready items.</p>
    {!!branches?.length && <label className="mt-4 block max-w-sm font-semibold">Branch
      <OrviloSelect value={selected} disabled={!!busy} onChange={e => {
        setBranch(e.target.value);
        setPickupNumber("");
        showQueue("");
      }} className="mt-2 w-full rounded-lg border bg-white p-3">
        {branches.map(item => <option value={item.id} key={item.id}>{item.name}</option>)}
      </OrviloSelect>
    </label>}
    {base && <form className="mt-5 max-w-sm" onSubmit={e => {
      e.preventDefault();
      if (!busy && pickupNumber.trim()) showQueue(pickupNumber.trim());
    }}>
      <label htmlFor="pickup-number" className="font-semibold">Find by pickup number</label>
      <div className="mt-2 flex gap-2">
        <input id="pickup-number" type="search" value={pickupNumber} maxLength={21}
          autoComplete="off" placeholder="e.g. P042" onChange={e => setPickupNumber(e.target.value)}
          className="min-w-0 flex-1 rounded-lg border bg-white px-3 py-2" />
        <button type="submit" disabled={!!busy || !pickupNumber.trim()}
          className="inline-flex items-center gap-2 rounded-lg bg-[#213d32] px-3 py-2 text-sm font-bold text-white disabled:opacity-50">
          <Search size={16} aria-hidden="true" /> Find
        </button>
      </div>
      {lookup && <button type="button" disabled={!!busy} onClick={() => {
        setPickupNumber("");
        showQueue("");
      }} className="mt-2 min-h-11 text-sm font-semibold text-[#213d32] underline disabled:opacity-50">Show active orders</button>}
    </form>}
    {error && <p className="mt-4 text-red-800" role="alert">{error}</p>}
    {actionError && <p className="mt-4 text-red-800" role="alert">{actionError}</p>}
    {loading && base && <p className="mt-6" role="status">Loading pickup orders…</p>}
    {!loading && !orders.length && !error && <p className="mt-6" role="status">
      {lookup ? "No paid order matches that pickup number at this branch." : "No active pickup orders."}
    </p>}
    <div className="mt-6 grid gap-4 lg:grid-cols-2">{orders.map(order => <article className="rounded-2xl border bg-white p-4" key={order.id}>
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-xl font-black">#{order.pickupNumber}</h2>
        {pickupIsCollected(order) && <span className="rounded-full bg-emerald-50 px-3 py-1 text-sm font-semibold text-emerald-900">
          Already collected
        </span>}
      </div>
      {order.notes && <p className="mt-2 whitespace-pre-wrap break-words text-sm">Special instructions: {order.notes}</p>}
      <ul className="mt-2 divide-y">{order.items.map(item => <li className="flex items-center justify-between gap-3 py-3" key={item.id}>
        <div><p className="font-semibold">{item.quantity} × {item.name}</p><p className="text-sm text-[#49615e]">{pickupStatus[item.status]}{item.status === "PREPARING" && " · " + item.prepMinutes + " min prep"}</p></div>
        {item.status !== "COLLECTED" && <button type="button" disabled={!!busy} onClick={() => void advance(item)} className="rounded-xl bg-[#213d32] px-3 py-2 text-sm font-bold text-white disabled:opacity-50">
          {busy === item.id ? "Updating…" : item.status === "READY" ? "Mark collected" : "Mark ready"}
        </button>}
      </li>)}</ul>
    </article>)}</div>
  </main>;
}
