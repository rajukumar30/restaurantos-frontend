import type {Metadata} from "next";
import {PublicShell,PublicIntro,PublicCTA} from "@/components/public-site";
import PricingCatalogue from "./pricing-catalogue";
export const metadata:Metadata={title:"Pricing | Orvilo",description:"Explore active Orvilo subscription plans and request early access."};
export default function Pricing(){return <PublicShell><main><PublicIntro eyebrow="Subscriptions" title="Choose the plan that fits your restaurant." description="Explore the currently available subscriptions. Select your preferred billing cycle, then apply for early access. No payment is collected with an application."/><PricingCatalogue/><PublicCTA/></main></PublicShell>}
