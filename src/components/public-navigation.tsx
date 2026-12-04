"use client";
import Link from "next/link";
import {usePathname} from "next/navigation";
import {useEffect,useRef,useState,type ReactNode} from "react";
import {ArrowRight,Check,ChevronDown} from "lucide-react";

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
 const header=useRef<HTMLElement>(null);
 const closeTimer=useRef<number|null>(null);
 const [open,setOpen]=useState(false);
 const [scrolled,setScrolled]=useState(false);
 function show(){
  const element=dialog.current;
  if(!element||element.open)return;
  delete element.dataset.closing;
  element.showModal();
  setOpen(true);
 }
 function close(animate=true){
  const element=dialog.current;
  if(!element?.open)return;
  if(closeTimer.current!==null){
   if(animate)return;
   window.clearTimeout(closeTimer.current);closeTimer.current=null;
  }
  if(!animate||!window.matchMedia("(prefers-reduced-motion: no-preference)").matches){element.close();return;}
  element.dataset.closing="true";
  closeTimer.current=window.setTimeout(()=>{closeTimer.current=null;if(element.open)element.close();},320);
 }
 function onClosed(){
  if(closeTimer.current!==null){window.clearTimeout(closeTimer.current);closeTimer.current=null;}
  if(dialog.current)delete dialog.current.dataset.closing;
  setOpen(false);
 }
 useEffect(()=>{
  const element=dialog.current;
  if(closeTimer.current!==null){window.clearTimeout(closeTimer.current);closeTimer.current=null;}
  if(element?.open)element.close();
 },[current]);
 useEffect(()=>{
  let frame=0;
  const update=()=>{frame=0;setScrolled(previous=>previous?window.scrollY>24:window.scrollY>64);};
  const onScroll=()=>{if(!frame)frame=window.requestAnimationFrame(update);};
  update();
  window.addEventListener("scroll",onScroll,{passive:true});
  return()=>{window.removeEventListener("scroll",onScroll);if(frame)window.cancelAnimationFrame(frame);if(closeTimer.current!==null)window.clearTimeout(closeTimer.current);};
 },[]);
 function pageLink([href,label]:NavLink,menu=false){
  const active=current===href;
  return <Link key={href} href={href} aria-current={active?"page":undefined} onClick={menu?()=>close(false):undefined} className={menu?"public-menu-link":"public-top-link"}><span>{label}</span>{menu&&active&&<Check size={17} aria-hidden="true"/>}</Link>;
 }
 return <header ref={header} className="marketing-header public-nav-header" data-scrolled={scrolled} data-menu-open={open}>
  <div className="marketing-wrap marketing-header-inner">
   <div className="public-nav-brand-group">{brand}</div>
   <nav aria-label="Public navigation" className="public-desktop-links">{primary.map(item=>pageLink(item))}
    <button type="button" className={"public-more-button"+(secondaryActive?" is-current":"")} aria-expanded={open} aria-haspopup="dialog" aria-controls="public-nav-dialog" onClick={show}>{secondaryActive?currentLabel:"More"}<ChevronDown size={14} aria-hidden="true"/></button>
   </nav>
   <div className="marketing-header-actions public-nav-actions">
    <Link href="/login" className="public-signin" aria-current={current==="/login"?"page":undefined}>Sign in</Link>
    <Link href="/join" className="marketing-button marketing-button-small public-join" aria-current={current==="/join"?"page":undefined}>Get started <ArrowRight size={14} aria-hidden="true"/></Link>
    <button type="button" className="public-mobile-trigger" aria-label="Open navigation" aria-haspopup="dialog" aria-controls="public-nav-dialog" aria-expanded={open} onClick={show}><span className="public-menu-glyph" aria-hidden="true"><i/><i/><i/></span></button>
   </div>
  </div>
  <dialog ref={dialog} id="public-nav-dialog" className="public-nav-dialog" aria-labelledby="public-nav-title" onClose={onClosed} onCancel={e=>{e.preventDefault();close();}} onClick={e=>{if(e.target===e.currentTarget)close();}}>
   <div className="public-nav-dialog-body">
    <div className="public-menu-heading"><div><p id="public-nav-title">Orvilo<span className="public-menu-dot" aria-hidden="true">.</span></p><span>Explore the platform <span aria-hidden="true">·</span> <strong>{currentLabel}</strong></span></div><button type="button" onClick={()=>close()} className="public-menu-close" aria-label="Close navigation"><span className="public-menu-glyph is-close" aria-hidden="true"><i/><i/><i/></span></button></div>
    <nav aria-label="Site menu" className="public-menu-groups">
     <div className="public-menu-group"><p>Product</p>{[...primary.slice(0,2),tour,...primary.slice(2)].map(item=>pageLink(item,true))}</div>
     <div className="public-menu-group"><p>Company & support</p>{secondary.filter(([href])=>href!=="/explore").map(item=>pageLink(item,true))}</div>
     <div className="public-menu-account">{pageLink(signIn,true)}{pageLink(join,true)}{current==="/register"&&pageLink(registration,true)}</div>
    </nav>
   </div>
  </dialog>
 </header>;
}
