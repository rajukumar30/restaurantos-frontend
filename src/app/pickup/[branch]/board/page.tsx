"use client";

import {useParams} from "next/navigation";
import {useEffect, useState} from "react";
import {pickupRequest} from "@/lib/pickup";

export default function PickupBoard() {
  const {branch} = useParams<{branch: string}>();
  const [numbers, setNumbers] = useState<string[]>([]);
  const [error, setError] = useState(false);
  useEffect(() => {
    const abort = new AbortController();
    let timer: number | undefined;
    async function refresh() {
      try {
        const result = await pickupRequest<string[]>("/public/pickup/" + encodeURIComponent(branch) + "/board", {signal: abort.signal});
        if (!abort.signal.aborted) { setNumbers(result); setError(false); }
      } catch {
        if (!abort.signal.aborted) setError(true);
      } finally {
        if (!abort.signal.aborted) timer = window.setTimeout(refresh, document.hidden ? 12000 : 4000);
      }
    }
    void refresh();
    return () => { abort.abort(); window.clearTimeout(timer); };
  }, [branch]);

  return <main className="min-h-screen bg-[#102f2e] p-8 text-[#fffdf4] sm:p-12">
    <h1 className="text-4xl font-black sm:text-6xl">Ready to collect</h1>
    {error && <p className="mt-4 text-amber-200" role="status">Updating pickup numbers…</p>}
    {numbers.length > 0 ? <ul className="mt-10 grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-6">
      {numbers.map(number => <li className="rounded-2xl bg-[#ffe19b] p-4 text-center text-4xl font-black text-[#17352a] sm:text-5xl" key={number}>{number}</li>)}
    </ul> : !error && <p className="mt-8 text-xl">Pickup numbers will appear here.</p>}
  </main>;
}
