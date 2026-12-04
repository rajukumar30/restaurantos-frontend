"use client";
import Image from "next/image";
import {useEffect,useRef,useState} from "react";
import {ArrowRight,Check,ChefHat,Pause,Play,QrCode,ReceiptText,LayoutDashboard} from "lucide-react";

const scenes=[
 {title:"Scan. Choose. Order.",detail:"Guest ordering",status:"Order received",image:"/marketing/guest-view.webp",Icon:QrCode,phone:true},
 {title:"Straight to the kitchen.",detail:"Kitchen display",status:"Preparing",image:"/marketing/kitchen-view.webp",Icon:ChefHat,phone:false},
 {title:"Every round. One bill.",detail:"Consolidated checkout",status:"Ready to pay",image:"",Icon:ReceiptText,phone:false},
 {title:"See the whole service.",detail:"Owner overview",status:"Restaurant insights",image:"/marketing/owner-view.webp",Icon:LayoutDashboard,phone:false},
] as const;

export function ProductReel(){
 const [index,setIndex]=useState(0),[playing,setPlaying]=useState(false);
 const stage=useRef<HTMLDivElement>(null);
 useEffect(()=>{
  if(!playing)return;
  const reduced=window.matchMedia("(prefers-reduced-motion: reduce)");
  if(reduced.matches)return;
  const stop=()=>setPlaying(false);
  const observer=typeof IntersectionObserver==="undefined"?null:new IntersectionObserver(entries=>{if(entries.some(e=>!e.isIntersecting))stop();},{threshold:0.1});
  if(stage.current)observer?.observe(stage.current);
  const timer=window.setInterval(()=>{if(!document.hidden)setIndex(i=>(i+1)%scenes.length);},3600);
  const visibility=()=>{if(document.hidden)stop();};
  document.addEventListener("visibilitychange",visibility);
  reduced.addEventListener("change",stop);
  return()=>{window.clearInterval(timer);observer?.disconnect();document.removeEventListener("visibilitychange",visibility);reduced.removeEventListener("change",stop);};
 },[playing]);
 const scene=scenes[index],Icon=scene.Icon;
 function toggle(){if(window.matchMedia("(prefers-reduced-motion: reduce)").matches){setIndex(i=>(i+1)%scenes.length);return;}setPlaying(p=>!p);}
 return <div className="orv-reel" ref={stage}>
  <div className="orv-reel-top"><span><span className="orv-live-dot"/> THE PRODUCT IN MOTION</span><span>0{index+1} / 04</span></div>
  <div className="orv-reel-stage">
   <div key={index} className={"orv-reel-scene "+(scene.phone?"is-phone":"")}><div className="orv-reel-caption"><Icon size={22}/><span>{scene.detail}</span></div>
    {scene.image?<Image src={scene.image} width={scene.phone?360:1200} height={scene.phone?470:820} sizes={scene.phone?"220px":"(max-width: 800px) 88vw, 600px"} alt={scene.detail+" illustrative workspace"} loading={index===0?"eager":"lazy"}/>:<div className="orv-reel-bill"><small>ORVILO · TABLE 04</small><h3>Combined bill</h3><p>Paneer tikka <b>₹260</b></p><p>Dal tadka <b>₹180</b></p><p>Amount due <b>₹440</b></p><span><Check size={15}/> Ready for checkout</span></div>}
    <div className="orv-reel-status"><Check size={15}/>{scene.status}</div></div>
  </div>
  <div className="orv-reel-bottom"><div><b>{scene.title}</b><p>Illustrative product demo</p></div><button type="button" className="orv-reel-play" onClick={toggle} aria-label={playing?"Pause product demo":"Play product demo or show next scene"}>{playing?<Pause size={22}/>:<Play size={22}/>}</button></div>
  <div className="orv-reel-steps" role="group" aria-label="Product demo scenes">{scenes.map((s,i)=><button key={s.detail} type="button" aria-pressed={index===i} onClick={()=>{setPlaying(false);setIndex(i);}}><span/> <span className="sr-only">{s.detail}</span></button>)}</div>
 </div>;
}

export function ServicePass(){
 return <div className="orv-pass-stage" aria-hidden="true"><span className="orv-pass-star star-one">✳</span><span className="orv-pass-star star-two">✦</span><div className="orv-pass-swing"><div className="orv-pass-lanyard"/><div className="orv-pass"><div className="orv-pass-hole"/><span className="orv-pass-small">ORVILO / GUEST EXPERIENCE</span><div className="orv-pass-icon"><QrCode size={100} strokeWidth={1.4}/></div><strong>Table 04.</strong><p>Scan to explore the menu</p><div className="orv-pass-footer"><span>01 — SERVICE PASS</span><ArrowRight size={20}/></div></div></div><span className="orv-pass-label">Illustrative QR card · not a live ordering link</span></div>;
}
