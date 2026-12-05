"use client";

import {useEffect, useState, type FormEvent} from "react";
import OrviloSelect from "@/components/ui/orvilo-select";
import {pickupMoney, pickupRequest} from "@/lib/pickup";

type Payment = {source: "TABLE" | "PICKUP" | "COUNTER"; id: string; orderReference: string;
  paymentReference: string | null; channel: "CASH" | "ELECTRONIC"; amountPaise: number; confirmedAt: string};
type Refund = {id: string; paymentId: string; source: Payment["source"]; channel: Payment["channel"];
  amountPaise: number; status: RefundStatus; reference: string | null; reason: keyof typeof refundReasons};
type RefundStatus = "REQUESTED" | "PROCESSING" | "COMPLETED" | "FAILED";
const labels: Record<RefundStatus, string> = {
  REQUESTED: "Requested", PROCESSING: "Processing", COMPLETED: "Completed", FAILED: "Failed",
};
const refundReasons = {
  CUSTOMER_REQUEST: "Customer request", ORDER_ISSUE: "Order issue",
  DUPLICATE_PAYMENT: "Duplicate payment", OTHER: "Other",
};
const fields = [
  ["electronicPaise", "Electronic payments"], ["cashPaise", "Cash payments"],
  ["electronicRefundsPaise", "Electronic refunds"], ["cashRefundsPaise", "Cash refunds"],
] as const;
type Amounts = Record<typeof fields[number][0], number>;
type UnconfirmedCheckout = {checkoutId: string; gatewayOrderId: string | null; amountPaise: number; submittedAt: string};
type UnmatchedCapture = {gatewayPaymentId: string; gatewayOrderId: string; amountPaise: number;
  currency: string; observedAt: string; possibleDuplicate: boolean};
type Report = {totals: Amounts & {grossPaise: number; discountsPaise: number; pendingRefunds: number; unmatchedCaptures: number};
  observation: (Amounts & {reference: string; recordedAt: string}) | null;
  payments: Payment[]; refunds: Refund[]; morePayments: boolean; moreRefunds: boolean;
  unconfirmedCheckouts?: UnconfirmedCheckout[]; moreUnconfirmedCheckouts?: boolean; unmatchedCaptures?: UnmatchedCapture[]};

const button = "inline-flex min-h-10 items-center justify-center rounded-xl border border-[#dce3d8] bg-white px-3 py-2 text-sm font-bold text-[#213d32] disabled:opacity-50";
const solid = button + " !bg-[#213d32] !text-white";
const input = "mt-1 block min-w-0 w-full rounded-lg border border-[#dce3d8] bg-white px-2.5 py-2 text-sm text-[#202c25]";

function localInput(date: Date) {
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
}

function paise(value: FormDataEntryValue | null) {
  if (typeof value !== "string" || !/^\d{1,12}(\.\d{1,2})?$/.test(value)) {
    throw new Error("Enter each amount in rupees with up to two decimal places.");
  }
  const [whole, fraction = ""] = value.split(".");
  return Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
}

export default function BranchCloseout({tenant, branch, token, initiallyOpen = false}: {
  tenant: string; branch: string; token: string; initiallyOpen?: boolean;
}) {
  const [open, setOpen] = useState(initiallyOpen);
  return <details open={open} className="my-4 rounded-2xl border border-[#dfe4da] bg-white p-4" onToggle={event => setOpen(event.currentTarget.open)}>
    <summary className="cursor-pointer text-base font-extrabold">Refunds and shift closeout</summary>
    {open && <CloseoutPanel tenant={tenant} branch={branch} token={token}/>}
  </details>;
}

