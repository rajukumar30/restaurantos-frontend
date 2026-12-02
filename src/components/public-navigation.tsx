"use client";
import Link from "next/link";
import {usePathname} from "next/navigation";
import {useEffect,useRef,useState,type ReactNode} from "react";
import {ArrowRight,Check,ChevronDown,Menu,X} from "lucide-react";

type NavLink=readonly [string,string];
const home:NavLink=["/","Home"];
const tour:NavLink=["/explore","Product tour"];
const signIn:NavLink=["/login","Sign in"];
const join:NavLink=["/join","Early access"];
const registration:NavLink=["/register","Registration"];
const normalise=(p:string)=>p.replace(/\/+$/,"")||"/";

export function PublicNavigation({brand,path,links}:{brand:ReactNode;path:string;links:readonly NavLink[]}){
 const pathname=usePathname();
 const current=normalise(pathname||path);
 const all=[home,...links,tour,signIn,join,registration];
 const currentLabel=all.find(([href])=>href===current)?.[1]??"Orvilo";
 const primary=[home,...links.filter(([href])=>["/features","/solutions","/how-it-works","/pricing"].includes(href))];
 const secondary=[tour,...links.filter(([href])=>["/security","/faq","/about"].includes(href))];
 const secondaryActive=secondary.some(([href])=>href===current);
 const dialog=useRef<HTMLDialogElement>(null);
 const [open,setOpen]=useState(false);
 function show(){const element=dialog.current;if(element&&!element.open){element.showModal();setOpen(true);}}
 function close(){const element=dialog.current;if(element?.open)element.close();setOpen(false);}
 useEffect(()=>{const element=dialog.current;if(element?.open)element.close();},[current]);
 function pageLink([href,label]:NavLink,menu=false){
  const active=current===href;
  return <Link key={href} href={href} aria-current={active?"page":undefined} onClick={menu?close:undefined} className={menu?"public-menu-link":"public-top-link"}><span>{label}</span>{menu&&active&&<Check size={17} aria-hidden="true"/>}</Link>;
 }
 return <header className="marketing-header public-nav-header">
  <div className="marketing-wrap marketing-header-inner">
   <div className="public-nav-brand-group">{brand}<span className="public-nav-location"><span aria-hidden="true"/> {currentLabel}</span></div>
   <nav aria-label="Public navigation" className="public-desktop-links">{primary.map(item=>pageLink(item))}
    <button type="button" className={"public-more-button"+(secondaryActive?" is-current":"")} aria-expanded={open} aria-haspopup="dialog" aria-controls="public-nav-dialog" onClick={show}>{secondaryActive?currentLabel:"More"}<ChevronDown size={14} aria-hidden="true"/></button>
   </nav>
   <div className="marketing-header-actions public-nav-actions">
    <Link href="/login" className="public-signin" aria-current={current==="/login"?"page":undefined}>Sign in</Link>
    <Link href="/join" className="marketing-button marketing-button-small public-join" aria-current={current==="/join"?"page":undefined}>Get started <ArrowRight size={14} aria-hidden="true"/></Link>
    <button type="button" className="public-mobile-trigger" aria-label="Open navigation" aria-haspopup="dialog" aria-controls="public-nav-dialog" aria-expanded={open} onClick={show}><Menu size={21} aria-hidden="true"/></button>
   </div>
  </div>
  <dialog ref={dialog} id="public-nav-dialog" className="public-nav-dialog" aria-labelledby="public-nav-title" onClose={()=>setOpen(false)} onClick={e=>{if(e.target===e.currentTarget)close();}}>
   <div className="public-nav-dialog-body">
    <div className="public-menu-heading"><div><p id="public-nav-title">Explore Orvilo</p><span>You’re on <strong>{currentLabel}</strong></span></div><button type="button" onClick={close} className="public-menu-close" aria-label="Close navigation"><X size={21}/></button></div>
    <nav aria-label="Site menu" className="public-menu-groups">
     <div className="public-menu-group"><p>Product</p>{[...primary.slice(0,2),tour,...primary.slice(2)].map(item=>pageLink(item,true))}</div>
     <div className="public-menu-group"><p>Company & support</p>{secondary.filter(([href])=>href!=="/explore").map(item=>pageLink(item,true))}</div>
     <div className="public-menu-account">{pageLink(signIn,true)}{pageLink(join,true)}{current==="/register"&&pageLink(registration,true)}</div>
    </nav>
   </div>
  </dialog>
 </header>;
}
