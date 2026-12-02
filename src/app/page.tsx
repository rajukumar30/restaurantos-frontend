import type {Metadata} from "next";
import Link from "next/link";
import {ArrowDown, ArrowRight, ChartNoAxesCombined, LayoutGrid, UsersRound, UtensilsCrossed} from "lucide-react";
import {PublicCTA, PublicShell} from "@/components/public-site";
import {PublicServiceDemo} from "@/components/public-service-demo";
import {PublicQuestions, homepageQuestions} from "@/components/public-faq";
import {PublicWorkflow} from "@/components/public-workflow";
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
        <div><p className="marketing-label">Owner dashboard</p><h2 id="home-owner-title">See what’s happening across your restaurant.</h2></div>
        <Link className="marketing-text-link" href="/features">Explore features <ArrowRight size={17} aria-hidden="true" /></Link>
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
            <h1>From table QR <em>to one bill.</em></h1>
            <p className="marketing-lede">Guests order from their phones, the kitchen gets each ticket, and staff settle one bill for the whole table visit.</p>
            <div className="marketing-actions">
              <Link href="/join" className="marketing-button">Request early access <ArrowRight size={17} aria-hidden="true" /></Link>
              <Link href="#restaurant-demo" className="marketing-button marketing-button-outline">See how it works <ArrowDown size={16} aria-hidden="true" /></Link>
            </div>
            <p className="home-apply-note">Free to apply. Invitations are sent as space opens up.</p>
          </div>
          <div id="restaurant-demo" className="home-demo-anchor">
            <PublicServiceDemo />
          </div>
        </section>
        <section className="marketing-section home-workflow" aria-labelledby="home-workflow-title">
          <div className="marketing-wrap">
            <div className="marketing-section-heading">
              <h2 id="home-workflow-title">Follow one table visit.</h2>
            </div>
            <PublicWorkflow />
          </div>
        </section>
        <div className="home-owner-section"><OwnerPreview /></div>
        <section className="marketing-wrap marketing-section home-next">
          <div className="home-pricing">
            <h2>Find your plan.</h2>
            <p>See current subscription prices and choose a preferred plan when you apply.</p>
            <Link href="/pricing" className="marketing-text-link">View pricing <ArrowRight size={17} aria-hidden="true" /></Link>
          </div>
          <div>
            <h2>Common questions</h2>
            <PublicQuestions questions={homepageQuestions} />
            <Link href="/faq" className="marketing-text-link">Read all FAQs <ArrowRight size={17} aria-hidden="true" /></Link>
          </div>
        </section>
        <PublicCTA />
      </main>
    </PublicShell>
  );
}
