import {ArrowRight, ChefHat, CircleCheck, ClipboardList, QrCode, ReceiptText, Smartphone, Utensils} from "lucide-react";

export const restaurantWorkflow = [
  {title: "Guests order from the table", label: "QR ordering", Icon: QrCode, text: "Guests scan the table’s QR code, browse your menu, and order in their phone’s browser."},
  {title: "The kitchen prepares the order", label: "Kitchen display", Icon: ChefHat, text: "The kitchen sees the order and marks it ready. Floor staff can see what’s ready to serve."},
  {title: "Staff settle the table bill", label: "Bills and payments", Icon: ReceiptText, text: "Orders placed during the same visit go on one bill. Staff record payment and close the visit."},
] as const;

export function PublicWorkflow() {
  return (
    <ol className="marketing-flow-grid">
      {restaurantWorkflow.map(({title, label, Icon, text}, index) => (
        <li className="marketing-flow-card" key={label}>
          <div className="marketing-flow-card-top">
            <span className="marketing-flow-icon"><Icon size={24} aria-hidden="true" /></span>
            <span>Step {index + 1}</span>
          </div>
          <h3>{title}</h3>
          <p>{text}</p>
        </li>
      ))}
    </ol>
  );
}

export function ProductExample({kind}: {kind: "menu" | "kitchen" | "bill"}) {
  if (kind === "menu") return (
    <div className="marketing-example marketing-example-menu">
      <div className="marketing-example-window">
        <div className="marketing-example-title"><Smartphone size={19} aria-hidden="true" /><div><b>Table 04</b><small>Guest menu</small></div></div>
        <div className="marketing-example-line"><span>Paneer tikka</span><b>₹260</b></div>
        <div className="marketing-example-line"><span>Masala iced tea</span><b>₹120</b></div>
        <div className="marketing-example-total">View cart <ArrowRight size={15} aria-hidden="true" /></div>
      </div>
    </div>
  );
  if (kind === "kitchen") return (
    <div className="marketing-example marketing-example-kitchen">
      <div className="marketing-example-window">
        <div className="marketing-example-title"><ClipboardList size={19} aria-hidden="true" /><div><b>Kitchen display</b><small>Table 04 · Order #024</small></div></div>
        <div className="marketing-example-line"><span>1 × Paneer tikka</span><b>Preparing</b></div>
        <div className="marketing-example-line"><span>1 × Masala iced tea</span><b>Preparing</b></div>
        <div className="marketing-example-total">Mark ready <CircleCheck size={15} aria-hidden="true" /></div>
      </div>
    </div>
  );
  return (
    <div className="marketing-example marketing-example-bill">
      <div className="marketing-example-window">
        <div className="marketing-example-title"><ReceiptText size={19} aria-hidden="true" /><div><b>Table 04 · Bill</b><small>One bill for this visit</small></div></div>
        <div className="marketing-example-line"><span>Order #024</span><b>₹380</b></div>
        <div className="marketing-example-line"><span>Order #031</span><b>₹180</b></div>
        <div className="marketing-example-total">Total due <b>₹560</b></div>
      </div>
    </div>
  );
}

export function ExampleTicket() {
  return (
    <div className="marketing-ticket" aria-label="Example workflow for table 04">
      <div className="marketing-ticket-head">
        <span className="marketing-ticket-icon"><Utensils size={18} aria-hidden="true" /></span>
        <div><strong>Table 04</strong><small>Example order</small></div>
        <span className="marketing-ticket-number">#024</span>
      </div>
      <div className="marketing-ticket-status">
        <span><QrCode size={15} aria-hidden="true" /> QR order</span>
        <ArrowRight size={13} className="marketing-ticket-arrow" aria-hidden="true" />
        <span><ChefHat size={16} aria-hidden="true" /> Kitchen</span>
        <ArrowRight size={13} className="marketing-ticket-arrow" aria-hidden="true" />
        <span><ReceiptText size={15} aria-hidden="true" /> Table bill</span>
      </div>
    </div>
  );
}
