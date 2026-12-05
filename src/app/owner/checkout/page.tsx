"use client";

import {useContext, useEffect, useState} from "react";
import CheckoutWorkspace from "@/components/checkout-workspace";
import PickupPaymentsWorkspace from "@/components/pickup-payments-workspace";
import {OwnerServiceContext} from "@/lib/owner-service-context";
import {pickupRequest, type PickupBranch} from "@/lib/pickup";

export default function OwnerCheckout() {
  const service = useContext(OwnerServiceContext);
  if (!service) return null;
  return service === "SELF_SERVICE_DINE_IN" ? <OwnerPickupPayments/> : <CheckoutWorkspace/>;
}

function OwnerPickupPayments() {
  const [workspace, setWorkspace] = useState<{tenant: string; token: string; branches: PickupBranch[]}>();
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    const abort = new AbortController();
    async function load() {
      try {
        const token = localStorage.getItem("restaurantos_access_token");
        const tenant = JSON.parse(localStorage.getItem("restaurantos_user") ?? "{}").memberships?.[0]?.tenantId;
        if (!token || !tenant) throw new Error("Sign in to open payments.");
        const branches = await pickupRequest<PickupBranch[]>("/tenants/" + encodeURIComponent(tenant) + "/branches", {
          headers: {Authorization: "Bearer " + token}, signal: abort.signal,
        });
        if (!abort.signal.aborted) setWorkspace({tenant, token, branches});
      } catch (e) {
        if (!abort.signal.aborted) setError(e instanceof Error ? e.message : "Unable to load branches.");
      }
    }
    void load();
    return () => abort.abort();
  }, [retry]);

  if (workspace) return <PickupPaymentsWorkspace {...workspace}/>;
  return <main className="p-6">
    {error ? <><p role="alert" className="text-red-800">{error}</p>
      <button type="button" className="mt-3 rounded-lg border bg-white px-4 py-2" onClick={() => {
        setError("");
        setRetry(value => value + 1);
      }}>Retry</button></> : <p role="status">Loading branches…</p>}
  </main>;
}
