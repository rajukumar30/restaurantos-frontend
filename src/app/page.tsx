import type {Metadata} from "next";
import Link from "next/link";
import {ArrowDown, ArrowRight, ChartNoAxesCombined, LayoutGrid, UsersRound, UtensilsCrossed} from "lucide-react";
import {PublicShell} from "@/components/public-site";
import {PublicServiceDemo} from "@/components/public-service-demo";
import "./marketing-home.css";

export const metadata: Metadata = {
  title: "Orvilo | Restaurant Management Software",
  description: "Run dine-in service with QR menus and ordering, a kitchen display, table management, combined bills, and sales reports.",
};

const tables = [
  {number: "01", status: "Available", tone: "free"},
  {number: "02", status: "Preparing", tone: "progress"},
  {number: "03", status: "Served", tone: "served"},
  {number: "04", status: "Billing", tone: "progress"},
  {number: "05", status: "Available", tone: "free"},
  {number: "06", status: "Cleaning", tone: "neutral"},
];

function OwnerPreview() {
  return (
    <section className="marketing-wrap home-owner" aria-labelledby="home-owner-title">
      <div className="home-owner-head">
        <div><p className="marketing-label">Owner dashboard</p><h2 id="home-owner-title">See your whole restaurant.</h2></div>
        <Link className="marketing-text-link" href="/features">Explore all features <ArrowRight size={17} aria-hidden="true" /></Link>
      </div>
      <div className="home-owner-board">
        <div className="home-owner-floor">
          <h3><LayoutGrid size={18} aria-hidden="true" /> Live floor</h3>
          <ul className="home-owner-tables">
            {tables.map(({number, status, tone}) => (
              <li key={number} data-tone={tone}><UtensilsCrossed size={18} aria-hidden="true" /><strong>Table {number}</strong><small>{status}</small></li>
            ))}
          </ul>
        </div>
        <div className="home-owner-sales">
          <h3><ChartNoAxesCombined size={18} aria-hidden="true" /> Sales overview</h3>
          <div className="home-owner-sales-total"><strong>₹18,460</strong><span>Example week</span></div>
          <div className="home-owner-chart" aria-hidden="true">
            {[["M", 42], ["T", 52], ["W", 47], ["T", 65], ["F", 76], ["S", 98], ["S", 83]].map(([day, height], index) => (
              <div key={index}><i style={{height: `${height}%`}} /><span>{day}</span></div>
            ))}
          </div>
        </div>
        <div className="home-owner-team">
          <h3><UsersRound size={18} aria-hidden="true" /> Staff roles</h3>
          <ul><li>Manager</li><li>Kitchen</li><li>Waiter</li><li>Cashier</li></ul>
        </div>
      </div>
    </section>
  );
}

export default function HomePage() {
  return (
    <PublicShell path="/">
      <main>
        <section className="marketing-wrap home-hero" aria-label="Restaurant management with Orvilo">
          <div className="home-hero-copy">
            <p className="marketing-label"><span aria-hidden="true" /> Restaurant management software</p>
            <h1>Run your restaurant. <em>Scan to bill.</em></h1>
            <p className="marketing-lede">One workspace for QR orders, kitchen tickets, and table billing.</p>
            <div className="marketing-actions">
              <Link href="/join" className="marketing-button">Get early access <ArrowRight size={17} aria-hidden="true" /></Link>
              <Link href="#restaurant-demo" className="marketing-button marketing-button-outline">See the demo <ArrowDown size={16} aria-hidden="true" /></Link>
            </div>
          </div>
          <div id="restaurant-demo" className="home-demo-anchor">
            <PublicServiceDemo />
          </div>
        </section>
        <div className="home-owner-section"><OwnerPreview /></div>
        <section className="marketing-wrap marketing-cta-wrap">
          <div className="marketing-cta">
            <h2>Bring Orvilo to your restaurant.</h2>
            <Link href="/join" className="marketing-button marketing-button-warm">Get early access <ArrowRight size={17} aria-hidden="true" /></Link>
          </div>
        </section>
      </main>
    </PublicShell>
  );
}
