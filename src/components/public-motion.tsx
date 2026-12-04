"use client";
import Image from "next/image";
import {useEffect,useRef,useState} from "react";
import {journeyStageAt,journeyStageOffset} from "@/lib/marketing-journey";
import {ArrowRight,Check,ChefHat,ArrowDown,QrCode,ReceiptText,HandPlatter,Clock3,ShoppingBag,UtensilsCrossed} from "lucide-react";

const stages=[
 {title:"Scan & order",detail:"Guests browse the branded menu and send an order from their table.",status:"Order received",Icon:QrCode},
 {title:"Prepare",detail:"The kitchen receives the same ticket and marks the dishes ready.",status:"Preparing",Icon:ChefHat},
 {title:"Serve",detail:"The floor team sees the ready order and completes table service.",status:"Ready to serve",Icon:HandPlatter},
 {title:"Settle",detail:"The cashier reviews the combined visit bill and confirms payment received.",status:"Ready to pay",Icon:ReceiptText},
] as const;
function DemoPhone({ordered=false}:{ordered?:boolean}){
 return <div className="motion-phone"><div className="motion-phone-top"><span/><b>Orvilo</b><span>•••</span></div><small>TABLE 04 · MENU</small><h3>Today’s favourites</h3><Image src="/marketing/paneer-tikka.webp" alt="" width={384} height={288} sizes="220px"/><div className="motion-phone-food"><b>Paneer tikka</b><span>₹260</span></div><p>Charred paneer & vegetables</p><div className="motion-phone-action"><ShoppingBag size={14}/>{ordered?"Order placed":"1 item · ₹260"}<ArrowRight size={14}/></div></div>;
}
export function HeroComposition(){
 return <div className="motion-hero-art" aria-label="Illustrative restaurant ordering, kitchen ticket and payment interfaces">
  <div className="motion-hero-glow"/><div className="motion-orbit orbit-a"/><div className="motion-orbit orbit-b"/>
  <div className="motion-hero-ticket"><div className="motion-ticket-header"><span><ChefHat size={19}/> Kitchen</span><small>Table 04</small></div><div className="motion-ticket-body"><small>ORDER #204</small><h3>New ticket</h3><p><span>1 × Paneer tikka</span><b>₹260</b></p><p><span>1 × Dal tadka</span><b>₹180</b></p><div className="motion-ticket-status"><Clock3 size={14}/> Preparing</div></div><div className="motion-ticket-teeth"/></div>
  <div className="motion-hero-phone"><DemoPhone ordered/></div>
  <div className="motion-hero-ready"><span className="motion-check"><Check size={20}/></span><div><b>Ready to serve</b><small>Order #204 · Table 04</small></div></div>
  <div className="motion-hero-bill"><ReceiptText size={21}/><div><small>Combined bill</small><b>₹440</b></div><Check size={16}/></div>
  <span className="motion-art-caption">Illustrative interfaces · example data</span>
 </div>;
}

export function ServicePass(){
 return <figure className="motion-qr-scene"><div className="motion-qr-halo"/><div className="motion-qr-plinth"/><div className="motion-qr-stand" aria-hidden="true"><div className="motion-qr-face"><span><UtensilsCrossed size={19}/> Orvilo.</span><strong>Table 04</strong><div className="motion-qr-symbol"><QrCode size={86} strokeWidth={1.3}/></div><p>Scan. Order. Enjoy.</p><small>ILLUSTRATION</small></div></div><div className="motion-qr-phone" aria-hidden="true"><DemoPhone/></div><div className="motion-qr-notice"><span className="motion-check"><Check size={17}/></span><div><b>Menu opened</b><small>Table 04</small></div></div><figcaption>Illustrative QR stand — not a live ordering code</figcaption></figure>;
}

