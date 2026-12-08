import type {Metadata} from "next";
import Link from "next/link";
import {ArrowRight} from "lucide-react";
import {PublicIntro, PublicShell} from "@/components/public-site";
import PricingCatalogue from "./pricing-catalogue";

export const metadata: Metadata = {title: "Restaurant Software Pricing | Orvilo", description: "View current monthly and annual Orvilo subscriptions and apply for early access."};
export default function Pricing() {
  return <PublicShell path="/pricing"><main>
    <PublicIntro eyebrow="Pricing" title="Find a plan for your restaurant." description="Compare current monthly and annual prices. Choose a plan preference when you apply for early access." />
    <PricingCatalogue /><section className="marketing-wrap marketing-pricing-steps"><h2>What happens after you apply?</h2><div className="marketing-flow-grid">{[["01","Apply for early access","Choose your preferred plan. Applying is free."],["02","Review your invitation","We confirm availability and your approved plan."],["03","Set up your restaurant","Create your workspace and prepare for your first service."]].map(([number,title,description])=><article className="marketing-flow-card" key={number}><span className="marketing-label">{number}</span><h3>{title}</h3><p>{description}</p></article>)}</div></section>
    <section className="marketing-wrap marketing-content-block">
      <div className="marketing-pricing-note"><div><h2>See what your team can do with Orvilo.</h2><p>Explore the guest menu, kitchen display, table billing, and owner tools.</p></div><Link className="marketing-text-link" href="/features">Explore features <ArrowRight size={17} aria-hidden="true" /></Link></div>
    </section>
  </main></PublicShell>;
}
