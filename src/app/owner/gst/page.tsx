"use client";

import {useCallback, useEffect, useRef, useState, type FormEvent} from "react";
import {useRouter} from "next/navigation";
import {Download} from "lucide-react";
import OrviloSelect from "@/components/ui/orvilo-select";
import {readCheckout} from "@/lib/checkout";
import {gstInvoiceDate, gstMonth, gstRegisterCsv, type GstRegister, type GstScheme, type GstSettings} from "@/lib/gst";
import {pickupApi, pickupMoney} from "@/lib/pickup";
import {initialWorkspaceBranch} from "@/lib/workspace-branch";
import {workspaceFetch} from "@/lib/workspace-fetch";

type Branch = {id: string; name: string};
type Form = {enabled: boolean; scheme: GstScheme; gstin: string; legalName: string; address: string; rate: string;
  pricesIncludeTax: boolean; invoicePrefix: string};
const blank: Form = {enabled: false, scheme: "REGULAR", gstin: "", legalName: "", address: "", rate: "5",
  pricesIncludeTax: false, invoicePrefix: "INV"};
const field = "mt-1 w-full rounded-xl border bg-white p-2.5 text-sm font-normal";
const panel = "rounded-2xl border bg-white p-5";
const button = "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 text-sm font-bold disabled:opacity-50";
const message = (error: unknown, fallback: string) => error instanceof Error ? error.message : fallback;

function formFrom({enabled, profile}: GstSettings): Form {
  if (!profile) return {...blank, enabled};
  return {enabled, scheme: profile.scheme, gstin: profile.gstin, legalName: profile.legalName, address: profile.address,
    rate: profile.scheme === "COMPOSITION" ? "5" : String(Number(profile.rate)),
    pricesIncludeTax: profile.scheme === "REGULAR" && profile.pricesIncludeTax, invoicePrefix: profile.invoicePrefix};
}

