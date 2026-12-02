import type {Metadata} from "next";
import Image from "next/image";
import Link from "next/link";
import {ArrowRight} from "lucide-react";
import {ChartNoAxesCombined, MapPin, Palette, Tag, UsersRound, UtensilsCrossed} from "lucide-react";
import {PublicCTA, PublicIntro, PublicShell} from "@/components/public-site";
import {ProductExample} from "@/components/public-workflow";

export const metadata: Metadata = {title: "Restaurant Management Features | Orvilo", description: "Explore QR ordering, kitchen tickets, live tables, combined bills, and reporting."};

const serviceTools = [
  {kind: "menu", label: "For guests", title: "Let guests order at the table.", text: "Put a QR code on each table. Guests can browse your menu, add dishes, and order from their phones. Update prices and availability from your workspace."},
  {kind: "kitchen", label: "For kitchen teams", title: "See what needs preparing.", text: "Orders appear as tickets in the kitchen display. Mark a ticket as preparing or ready so the floor team knows when to serve."},
  {kind: "bill", label: "For floor staff and cashiers", title: "Settle one bill per visit.", text: "Bring multiple rounds of orders together and record the payment once you’ve received it. Follow table status through service and cleaning."},
] as const;

const ownerTools = [
  {Icon: MapPin, title: "Live table view", text: "Check which tables are in use, ordering, or ready for cleaning."},
  {Icon: UsersRound, title: "Staff roles", text: "Manage access for owners, managers, kitchen staff, waiters, and cashiers."},
  {Icon: ChartNoAxesCombined, title: "Sales and dish reports", text: "Review sales, order activity, and your most popular dishes."},
  {Icon: Palette, title: "Branded menu", text: "Set your restaurant’s logo, colours, menu photos, and banner."},
  {Icon: Tag, title: "Coupons and offers", text: "Create promotions and set rules for when guests can use them."},
  {Icon: UtensilsCrossed, title: "Table service requests", text: "See requests from guests and coordinate who responds."},
];

export default function Features() {
  return <PublicShell path="/features"><main>
    <PublicIntro eyebrow="Features" title="The tools your restaurant needs during service." description="See what Orvilo looks like for a guest, a kitchen team, and a cashier. Features depend on your approved plan." />
    <section className="marketing-wrap marketing-feature-list" aria-label="Restaurant service tools">
      {serviceTools.map(({kind,label,title,text}) => (
        <article key={kind} id={kind==="menu"?"guest":kind} className="marketing-feature-row">
          <div><p className="marketing-label">{label}</p><h2>{title}</h2><p className="marketing-lede">{text}</p></div>
          <figure>{kind==="bill"?<ProductExample kind={kind}/>:<div className={"marketing-product-image "+(kind==="menu"?"marketing-product-phone":"")}><Image src={kind==="menu"?"/marketing/guest-view.webp":"/marketing/kitchen-view.webp"} width={kind==="menu"?360:1200} height={kind==="menu"?470:820} sizes="(max-width: 770px) 90vw, 50vw" alt={label+" illustrative interface"}/></div>}<figcaption className="marketing-caption">Illustrative product view</figcaption></figure>
        </article>
      ))}
    </section>
    <section className="marketing-wrap marketing-owner-feature"><div><p className="marketing-label">For restaurant owners</p><h2>See the business behind the service.</h2><p className="marketing-lede">Manage your menu, team and activity from one workspace.</p><Link className="marketing-text-link" href="/explore">Explore the workspaces <ArrowRight size={17}/></Link></div><div className="marketing-product-image"><Image src="/marketing/owner-view.webp" width={1200} height={820} sizes="(max-width: 770px) 90vw, 50vw" alt="Illustrative owner dashboard"/></div></section><section id="management" className="marketing-section marketing-workflow"><div className="marketing-wrap">
      <div className="marketing-section-heading"><h2>Manage what happens behind the scenes.</h2></div>
      <div className="marketing-flow-grid">
        {ownerTools.map(({Icon,title,text}) => <article className="marketing-flow-card" key={title}><span className="marketing-flow-icon"><Icon size={22} aria-hidden="true" /></span><h3>{title}</h3><p>{text}</p></article>)}
      </div>
    </div></section>
    <section className="marketing-wrap public-detail-section"><p className="marketing-label">More owner tools</p><h2>Manage the complete restaurant.</h2><div className="public-detail-grid">{[{title:"Analytics & reports",text:"Review date-range reports, recorded collections, top dishes and peak hours."},{title:"Menu & website",text:"Manage categories, dish photos, availability, logo and guest menu appearance."},{title:"Customer activity & feedback",text:"Explore masked guest-number activity, repeat visits and reviews from paid dining visits. Loyalty rewards are not enabled yet."},{title:"Promotions & offers",text:"Configure coupon eligibility, dates, minimum bill, maximum discount and per-contact usage limits. Final discounts are validated at checkout; guest phone numbers are unverified."},{title:"Tables, staff & permissions",text:"Create QR codes, configure ordering controls and assign staff roles and branches."},{title:"Plans & invoices",text:"Review approved features and subscription invoices. Automatic subscription renewal is not promised."}].map(({title,text})=><article key={title}><h2>{title}</h2><p>{text}</p></article>)}</div></section><PublicCTA />
  </main></PublicShell>;
}
