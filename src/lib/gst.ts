import {quoteAuditCsvCell} from "./audit-csv";

export type GstScheme = "REGULAR" | "COMPOSITION";
export type BillGst = {scheme: GstScheme; rate: number; pricesIncludeTax: boolean; localTax: string; taxable: number;
  cgst: number; sgst: number; payable: number; applied: boolean; gstin: string; invoiceNumber: string | null};
export type GstProfile = {scheme: GstScheme; gstin: string; legalName: string; address: string; rate: number;
  pricesIncludeTax: boolean; invoicePrefix: string};
export type GstSettings = {enabled: boolean; profile: GstProfile | null};
export type GstInvoiceRow = {invoiceNumber: string; issuedAt: string; gstin: string; scheme: GstScheme; rate: number; reference: string;
  taxablePaise: number; cgstPaise: number; sgstPaise: number; totalPaise: number; refundedPaise: number};
export type GstRegister = {invoices: GstInvoiceRow[]; taxablePaise: number; cgstPaise: number; sgstPaise: number;
  totalPaise: number; refundedPaise: number};

/** GST added on top of a price. Matches the server: each half is rounded to the nearest paisa. */
export function gstOnTop(paise: number, rate: number | null | undefined) {
  return rate ? 2 * Math.round(paise * Number(rate) / 200) : 0;
}

/** What the guest will actually pay: before checkout starts, GST has not been added to the bill yet. */
export function amountDue(bill: {due: number; paid: number}, gst?: BillGst | null) {
  return gst && !gst.applied ? Number((Number(gst.payable) - Number(bill.paid)).toFixed(2)) : Number(bill.due);
}

/** The current month in India, as YYYY-MM. */
export function gstMonth(now = new Date()) {
  return new Intl.DateTimeFormat("en-CA", {timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit"}).format(now).slice(0, 7);
}

export function gstInvoiceDate(value: string) {
  return new Intl.DateTimeFormat("en-GB", {timeZone: "Asia/Kolkata", day: "2-digit", month: "2-digit", year: "numeric"})
    .format(new Date(value)).replaceAll("/", "-");
}

export function gstRegisterCsv(rows: readonly GstInvoiceRow[]) {
  const rupees = (paise: number) => (paise / 100).toFixed(2);
  return [["Invoice number", "Date", "GSTIN", "Document", "Bill", "SAC", "GST rate %", "Taxable value", "CGST", "SGST/UTGST", "Total", "Refunded"],
    ...rows.map(row => [row.invoiceNumber, gstInvoiceDate(row.issuedAt), row.gstin,
      row.scheme === "COMPOSITION" ? "Bill of supply" : "Tax invoice", row.reference, "996331", Number(row.rate),
      rupees(row.taxablePaise), rupees(row.cgstPaise), rupees(row.sgstPaise), rupees(row.totalPaise), rupees(row.refundedPaise)]),
  ].map(line => line.map(quoteAuditCsvCell).join(",")).join("\r\n");
}
