"use client";
import Image from "next/image";
import {useRef,useState} from "react";
import {Expand,X} from "lucide-react";

const views = {
  Guest: {file: "guest-view", caption: "Guests scan, browse and order.", alt: "Table 04 menu with a paneer tikka photo, price and Add button"},
  Kitchen: {file: "kitchen-view", caption: "The kitchen follows every ticket.", alt: "Kitchen display with incoming orders and preparation stages"},
  Owner: {file: "owner-view", caption: "Owners see the day’s service at a glance.", alt: "Owner dashboard with example sales and order activity"},
} as const;
type Role = keyof typeof views;
const roles: Role[] = ["Guest", "Kitchen", "Owner"];

export function PublicShowcase() {
  const [role, setRole] = useState<Role>("Guest");
  const dialog = useRef<HTMLDialogElement>(null);
  const view = views[role];
  const src = "/marketing/" + view.file + ".webp";
  return <figure className="showcase">
    <div className="showcase-stage" data-role={role}>
      <Image className="showcase-shot" src={src} alt={view.alt} fill sizes="(max-width: 760px) 94vw, 65vw" priority={role === "Guest"}/>
      {role === "Guest" && <Image className="showcase-ticket" src="/marketing/ticket.webp" alt="Matching kitchen ticket for Table 04" width={360} height={170}/>}
      <button type="button" className="showcase-expand" onClick={()=>dialog.current?.showModal()} aria-label={'View '+role+' full screen'}><Expand size={18}/></button>
    </div>
    <div className="showcase-switch" role="group" aria-label="Product views">
      {roles.map(name=><button type="button" key={name} aria-pressed={role===name} onClick={()=>setRole(name)}>{name}</button>)}
    </div>
    <figcaption aria-live="polite">{view.caption}</figcaption>
    <dialog ref={dialog} className="showcase-dialog">
      <button type="button" aria-label="Close full screen" onClick={()=>dialog.current?.close()}><X/></button>
      <Image src={src} width={role==="Guest"?360:1200} height={role==="Guest"?470:820} alt={view.alt}/>
    </dialog>
  </figure>;
}
