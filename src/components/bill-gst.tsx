import {money} from "@/lib/checkout";
import type {BillGst} from "@/lib/gst";

/** GST lines for a table bill, shared by the guest and staff screens. */
export default function BillGstLines({gst}: {gst?: BillGst | null}) {
  if (!gst) return null;
  const half = Number(gst.rate) / 2;
  return <div className="space-y-1">
    {gst.scheme === "REGULAR" && <>
      <p className="flex justify-between gap-3"><span>Taxable value</span><span>{money(gst.taxable)}</span></p>
      <p className="flex justify-between gap-3"><span>CGST {half}%</span><span>{money(gst.cgst)}</span></p>
      <p className="flex justify-between gap-3"><span>{gst.localTax} {half}%</span><span>{money(gst.sgst)}</span></p>
      {gst.pricesIncludeTax && <p className="text-xs">Menu prices already include GST.</p>}
      {!gst.applied && <p className="flex justify-between gap-3 font-bold"><span>Estimated total with GST</span><span>{money(gst.payable)}</span></p>}
    </>}
    {gst.invoiceNumber && <p className="flex justify-between gap-3">
      <span>{gst.scheme === "COMPOSITION" ? "Bill of supply" : "Invoice"}</span><b>{gst.invoiceNumber}</b></p>}
  </div>;
}
