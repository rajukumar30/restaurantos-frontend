"use client";

import {useState} from "react";
import BranchCloseout from "@/components/branch-closeout";
import OrviloSelect from "@/components/ui/orvilo-select";
import {initialWorkspaceBranch} from "@/lib/workspace-branch";
import type {PickupBranch} from "@/lib/pickup";

export default function PickupPaymentsWorkspace({tenant, token, branches}: {
  tenant: string; token: string; branches: PickupBranch[];
}) {
  const [selected, setSelected] = useState(() => initialWorkspaceBranch(branches));

  return <main className="mx-auto max-w-6xl p-4 sm:p-8">
    <h1 className="text-3xl font-black">Self-service payments</h1>
    <p className="mt-2 text-sm text-[#49615e]">Review payments, investigate exceptions and reconcile the shift.</p>
    {selected ? <>
      <label className="mt-4 block max-w-sm font-semibold">Branch
        <OrviloSelect value={selected} onChange={event => setSelected(event.target.value)}
          className="mt-2 w-full rounded-lg border bg-white p-3">
          {branches.map(item => <option value={item.id} key={item.id}>{item.name}</option>)}
        </OrviloSelect>
      </label>
      <BranchCloseout key={selected} tenant={tenant} branch={selected} token={token} initiallyOpen/>
    </> : <p className="mt-4 text-sm" role="status">No branches are available.</p>}
  </main>;
}
