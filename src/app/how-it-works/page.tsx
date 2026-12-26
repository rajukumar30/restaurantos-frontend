import type {Metadata} from "next";
import {PublicCTA, PublicIntro, PublicShell} from "@/components/public-site";
import {PublicWorkflow,ProductExample} from "@/components/public-workflow";

export const metadata: Metadata = {title: "How Orvilo Works", description: "Follow a table’s order from QR scan through the kitchen and checkout. Learn how to set up your restaurant."};
const setup = [
  ["Apply for early access", "Tell us about your restaurant and select a preferred plan. Invitations are sent as space opens up."],
  ["Accept your invitation", "Open your private invitation link to review the approved plan and create your account."],
  ["Set up your restaurant", "Add your menu and staff, choose your ordering settings, and generate QR codes for your tables."],
  ["Open for service", "Place the codes on your tables. Your staff can follow orders through preparing, serving, and settling the bill."],
];
export default function HowItWorks() {
  return <PublicShell path="/how-it-works"><main>
    <PublicIntro eyebrow="How it works" title="Follow a table through an entire service." description="See what each person does, from the guest placing an order to the cashier closing the visit." />
    <section className="marketing-wrap marketing-content-block"><p className="marketing-label">During service</p><h2>A typical dining visit</h2><div className="marketing-visit-visual"><ProductExample kind="menu"/><ProductExample kind="kitchen"/><ProductExample kind="bill"/></div><p className="marketing-caption mb-5">Illustrative product views</p><PublicWorkflow /></section>
    <section className="marketing-section marketing-workflow"><div className="marketing-wrap marketing-setup">
      <div><p className="marketing-label">Getting started</p><h2>Set up Orvilo at your restaurant.</h2></div>
      <ol>{setup.map(([title, description], index) => <li key={title}><span aria-hidden="true">{index + 1}</span><div><h3>{title}</h3><p>{description}</p></div></li>)}</ol>
    </div></section>
    <PublicCTA />
  </main></PublicShell>;
}
