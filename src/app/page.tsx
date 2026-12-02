import type {Metadata} from "next";
import Image from "next/image";
import Link from "next/link";
import {ArrowRight, ChartNoAxesCombined, MapPin, UsersRound} from "lucide-react";
import {PublicCTA, PublicShell} from "@/components/public-site";
import {ExampleTicket, ProductExample, PublicWorkflow} from "@/components/public-workflow";

export const metadata: Metadata = {
  title: "Orvilo | Restaurant Management Software",
  description: "Run dine-in service with QR menus and ordering, a kitchen display, table management, combined bills, and sales reports.",
};

const ownerTools = [
  {Icon: MapPin, title: "Manage the floor", text: "See which tables are occupied, ordering, or ready to clean."},
  {Icon: UsersRound, title: "Give staff the right access", text: "Set up staff roles for managers, kitchen teams, waiters, and cashiers."},
  {Icon: ChartNoAxesCombined, title: "See how service is going", text: "Review sales, order activity, and which dishes guests order most."},
];

export default function HomePage() {
  return (
    <PublicShell path="/">
      <main>
        <section className="marketing-wrap marketing-hero">
          <div className="marketing-hero-copy">
            <p className="marketing-label"><span aria-hidden="true" /> Restaurant management software</p>
            <h1>Run your restaurant<br className="marketing-hero-break" /> from <em>table to bill.</em></h1>
            <p className="marketing-lede">Guests order from a QR menu, your kitchen sees what to prepare, and staff manage tables and settle bills in Orvilo.</p>
            <div className="marketing-actions">
              <Link href="/join" className="marketing-button">Get early access <ArrowRight size={17} aria-hidden="true" /></Link>
              <Link href="/how-it-works" className="marketing-button marketing-button-outline">See how it works</Link>
            </div>
          </div>
          <div className="marketing-hero-visual">
            <div className="marketing-hero-photo">
              <Image src="/marketing/restaurant-service.webp" alt="A server brings a plate to guests at a restaurant table" fill priority sizes="(max-width: 900px) 94vw, 56vw" />
            </div>
            <ExampleTicket />
          </div>
        </section>
        <section className="marketing-section marketing-workflow">
          <div className="marketing-wrap">
            <div className="marketing-section-heading">
              <div><p className="marketing-label">A dining visit in Orvilo</p><h2>From the first scan to the final bill.</h2></div>
              <Link className="marketing-text-link" href="/how-it-works">See the full workflow <ArrowRight size={17} aria-hidden="true" /></Link>
            </div>
            <PublicWorkflow />
          </div>
        </section>
        <section className="marketing-wrap marketing-section marketing-owner">
          <div className="marketing-owner-preview"><ProductExample kind="kitchen" /><p className="marketing-caption">Illustrative kitchen ticket</p></div>
          <div>
            <p className="marketing-label">For owners and managers</p>
            <h2>See what’s happening across your restaurant.</h2>
            <ul>{ownerTools.map(({Icon, title, text}) => (
              <li key={title}><span className="marketing-flow-icon"><Icon size={19} aria-hidden="true" /></span><div><h3>{title}</h3><p>{text}</p></div></li>
            ))}</ul>
            <Link href="/features" className="marketing-text-link">Explore all features <ArrowRight size={17} aria-hidden="true" /></Link>
          </div>
        </section>
        <PublicCTA />
      </main>
    </PublicShell>
  );
}
