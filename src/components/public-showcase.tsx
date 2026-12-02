"use client";
import Image from "next/image";
import Link from "next/link";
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
  {name:"Order",role:"Guest",detail:"Table 04 orders paneer tikka."},
  {name:"Prepare",role:"Kitchen",detail:"The kitchen receives the table’s ticket."},
  {name:"Settle",role:"Cashier",detail:"The cashier settles the combined bill."},
] as const;

function Panel({role}:{role:Role}) {
  if(role==="Guest" || role==="Owner" || role==="Kitchen") {
    return <Image className="panel-image" src={'/marketing/'+role.toLowerCase()+'-view.webp'} width={role==="Guest"?360:1200} height={role==="Guest"?470:820} alt={role+" workspace with example restaurant data"}/>;
  }
  return <div className="panel-sample"><small>Orvilo · {role}</small>
    {role==="Cashier" && <><h3>Table 04 · Bill</h3><p>Paneer tikka <b>₹260</b></p><p>Dal tadka <b>₹180</b></p><p>Total due <strong>₹440</strong></p></>}
    {role==="Waiter" && <><h3>Ready to serve</h3><p>Table 04 <b>Order #204</b></p><p>1 × Paneer tikka <strong>Ready</strong></p></>}
    {role==="Manager" && <><h3>Dining room</h3><p>Table 03 <b>Available</b></p><p>Table 04 <strong>In service</strong></p><p>Table 05 <b>Cleaning</b></p></>}
  </div>;
}
export function ServiceTour(){
  const [step,setStep]=useState(0);
  return <section className="marketing-wrap tour"><div><h2>Follow a table from order to bill.</h2>
    <div className="steps" role="group" aria-label="Stages of service">{stages.map((stage,i)=><button key={stage.name} aria-pressed={step===i} onClick={()=>setStep(i)}><strong>{stage.name}</strong><span>{stage.detail}</span></button>)}</div></div>
    <div className="sample-stage" aria-live="polite"><Panel role={stages[step].role}/></div></section>;
}
export function PublicShowcase(){
  const [role,setRole]=useState<Role>("Owner");
  return <section className="team-band"><div className="marketing-wrap"><h2>A workspace for every team.</h2>
    <div className="role-picker" role="group" aria-label="Restaurant roles">{roles.map(name=><button key={name} aria-pressed={name===role} onClick={()=>setRole(name)}>{name}</button>)}</div>
    <div className="team-feature"><div><h3>{role}</h3><p>{panels[role]}</p><Link href="/explore">Explore all panels →</Link></div><div className="team-screen"><Panel role={role}/></div></div></div></section>;
}
export function PanelGallery(){
  return <div className="gallery">{roles.map(role=><section key={role}><h2>{role}</h2><p>{panels[role]}</p><Panel role={role}/></section>)}</div>;
}