export function ProductReel(){
 const [index,setIndex]=useState(0),[scrollEnabled,setScrollEnabled]=useState(false);
 const rail=useRef<HTMLDivElement>(null);
 const panel=useRef<HTMLDivElement>(null);
 const runway=useRef<HTMLDivElement>(null);
 const enabled=useRef(false);
 const stickyTop=useRef(88);
 useEffect(()=>{
  const root=rail.current,card=panel.current,space=runway.current;
  if(!root||!card||!space)return;
  const reduced=window.matchMedia("(prefers-reduced-motion: reduce)");
  let frame=0;
  function update(){
   frame=0;
   if(!enabled.current||!root||!space)return;
   const rect=root.getBoundingClientRect();
   const distance=space.offsetHeight;
   if(distance<=0)return;
   const offset=stickyTop.current-rect.top;
   const next=journeyStageAt(offset,distance,stages.length);
   const progress=Math.max(0,Math.min(1,offset/distance*stages.length-next));
   root.style.setProperty("--journey-stage-progress",String(progress));
   setIndex(next);
  }
  function onScroll(){if(enabled.current&&!frame)frame=window.requestAnimationFrame(update);}
  function measure(){
   if(!root||!card)return;
   const header=document.querySelector(".public-nav-header");
   const top=Math.ceil((header?.getBoundingClientRect().height??64)+22);
   stickyTop.current=top;
   root.style.setProperty("--journey-sticky-top",top+"px");
   // Small or zoomed viewports must never trap or hide the content.
   const fits=window.innerHeight-top-16>=card.offsetHeight;
   const next=!reduced.matches&&CSS.supports("position","sticky")&&fits;
   enabled.current=next;
   root.dataset.scroll=next?"true":"false";
   setScrollEnabled(next);
   onScroll();
  }
  measure();
  const observer=typeof ResizeObserver==="undefined"?null:new ResizeObserver(measure);
  observer?.observe(card);
  window.addEventListener("resize",measure,{passive:true});
  window.addEventListener("scroll",onScroll,{passive:true});
  reduced.addEventListener("change",measure);
  return()=>{
   observer?.disconnect();
   window.removeEventListener("resize",measure);
   window.removeEventListener("scroll",onScroll);
   reduced.removeEventListener("change",measure);
   if(frame)window.cancelAnimationFrame(frame);
  };
 },[]);
 function chooseStage(next:number){
  setIndex(next);
  if(!enabled.current||!rail.current||!runway.current)return;
  const start=rail.current.getBoundingClientRect().top+window.scrollY-stickyTop.current;
  const target=start+journeyStageOffset(next,runway.current.offsetHeight,stages.length);
  window.scrollTo({top:Math.max(0,target),behavior:"auto"});
 }
 const active=stages[index],Icon=active.Icon;
 return <div className="motion-journey-demo" ref={rail}>
  <div className="motion-journey-pin" ref={panel}>
  <div className="motion-journey-tabs" role="group" aria-label="Dining visit stages">{stages.map(({title,Icon:Symbol},i)=><button type="button" key={title} aria-pressed={index===i} onClick={()=>chooseStage(i)}><span className="motion-node"><Symbol size={22}/></span><span><small>0{i+1}</small>{title}</span></button>)}</div>
  <div className="motion-journey-track" aria-hidden="true"><span style={{width:(index/3)*100+"%"}}/><i style={{left:(index/3)*100+"%"}}/></div>
  <div className="motion-journey-content"><div className="motion-journey-copy"><p className="motion-overline">0{index+1} / 04 · TABLE 04</p><h3>{active.title}</h3><p>{active.detail}</p><div className="motion-current-status"><Icon size={18}/>{active.status}</div><p className="motion-scroll-hint">{scrollEnabled?<><ArrowDown size={16} aria-hidden="true"/> {index===stages.length-1?"Scroll to continue":"Keep scrolling to "+stages[index+1].title.toLowerCase()}</>:<>Choose a stage above to explore</>}</p><div className="motion-journey-scroll-meter" aria-hidden="true"><span/></div></div>
  <div className={"motion-stage motion-stage-"+index} aria-label={"Illustrative "+active.title+" view"} key={index}>
   {index===0?<div className="motion-stage-order"><DemoPhone ordered/><div className="motion-stage-notice"><Check size={18}/> Order #204 received</div></div>:index===1?<div className="motion-demo-board"><div className="motion-board-title"><ChefHat size={23}/><b>Kitchen display</b><span>Example ticket</span></div><div className="motion-board-ticket"><div><strong>#204</strong><span>Table 04</span></div><p>1 × Paneer tikka <b>₹260</b></p><p>1 × Dal tadka <b>₹180</b></p><div className="motion-board-progress"><span/><span/><span className="pending"/></div><small><Clock3 size={14}/> Preparing</small></div></div>:index===2?<div className="motion-demo-board"><div className="motion-board-title"><HandPlatter size={23}/><b>Floor service</b><span>Ready</span></div><div className="motion-floor-map">{["03","04","05","06"].map(n=><div key={n} className={n==="04"?"ready-table":""}><UtensilsCrossed size={24}/><b>Table {n}</b><small>{n==="04"?"Ready to serve":n==="03"?"Available":"In service"}</small></div>)}</div><div className="motion-served-strip"><Check size={17}/> Order #204 · Table 04 ready</div></div>:<div className="motion-demo-board"><div className="motion-board-title"><ReceiptText size={23}/><b>Table 04 · Bill</b></div><div className="motion-board-ticket"><p>Paneer tikka <b>₹260</b></p><p>Dal tadka <b>₹180</b></p><p className="motion-total">Amount due <b>₹440</b></p><div className="motion-served-strip">Confirm payment after receipt</div></div></div>}
  </div></div><p className="motion-demo-caption">Interactive example, not a live restaurant transaction.</p>
  </div><div className="motion-journey-runway" ref={runway} aria-hidden="true"/>
 </div>;
}
