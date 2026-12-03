"use client";

import {useEffect, useState} from "react";
import Link from "next/link";
import OrviloSelect from "@/components/ui/orvilo-select";
import {pickupMoney, pickupRequest, pickupStatus, type PickupBranch, type PickupOrder} from "@/lib/pickup";

type Workspace = {tenant: string; token: string; branches: PickupBranch[]};
type OrdersResult = {path: string; orders: PickupOrder[]; error?: string};

export default function OwnerPickupOrders() {
  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [workspaceError, setWorkspaceError] = useState("");
  const [branch, setBranch] = useState("");
  const [collected, setCollected] = useState(false);
  const [result, setResult] = useState<OrdersResult | null>(null);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    const abort = new AbortController();
    async function loadBranches() {
      try {
        const token = localStorage.getItem("restaurantos_access_token");
        const tenant = JSON.parse(localStorage.getItem("restaurantos_user") ?? "{}").memberships?.[0]?.tenantId;
        if (!token || !tenant) throw new Error("Sign in to view pickup orders.");
        const branches = await pickupRequest<PickupBranch[]>("/tenants/" + encodeURIComponent(tenant) + "/branches", {
          headers: {Authorization: "Bearer " + token}, signal: abort.signal,
        });
        if (abort.signal.aborted) return;
        const requested = new URLSearchParams(window.location.search).get("branch");
        setWorkspace({tenant, token, branches});
        setBranch(branches.find(option => option.id === requested)?.id ?? branches[0]?.id ?? "");
      } catch (error) {
        if (!abort.signal.aborted) setWorkspaceError(error instanceof Error ? error.message : "Could not load your branches.");
      }
    }
    void loadBranches();
    return () => abort.abort();
  }, []);

  const path = workspace && branch
    ? "/tenants/" + encodeURIComponent(workspace.tenant) + "/branches/" + encodeURIComponent(branch) + "/pickup/orders?collected=" + collected
    : "";

  useEffect(() => {
    if (!path || !workspace) return;
    const abort = new AbortController();
    let timer: number | undefined;
    const authorization = "Bearer " + workspace.token;
    async function loadOrders() {
      try {
        const orders = await pickupRequest<PickupOrder[]>(path, {headers: {Authorization: authorization}, signal: abort.signal});
        if (!abort.signal.aborted) setResult({path, orders});
      } catch (error) {
        if (!abort.signal.aborted) setResult(previous => ({
          path,
          orders: previous?.path === path ? previous.orders : [],
          error: error instanceof Error ? error.message : "Could not load orders.",
        }));
      } finally {
        if (!abort.signal.aborted && !collected) timer = window.setTimeout(loadOrders, document.hidden ? 15000 : 5000);
      }
    }
    void loadOrders();
    return () => { abort.abort(); window.clearTimeout(timer); };
  }, [path, workspace, collected, reload]);

  const current = result?.path === path ? result : null;
  const error = workspaceError || current?.error;
  const orders = current?.orders ?? [];
  return <main className="mx-auto max-w-6xl p-4 sm:p-8">
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-3xl font-black tracking-tight">Pickup orders</h1>
        <p className="mt-2 text-sm text-[#56625a]">View paid self-service orders and their pickup status.</p>
      </div>
      <Link href="/owner/pickup" className="inline-flex min-h-10 items-center font-bold text-[#213d32] underline underline-offset-4">Self-service setup</Link>
    </div>
    {!!workspace?.branches.length && <div className="mb-5 max-w-sm">
      <label htmlFor="pickup-orders-branch" className="mb-1.5 block text-sm font-bold">Branch</label>
      <OrviloSelect id="pickup-orders-branch" value={branch} onChange={event => {
        setResult(null);
        setBranch(event.target.value);
      }} className="w-full rounded-xl border bg-white p-3">
        {workspace.branches.map(option => <option key={option.id} value={option.id}>{option.name}</option>)}
      </OrviloSelect>
    </div>}
    {path && <div role="group" aria-label="Order status" className="mb-5 inline-flex gap-1 rounded-xl border bg-white p-1">
      {[false, true].map(showCollected => <button key={String(showCollected)} type="button" aria-pressed={collected === showCollected}
        onClick={() => { if (collected !== showCollected) { setResult(null); setCollected(showCollected); } }}
        className={"min-h-10 rounded-lg px-4 text-sm font-bold " + (collected === showCollected ? "bg-[#213d32] text-white" : "text-[#213d32]")}>
        {showCollected ? "Collected" : "Active"}
      </button>)}
    </div>}
    {error && <div className="mb-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800" role="alert">
      {error}
      {path && <button type="button" className="ml-3 font-bold underline" onClick={() => setReload(value => value + 1)}>Retry</button>}
    </div>}
    {!error && (!workspace || (path && !current)) && <p role="status">Loading pickup orders…</p>}
    {workspace && !workspace.branches.length && <p>No branches are available for this restaurant.</p>}
    {current && !error && !orders.length && <p className="rounded-xl border bg-white p-5 text-sm text-[#56625a]">
      {collected ? "No collected pickup orders yet." : "No active paid pickup orders."}
    </p>}
    <div className="grid gap-4 lg:grid-cols-2">
      {orders.map(order => <article key={order.id} className="rounded-2xl border bg-white p-4">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="text-xl font-black">Pickup #{order.pickupNumber}</h2>
          <strong className="text-sm tabular-nums">{pickupMoney(order.amountPaise)}</strong>
        </div>
        {order.paidAt && <p className="mt-1 text-xs text-[#56625a]">
          Paid {new Date(order.paidAt).toLocaleString("en-IN", {dateStyle: "medium", timeStyle: "short"})}
        </p>}
        <ul className="mt-3 divide-y border-t">
          {order.items.map(item => <li key={item.id} className="flex justify-between gap-3 py-2 text-sm">
            <span>{item.quantity} × {item.name}</span>
            <span className="shrink-0 text-[#56625a]">{pickupStatus[item.status]}</span>
          </li>)}
        </ul>
      </article>)}
    </div>
  </main>;
}
