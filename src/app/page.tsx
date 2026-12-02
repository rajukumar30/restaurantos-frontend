import Image from "next/image";
import Link from "next/link";
import {ArrowRight, ChefHat, Check, QrCode, ReceiptText, LayoutDashboard, UsersRound} from "lucide-react";
import {PublicShell} from "@/components/public-site";
import {PublicShowcase,ServiceTour} from "@/components/public-showcase";
import "./marketing-home.css";
export default function HomePage(){
 return <PublicShell path="/"><main className="orv-home">
  <section className="marketing-wrap home-hero">
   <div className="home-hero-copy"><p className="marketing-label"><span/>Restaurant management, connected</p><h1>Make every service <em>flow.</em></h1><p className="marketing-lede">From the first QR scan to the last bill, give your guests, kitchen and floor team one connected restaurant workspace.</p>
    <div className="marketing-actions"><Link className="marketing-button" href="/join">Request early access <ArrowRight size={18}/></Link><Link className="marketing-text-link" href="/explore">Explore the product <ArrowRight size={17}/></Link></div><p className="home-note"><Check size={15}/> Free to apply. No payment at registration.</p>
   </div>
   <div className="restaurant-scene"><Image className="scene-photo" src="/marketing/restaurant-service.webp" fill priority sizes="(max-width: 800px) 100vw, 55vw" alt="Dinner service in a restaurant"/>
    <div className="scene-caption"><span>01 / FRONT OF HOUSE</span><strong>Good food.<br/>Better flow.</strong></div>
    <Image className="scene-menu" src="/marketing/guest-view.webp" width={360} height={470} priority sizes="(max-width: 800px) 38vw, 220px" alt="Illustrative guest ordering interface for Table 04"/>
    <div className="hero-ticket"><div className="ticket-top"><ChefHat size={18}/> Kitchen ticket</div><strong>Table 04</strong><div className="ticket-dish">1 × Paneer tikka</div><span className="ticket-status"><Check size={13}/> Received</span></div>
    <span className="scene-label">Illustrative product views</span>
   </div>
  </section>
  <section className="marketing-wrap home-capabilities" aria-label="Connected restaurant operations">
   {[[QrCode,"Scan & order","Guests order from their phones."],[ChefHat,"Kitchen display","Tickets follow the kitchen workflow."],[ReceiptText,"One table bill","Every round on one consolidated bill."],[LayoutDashboard,"Owner insights","See activity across the restaurant."]].map(([Icon,title,description])=>{const Symbol=Icon as typeof QrCode;return <article key={String(title)}><Symbol size={24} aria-hidden="true"/><div><h3>{String(title)}</h3><p>{String(description)}</p></div></article>})}
  </section>
  <section className="marketing-wrap home-section-heading"><p className="marketing-label">01 / The guest journey</p><h2>From scan to service.<br/><em>Without the disconnect.</em></h2><p className="marketing-lede">Follow one illustrative dining visit through Orvilo. Select each stage to see how the handoff works.</p></section>
  <ServiceTour/>
  <PublicShowcase/>
  <section className="marketing-wrap home-split"><div className="home-split-art"><Image src="/marketing/owner-view.webp" width={1200} height={820} sizes="(max-width: 800px) 90vw, 50vw" alt="Illustrative owner dashboard with restaurant activity and reports"/><div className="home-insight-label"><LayoutDashboard size={18}/> Restaurant overview <span>Illustrative</span></div></div><div><p className="marketing-label">03 / Your business</p><h2>More than a digital menu.</h2><p className="marketing-lede">Manage staff access, update dishes, create offers and review sales activity in one place.</p><Link href="/features" className="marketing-text-link">Discover owner tools <ArrowRight size={17}/></Link></div></section>
  <section className="home-onboard"><div className="marketing-wrap"><div><p className="marketing-label">04 / Early access</p><h2>Built for your next service.</h2><p className="marketing-lede">Start with one restaurant branch. Tell us about your team and choose a preferred plan.</p></div><ol>{[[UsersRound,"Apply","Tell us about your restaurant."],[Check,"Get invited","Review your approved plan."],[QrCode,"Set up","Add your menu, staff and QR codes."]].map(([Icon,title,desc],i)=>{const Symbol=Icon as typeof QrCode;return <li key={String(title)}><span className="home-onboard-number">0{i+1}</span><Symbol size={22}/><div><h3>{String(title)}</h3><p>{String(desc)}</p></div></li>})}</ol><div className="marketing-actions"><Link href="/join" className="marketing-button">Request early access <ArrowRight size={18}/></Link><Link href="/pricing" className="marketing-text-link">View current plans <ArrowRight size={17}/></Link></div></div></section>
 </main></PublicShell>;
}
