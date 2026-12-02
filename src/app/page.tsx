import Image from "next/image";
import {ChefHat, Check} from "lucide-react";
import Link from "next/link";
import {PublicShell} from "@/components/public-site";
import {PublicShowcase,ServiceTour} from "@/components/public-showcase";
import "./marketing-home.css";
export default function HomePage(){
  return <PublicShell path="/"><main className="orv-home">
    <section className="opening"><h1>One restaurant.<br/>One connected service.</h1><p>QR ordering, kitchen tickets and table billing.</p>
      <div className="hero-actions"><Link className="marketing-button" href="/explore">Explore Orvilo</Link><Link className="marketing-button marketing-button-outline" href="/pricing">View pricing</Link></div>
      <div className="restaurant-scene"><Image className="scene-photo" src="/marketing/restaurant-service.webp" fill priority sizes="100vw" alt="Dinner service at a restaurant"/>
      <Image className="scene-menu" src="/marketing/guest-view.webp" width={360} height={470} priority alt="Table 04 orders paneer tikka"/>
      <div className="hero-ticket" aria-label="Example kitchen ticket for Table 04">
        <div className="ticket-top"><ChefHat size={18}/> Kitchen ticket</div>
        <strong>Table 04</strong><div className="ticket-dish">1 × Paneer tikka</div>
        <span className="ticket-status"><Check size={13}/> Received</span>
      </div></div>
    </section>
    <ServiceTour/><PublicShowcase/>
    <section className="close-band"><h2>Bring Orvilo to your restaurant.</h2><Link className="marketing-button" href="/join">Request early access</Link></section>
  </main></PublicShell>;
}