export default function GstPage() {
  const router = useRouter();
  const [session, setSession] = useState<{token: string; tenant: string} | null>(null);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [branch, setBranch] = useState("");
  const [error, setError] = useState("");
  const request = useCallback(async (path: string, options: RequestInit = {}) => readCheckout(await workspaceFetch(
    pickupApi + "/api/v1/tenants/" + session?.tenant + path,
    {...options, cache: "no-store", headers: {Authorization: "Bearer " + session?.token, ...options.headers}})), [session]);

  useEffect(() => {
    try {
      const token = localStorage.getItem("restaurantos_access_token");
      const tenant = JSON.parse(localStorage.getItem("restaurantos_user") || "{}").memberships?.[0]?.tenantId;
      if (!token || !tenant) throw new Error("Sign in required");
      setSession({token, tenant});
    } catch {
      router.replace("/login");
    }
  }, [router]);
  useEffect(() => {
    if (!session) return;
    const abort = new AbortController();
    request("/branches", {signal: abort.signal}).then((rows: Branch[]) => {
      setBranches(rows);
      setBranch(initialWorkspaceBranch(rows));
    }).catch(cause => {if (!abort.signal.aborted) setError(message(cause, "Could not load branches."));});
    return () => abort.abort();
  }, [session, request]);

  return <main className="mx-auto max-w-5xl space-y-5 p-4 text-[#202920] sm:p-8">
    <div className="flex flex-wrap items-end justify-between gap-3 !p-0">
      <div>
        <h1 className="text-2xl font-extrabold">GST & invoices</h1>
        <p className="mt-1 max-w-xl text-sm text-[#657168]">Add GST to guest bills and give every paid bill an invoice number.
          Ask your accountant to confirm these details before you switch it on.</p>
      </div>
      {branches.length > 0 && <label className="text-xs font-semibold">Branch
        <OrviloSelect className={field} value={branch} onChange={event => setBranch(event.target.value)}>
          {branches.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
        </OrviloSelect>
      </label>}
    </div>
    {error && <p role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-800">{error}</p>}
    {branch && <GstDetails key={"details-" + branch} branch={branch} request={request}/>}
    {branch && <InvoiceRegister key={"register-" + branch} branch={branch} request={request}/>}
  </main>;
}

type Request = (path: string, options?: RequestInit) => Promise<unknown>;

function GstDetails({branch, request}: {branch: string; request: Request}) {
  const [form, setForm] = useState<Form | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{error: boolean; text: string} | null>(null);
  const saving = useRef(false);
  const path = "/gst/settings?branchId=" + encodeURIComponent(branch);
  useEffect(() => {
    const abort = new AbortController();
    request(path, {signal: abort.signal}).then(value => setForm(formFrom(value as GstSettings)))
      .catch(cause => {if (!abort.signal.aborted) setNotice({error: true, text: message(cause, "Could not load GST settings.")});});
    return () => abort.abort();
  }, [path, request]);
  const change = (update: Partial<Form>) => {setNotice(null); setForm(current => current && {...current, ...update});};

  async function save(event: FormEvent) {
    event.preventDefault();
    if (!form || saving.current) return;
    saving.current = true;
    setBusy(true);
    setNotice(null);
    try {
      const saved = await request(path, {method: "PUT", headers: {"Content-Type": "application/json"},
        body: JSON.stringify(form.enabled ? {...form, rate: form.scheme === "REGULAR" ? Number(form.rate) : null} : {enabled: false})});
      setForm(formFrom(saved as GstSettings));
      setNotice({error: false, text: form.enabled ? "GST details saved. They apply to new tables and new pickup orders."
        : "GST is off for new tables and new pickup orders."});
    } catch (cause) {
      setNotice({error: true, text: message(cause, "Could not save GST settings.")});
    } finally {
      saving.current = false;
      setBusy(false);
    }
  }

  return <form className={panel} onSubmit={event => void save(event)}>
    {!form ? !notice && <p role="status" className="text-sm">Loading GST settings…</p> : <fieldset disabled={busy} className="space-y-4">
      <label className="flex items-center gap-3 font-bold">
        <input type="checkbox" className="size-5" checked={form.enabled} onChange={event => change({enabled: event.target.checked})}/>
        This branch is registered for GST
      </label>
      {form.enabled && <div className="grid gap-4 text-xs font-semibold sm:grid-cols-2">
        <label>GST scheme
          <OrviloSelect className={field} value={form.scheme} disabled={busy} onChange={event => change({scheme: event.target.value as GstScheme})}>
            <option value="REGULAR">Regular (tax invoice)</option>
            <option value="COMPOSITION">Composition (bill of supply)</option>
          </OrviloSelect>
        </label>
        <label>GSTIN
          <input required maxLength={15} autoComplete="off" className={field} value={form.gstin}
            onChange={event => change({gstin: event.target.value.toUpperCase()})}/>
        </label>
        <label>Legal name on the GST certificate
          <input required maxLength={150} className={field} value={form.legalName} onChange={event => change({legalName: event.target.value})}/>
        </label>
        <label>Invoice prefix
          <input required maxLength={4} pattern="[A-Za-z0-9]{1,4}" title="1 to 4 letters or numbers" className={field}
            value={form.invoicePrefix} onChange={event => change({invoicePrefix: event.target.value.toUpperCase()})}/>
        </label>
        <label className="sm:col-span-2">Registered address
          <textarea required rows={2} maxLength={300} className={field} value={form.address} onChange={event => change({address: event.target.value.replace(/\n/g, " ")})}/>
        </label>
        {form.scheme === "REGULAR" ? <>
          <label>GST rate
            <OrviloSelect className={field} value={form.rate} disabled={busy} onChange={event => change({rate: event.target.value})}>
              <option value="5">5% (most restaurants)</option>
              <option value="18">18% (some hotel restaurants)</option>
            </OrviloSelect>
          </label>
          <label>Menu prices
            <OrviloSelect className={field} value={form.pricesIncludeTax ? "included" : "added"} disabled={busy}
              onChange={event => change({pricesIncludeTax: event.target.value === "included"})}>
              <option value="added">GST is added to menu prices</option>
              <option value="included">Menu prices already include GST</option>
            </OrviloSelect>
          </label>
        </> : <p className="font-normal text-[#657168] sm:col-span-2">Guests are not charged GST. Receipts say “Bill of supply”.</p>}
        <p className="font-normal text-[#657168] sm:col-span-2">Invoice numbers look like {form.invoicePrefix || "INV"}/2627/000001 and
          start again each April. Use a different prefix for each branch if you want separate numbering.</p>
      </div>}
      <button type="submit" className={button + " bg-[#213d32] text-white"}>{busy ? "Saving…" : "Save GST settings"}</button>
    </fieldset>}
    {notice && <p role={notice.error ? "alert" : "status"}
      className={"mt-4 rounded-xl p-3 text-sm " + (notice.error ? "bg-red-50 text-red-800" : "bg-green-50 text-green-900")}>{notice.text}</p>}
  </form>;
}

function InvoiceRegister({branch, request}: {branch: string; request: Request}) {
  const [month, setMonth] = useState(() => gstMonth());
  const [data, setData] = useState<GstRegister | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    setData(null);
    setError("");
    if (!month) return;
    const abort = new AbortController();
    request("/gst/invoices?" + new URLSearchParams({branchId: branch, month}), {signal: abort.signal})
      .then(value => {if (!abort.signal.aborted) setData(value as GstRegister);})
      .catch(cause => {if (!abort.signal.aborted) setError(message(cause, "Could not load invoices."));});
    return () => abort.abort();
  }, [branch, month, request]);
  function download() {
    if (!data) return;
    const url = URL.createObjectURL(new Blob(["\uFEFF" + gstRegisterCsv(data.invoices)], {type: "text/csv;charset=utf-8"}));
    const link = document.createElement("a");
    link.href = url;
    link.download = "gst-invoices-" + month + ".csv";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  const totals: [string, number][] = data ? [["Taxable value", data.taxablePaise], ["CGST", data.cgstPaise],
    ["SGST / UTGST", data.sgstPaise], ["Invoice total", data.totalPaise], ["Refunded", data.refundedPaise]] : [];
  return <section className={panel}>
    <div className="flex flex-wrap items-end justify-between gap-3">
      <h2 className="text-lg font-bold">Invoices by month</h2>
      <div className="flex flex-wrap items-end gap-2">
        <label className="text-xs font-semibold">Month
          <input type="month" className={field} max={gstMonth()} value={month} onChange={event => setMonth(event.target.value)}/>
        </label>
        <button type="button" className={button + " border bg-white"} disabled={!data?.invoices.length} onClick={download}>
          <Download size={16} aria-hidden/> Download CSV</button>
      </div>
    </div>
    {error && <p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-800">{error}</p>}
    {!data && !error && month && <p role="status" className="mt-4 text-sm">Loading invoices…</p>}
    {data && !data.invoices.length && <p className="mt-4 text-sm text-[#657168]">No invoices for this month.</p>}
    {!!data?.invoices.length && <>
      <dl className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-5">
        {totals.map(([label, value]) => <div key={label} className="rounded-xl bg-[#edf0e9] p-3">
          <dt className="text-xs text-[#657168]">{label}</dt><dd className="font-bold tabular-nums">{pickupMoney(value)}</dd></div>)}
      </dl>
      {data.refundedPaise > 0 && <p className="mt-3 text-xs text-[#657168]">Refunds are not taken off the invoice amounts.
        Ask your accountant about credit notes.</p>}
      <div className="mt-4 max-h-[32rem] overflow-auto">
        <table className="w-full min-w-[40rem] text-left text-sm">
          <thead className="sticky top-0 bg-white text-xs text-[#657168]"><tr>
            {["Invoice", "Date", "Bill", "Taxable", "GST", "Total"].map((label, index) =>
              <th key={label} scope="col" className={"border-b py-2 pr-3 " + (index > 2 ? "text-right" : "")}>{label}</th>)}
          </tr></thead>
          <tbody>{data.invoices.slice(0, 200).map(row => <tr key={row.invoiceNumber} className="border-b last:border-0">
            <td className="py-2 pr-3 font-semibold">{row.invoiceNumber}</td>
            <td className="whitespace-nowrap pr-3">{gstInvoiceDate(row.issuedAt)}</td>
            <td className="pr-3">{row.reference}</td>
            <td className="pr-3 text-right tabular-nums">{pickupMoney(row.taxablePaise)}</td>
            <td className="pr-3 text-right tabular-nums">{pickupMoney(row.cgstPaise + row.sgstPaise)}</td>
            <td className="pr-3 text-right tabular-nums">{pickupMoney(row.totalPaise)}
              {row.refundedPaise > 0 && <span className="block text-xs">Refunded {pickupMoney(row.refundedPaise)}</span>}</td>
          </tr>)}</tbody>
        </table>
      </div>
      {data.invoices.length > 200 && <p className="mt-3 text-xs text-[#657168]">Showing the first 200 of {data.invoices.length} invoices. The CSV has all of them.</p>}
    </>}
  </section>;
}
