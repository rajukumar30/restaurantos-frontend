"use client";
import Image from "next/image";
import Link from "next/link";
import {ChefHat, ReceiptText, Smartphone} from "lucide-react";
import {useState} from "react";

const panels = {
  Guest: "Browse the menu and order from the table.",
  Kitchen: "Follow incoming tickets through preparation.",
  Waiter: "See which dishes are ready to serve.",
  Cashier: "Settle all rounds on one table bill.",
  Manager: "See which tables need attention.",
  Owner: "Track sales and orders across the shift.",
};
type Role = keyof typeof panels;
const roles = Object.keys(panels) as Role[];
const stages = [
  {name: "Order", icon: Smartphone, view: "Guest menu", detail: "Guests send an order straight from Table 04.", status: "Order placed"},
  {name: "Prepare", icon: ChefHat, view: "Kitchen display", detail: "The kitchen picks up the ticket and prepares the meal.", status: "Preparing"},
  {name: "Settle", icon: ReceiptText, view: "Combined bill", detail: "The cashier settles both rounds on one bill.", status: "Ready to pay"},
] as const;

const firstRound = {name: "Paneer tikka", price: 260};
const secondRound = {name: "Dal tadka", price: 180};

function Panel({role}:{role:Role}) {
  if(role==="Guest" || role==="Owner" || role==="Kitchen") {
    return <Image className="panel-image" src={'/marketing/'+role.toLowerCase()+'-view.webp'} width={role==="Guest"?360:1200} height={role==="Guest"?470:820} sizes={role==="Guest"?"310px":"(max-width: 900px) 92vw, 800px"} alt={role+" workspace with example restaurant data"}/>;
  }
  return <div className="panel-sample"><small>Orvilo · {role}</small>
    {role==="Cashier" && <><h3>Table 04 · Bill</h3><p>Paneer tikka <b>₹260</b></p><p>Dal tadka <b>₹180</b></p><p>Total due <strong>₹440</strong></p></>}
    {role==="Waiter" && <><h3>Ready to serve</h3><p>Table 04 <b>Order #204</b></p><p>1 × Paneer tikka <strong>Ready</strong></p></>}
    {role==="Manager" && <><h3>Dining room</h3><p>Table 03 <b>Available</b></p><p>Table 04 <strong>In service</strong></p><p>Table 05 <b>Cleaning</b></p></>}
  </div>;
}
export function ServiceTour() {
  const [step, setStep] = useState(0);
  const stage = stages[step];
  const isBill = stage.name === "Settle";

  return (
    <section className="marketing-wrap tour" aria-labelledby="service-tour-title">
      <div className="tour-console">
        <div className="tour-controls">
          <h2 id="service-tour-title">One table.<br />From order to bill.</h2>
          <div className="steps" role="group" aria-label="Stages of service">
            {stages.map(({name, icon: Icon}, index) => (
              <button key={name} type="button" aria-pressed={step === index} onClick={() => setStep(index)}>
                <Icon size={18} aria-hidden="true" />
                {name}
              </button>
            ))}
          </div>
        </div>
        <div className="tour-preview" aria-live="polite" aria-atomic="true">
          <div className="tour-preview-heading">
            <span>Table 04</span>
            <span>{stage.status}</span>
          </div>
          <div className="tour-preview-content">
            {stage.name === "Order" && (
              <Image className="tour-dish-photo" src="/marketing/paneer-tikka.webp" alt="Charred paneer tikka" width={384} height={288} sizes="(max-width: 500px) 30vw, 160px" />
            )}
            <div className="tour-preview-body">
              <h3>{stage.view}</h3>
              <div className="tour-line"><span>1 × {firstRound.name}</span><strong>₹{firstRound.price}</strong></div>
              {isBill && (
                <>
                  <div className="tour-line"><span>1 × {secondRound.name}</span><strong>₹{secondRound.price}</strong></div>
                  <div className="tour-line tour-total"><span>Total</span><strong>₹{firstRound.price + secondRound.price}</strong></div>
                </>
              )}
            </div>
          </div>
          <p className="tour-caption">{stage.detail}</p>
        </div>
      </div>
    </section>
  );
}

export function PublicShowcase(){
  const [role,setRole]=useState<Role>("Owner");
  const displayRoles:Role[]=["Owner","Manager","Kitchen","Waiter","Cashier","Guest"];
  return <section className="team-band"><div className="marketing-wrap"><p className="marketing-label">03 / The connected team</p><h2>A workspace for every role.</h2><p className="marketing-lede mt-3">Explore illustrative views of the people who keep a restaurant moving.</p>
    <div className="role-picker" role="group" aria-label="Restaurant roles">{displayRoles.map(name=><button key={name} type="button" aria-pressed={name===role} onClick={()=>setRole(name)}>{name}</button>)}</div>
    <div className="team-feature"><div><h3>{role}</h3><p>{panels[role]}</p><Link href="/explore">Explore all panels →</Link></div><div className="team-screen" data-role={role} key={role} aria-label={role+" workspace preview"}><Panel key={role} role={role}/><p className="marketing-caption">Illustrative {role.toLowerCase()} workspace · example data</p></div></div></div></section>;
}
export function PanelGallery(){
  return <div className="gallery">{roles.map(role=><section key={role}><h2>{role}</h2><p>{panels[role]}</p><Panel role={role}/></section>)}</div>;
}
