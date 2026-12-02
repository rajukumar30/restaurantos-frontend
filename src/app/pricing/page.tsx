import type {Metadata} from "next";
import Link from "next/link";
import {ArrowRight} from "lucide-react";
import {PublicIntro, PublicShell} from "@/components/public-site";
import PricingCatalogue from "./pricing-catalogue";

export const metadata: Metadata = {title: "Restaurant Software Pricing | Orvilo", description: "View current monthly and annual Orvilo subscriptions and apply for early access."};
export default function Pricing() {
  return <PublicShell path="/pricing"><main>
    <PublicIntro eyebrow="Pricing" title="Find a plan for your restaurant." description="Compare available monthly and annual plans. You’ll confirm your plan during onboarding. Applying is free." />
    <PricingCatalogue />
    <section className="marketing-wrap marketing-content-block">
      <div className="marketing-pricing-note"><div><h2>See what your team can do with Orvilo.</h2><p>Explore the guest menu, kitchen display, table billing, and owner tools.</p></div><Link className="marketing-text-link" href="/features">Explore features <ArrowRight size={17} aria-hidden="true" /></Link></div>
    </section>
  </main></PublicShell>;
}