function CloseoutPanel({tenant, branch, token}: {tenant: string; branch: string; token: string}) {
  const [windowDates, setWindowDates] = useState(() => {
    const now = new Date();
    const midnight = new Date(now);
    midnight.setHours(0, 0, 0, 0);
    return {from: localInput(midnight), to: localInput(new Date(now.getTime() + 60_000))};
  });
  const [report, setReport] = useState<Report | null>(null);
  const [paymentPage, setPaymentPage] = useState(0);
  const [refundPage, setRefundPage] = useState(0);
  const [version, setVersion] = useState(0);
  const [selectedPayment, setSelectedPayment] = useState<{payment: Payment; requestId: string} | null>(null);
  const [selectedRefund, setSelectedRefund] = useState<Refund | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const base = "/tenants/" + encodeURIComponent(tenant) + "/branches/" + encodeURIComponent(branch) + "/closeout";

  useEffect(() => {
    const abort = new AbortController();
    const query = new URLSearchParams({
      from: new Date(windowDates.from).toISOString(), to: new Date(windowDates.to).toISOString(),
      paymentPage: String(paymentPage), refundPage: String(refundPage),
    });
    pickupRequest<Report>(base + "?" + query, {signal: abort.signal, headers: {Authorization: "Bearer " + token}})
      .then(value => { if (!abort.signal.aborted) setReport(value); })
      .catch(e => { if (!abort.signal.aborted) setError(e.message); });
    return () => abort.abort();
  }, [base, token, windowDates, paymentPage, refundPage, version]);

  function loadShift(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const from = String(form.get("from")), to = String(form.get("to"));
    const duration = Date.parse(to) - Date.parse(from);
    if (!(duration > 0 && duration <= 86_400_000)) {
      setError("Choose a shift of up to 24 hours.");
      return;
    }
    setError("");
    setNotice("");
    setReport(null);
    setSelectedPayment(null);
    setSelectedRefund(null);
    setPaymentPage(0);
    setRefundPage(0);
    setWindowDates({from, to});
  }

  async function submit(event: FormEvent<HTMLFormElement>, action: "request" | "update" | "observation") {
    event.preventDefault();
    if (busy) return;
    const form = new FormData(event.currentTarget);
    setError("");
    setNotice("");
    setBusy(true);
    try {
      let path = "/observations", method = "POST";
      let body: Record<string, unknown>;
      if (action === "request" && selectedPayment) {
        const {payment, requestId} = selectedPayment;
        path = "/refunds";
        body = {id: requestId, source: payment.source, paymentId: payment.id,
          amountPaise: paise(form.get("amount")), reason: form.get("reason")};
      } else if (action === "update" && selectedRefund) {
        path = "/refunds/" + selectedRefund.id;
        method = "PATCH";
        const status = form.get("status");
        const recordedTime = form.get("completedAt");
        body = {status, reference: String(form.get("reference") ?? "").trim() || null,
          completedAt: status === "COMPLETED" && recordedTime ? new Date(String(recordedTime)).toISOString() : null};
      } else {
        body = {from: new Date(windowDates.from).toISOString(), to: new Date(windowDates.to).toISOString(),
          ...Object.fromEntries(fields.map(([key]) => [key, paise(form.get(key))])),
          reference: String(form.get("reference") ?? "").trim()};
      }
      await pickupRequest(base + path, {method, body: JSON.stringify(body),
        headers: {"Content-Type": "application/json", Authorization: "Bearer " + token}});
      setSelectedPayment(null);
      setSelectedRefund(null);
      setVersion(value => value + 1);
      setNotice(action === "observation" ? "Shift comparison saved." : "Refund record saved.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save this record.");
    } finally {
      setBusy(false);
    }
  }

  const difference = report?.observation && fields.some(([key]) => report.totals[key] !== report.observation?.[key]);
  const unresolved = report && (report.totals.pendingRefunds > 0 || report.totals.unmatchedCaptures > 0);
  const unmatched = report?.unmatchedCaptures ?? [];
  const unconfirmed = report?.unconfirmedCheckouts ?? [];
  return <div className="mt-4 space-y-5">
    <form onSubmit={loadShift} className="flex flex-wrap items-end gap-3">
      <label className="text-xs font-semibold">Shift start<input name="from" type="datetime-local" required defaultValue={windowDates.from} className={input}/></label>
      <label className="text-xs font-semibold">Shift end<input name="to" type="datetime-local" required defaultValue={windowDates.to} className={input}/></label>
      <button className={button} disabled={busy}>Load shift</button>
    </form>
    {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">{error}</p>}
    {notice && <p role="status" className="text-sm font-semibold text-green-800">{notice}</p>}
    {!report && !error && <p role="status" className="text-sm text-[#56625a]">Loading shift…</p>}
    {report && <>
      <section aria-label="Shift totals" className="space-y-3 rounded-xl bg-[#f2f5ef] p-4 text-sm">
        <div className="grid grid-cols-2 gap-3">
          <div>Gross paid sales <strong className="block">{pickupMoney(report.totals.grossPaise)}</strong></div>
          <div>Redeemed discounts <strong className="block">{pickupMoney(report.totals.discountsPaise)}</strong></div>
        </div>
        <p className="font-bold">{report.observation
          ? difference || unresolved ? "Needs review" : "Matched" : "Awaiting shift comparison"}</p>
        {unresolved && <p>{report.totals.pendingRefunds} open refunds · {report.totals.unmatchedCaptures} unmatched captures</p>}
        <ul className="divide-y divide-[#dfe4da]">
          {fields.map(([key, label]) => <li key={key} className="flex flex-wrap justify-between gap-2 py-2">
            <span>{label}</span><span><b>{pickupMoney(report.totals[key])}</b>
              {report.observation && <> · Difference {pickupMoney(report.totals[key] - report.observation[key])}</>}</span>
          </li>)}
        </ul>
        {report.observation && <p className="break-all text-xs text-[#56625a]">Compared with {report.observation.reference} · {new Date(report.observation.recordedAt).toLocaleString()}</p>}
      </section>
      {(unmatched.length > 0 || unconfirmed.length > 0) && <section aria-labelledby="closeout-exceptions" className="space-y-4">
        <div>
          <h3 id="closeout-exceptions" className="font-extrabold">Pickup payment exceptions</h3>
          <p className="mt-1 text-sm text-[#56625a]">Verify the merchant record before asking a guest to pay again.</p>
        </div>
        {unmatched.length > 0 && <ul className="divide-y rounded-xl border border-amber-200 bg-amber-50 px-3">
          {unmatched.map(capture => <li key={capture.gatewayPaymentId} className="flex flex-wrap justify-between gap-2 py-3 text-sm">
            <div>
              <p className="font-bold text-amber-900">{capture.possibleDuplicate ? "Possible duplicate capture" : "Unmatched capture"}</p>
              <p className="break-all">Payment {capture.gatewayPaymentId}</p>
              <p className="break-all text-xs text-[#56625a]">Gateway order {capture.gatewayOrderId}</p>
            </div>
            <div className="text-right">
              <p className="font-bold">{capture.currency === "INR" ? pickupMoney(capture.amountPaise) : `${capture.amountPaise} ${capture.currency} minor units`}</p>
              <p className="text-xs text-[#56625a]">{new Date(capture.observedAt).toLocaleString()}</p>
            </div>
          </li>)}
        </ul>}
        {report.totals.unmatchedCaptures > unmatched.length && unmatched.length > 0 &&
          <p className="text-xs text-[#56625a]">Showing {unmatched.length} of {report.totals.unmatchedCaptures} captures. Choose a shorter time range to review the rest.</p>}
        {unconfirmed.length > 0 && <div className="rounded-xl border p-3 text-sm">
          <h4 className="font-bold">Checkout started · payment unconfirmed</h4>
          <p className="mt-1 text-xs text-[#56625a]">These checkouts may have been abandoned. They stay outside confirmed sales and the kitchen queue.</p>
          <ul className="mt-2 divide-y">
            {unconfirmed.map(checkout => <li key={checkout.checkoutId} className="flex flex-wrap justify-between gap-2 py-2">
              <span className="break-all">{checkout.gatewayOrderId ?? checkout.checkoutId}</span>
              <span className="text-right"><b>{pickupMoney(checkout.amountPaise)}</b>
                <span className="block text-xs text-[#56625a]">{new Date(checkout.submittedAt).toLocaleString()}</span></span>
            </li>)}
          </ul>
          {report.moreUnconfirmedCheckouts && <p className="text-xs text-[#56625a]">Showing the latest {unconfirmed.length} checkouts. Choose a shorter time range to review the rest.</p>}
        </div>}
      </section>}
      <details className="rounded-xl border p-3">
        <summary className="cursor-pointer text-sm font-bold">Record merchant and till totals</summary>
        <form onSubmit={event => void submit(event, "observation")} className="mt-3 grid gap-3 sm:grid-cols-2">
          <p className="text-xs text-[#56625a] sm:col-span-2">Use transaction totals for this shift before fees, and record refunds separately.</p>
          {fields.map(([key, label]) => <label key={key} className="text-xs font-semibold">{label} (₹)
            <input name={key} type="number" min="0" step="0.01" required className={input}/>
          </label>)}
          <label className="text-xs font-semibold">Merchant report or till reference<input name="reference" maxLength={120} required className={input}/></label>
          <button className={solid + " self-end"} disabled={busy}>Save comparison</button>
        </form>
      </details>
      <section aria-label="Refund requests" className="space-y-2">
        <h3 className="font-extrabold">Refund requests</h3>
        {!report.refunds.length && <p className="text-sm text-[#56625a]">No refund requests for this shift.</p>}
        {report.refunds.map(refund => <div key={refund.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3 text-sm">
          <div><b>{pickupMoney(refund.amountPaise)} · {labels[refund.status]}</b>
            <p className="text-xs text-[#56625a]">{refundReasons[refund.reason]}</p>
            <p className="break-all text-xs text-[#56625a]">{refund.reference ?? refund.id}</p></div>
          {["REQUESTED", "PROCESSING"].includes(refund.status) && <button className={button} disabled={busy}
            onClick={() => {setSelectedPayment(null); setSelectedRefund(refund);}}>Update refund</button>}
        </div>)}
        {(refundPage > 0 || report.moreRefunds) && <div className="flex gap-2">
          <button className={button} disabled={refundPage === 0 || busy} onClick={() => setRefundPage(value => value - 1)}>Previous refunds</button>
          <button className={button} disabled={!report.moreRefunds || busy} onClick={() => setRefundPage(value => value + 1)}>More refunds</button>
        </div>}
        {selectedRefund && <form key={selectedRefund.id} onSubmit={event => void submit(event, "update")} className="space-y-3 rounded-xl bg-[#f2f5ef] p-3">
          <p className="text-xs text-[#56625a]">Record what happened in the merchant account or till. Mark completed after verifying the refund there.</p>
          <label className="block text-xs font-semibold">Status<OrviloSelect name="status" className={input} defaultValue={selectedRefund.status === "PROCESSING" ? "COMPLETED" : "PROCESSING"}>
            {selectedRefund.status === "REQUESTED" && <option value="PROCESSING">Processing</option>}
            <option value="COMPLETED">Completed</option><option value="FAILED">Failed</option>
          </OrviloSelect></label>
          <label className="block text-xs font-semibold">Refund or till reference
            <input name="reference" readOnly={!!selectedRefund.reference} defaultValue={selectedRefund.reference ?? ""} maxLength={120} className={input}/>
          </label>
          <label className="block text-xs font-semibold">Completion time (optional)
            <input name="completedAt" type="datetime-local" step="1" className={input}/>
            <span className="mt-1 block font-normal text-[#56625a]">For an earlier completed refund, enter the time shown in the merchant account or till.</span>
          </label>
          <button className={solid} disabled={busy}>Save refund status</button>
          <button type="button" className={button + " ml-2"} disabled={busy} onClick={() => setSelectedRefund(null)}>Cancel</button>
        </form>}
      </section>
      <section aria-label="Confirmed payments" className="space-y-2">
        <h3 className="font-extrabold">Confirmed payments</h3>
        {!report.payments.length && <p className="text-sm text-[#56625a]">No confirmed payments in this shift.</p>}
        {report.payments.map(payment => <div key={payment.source + payment.id} className="rounded-lg border p-3 text-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div><b>{payment.orderReference} · {pickupMoney(payment.amountPaise)}</b>
              <p className="break-all text-xs text-[#56625a]">{payment.channel === "CASH" ? "Cash" : "Electronic"}{payment.paymentReference ? " · " + payment.paymentReference : ""}</p></div>
            <button className={button} disabled={busy} onClick={() => {
              setSelectedRefund(null);
              setSelectedPayment({payment, requestId: crypto.randomUUID()});
            }}>Log refund request</button>
          </div>
          {selectedPayment?.payment.id === payment.id && selectedPayment.payment.source === payment.source &&
            <form key={selectedPayment.requestId} onSubmit={event => void submit(event, "request")} className="mt-3 space-y-3 rounded-xl bg-[#f2f5ef] p-3">
              <label className="block text-xs font-semibold">Refund amount (₹)<input name="amount" type="number" required min="0.01" step="0.01" max={payment.amountPaise / 100} className={input}/></label>
              <label className="block text-xs font-semibold">Reason<OrviloSelect name="reason" className={input}>
                <option value="CUSTOMER_REQUEST">Customer request</option><option value="ORDER_ISSUE">Order issue</option>
                <option value="DUPLICATE_PAYMENT">Duplicate payment</option><option value="OTHER">Other</option>
              </OrviloSelect></label>
              <button className={solid} disabled={busy}>Save request</button>
              <button type="button" className={button + " ml-2"} disabled={busy} onClick={() => setSelectedPayment(null)}>Cancel</button>
            </form>}
        </div>)}
        {(paymentPage > 0 || report.morePayments) && <div className="flex gap-2">
          <button className={button} disabled={paymentPage === 0 || busy} onClick={() => setPaymentPage(value => value - 1)}>Previous payments</button>
          <button className={button} disabled={!report.morePayments || busy} onClick={() => setPaymentPage(value => value + 1)}>More payments</button>
        </div>}
      </section>
    </>}
  </div>;
}
