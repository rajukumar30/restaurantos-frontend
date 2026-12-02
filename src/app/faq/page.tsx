import type {Metadata} from "next";
import {Plus} from "lucide-react";
import {PublicCTA, PublicIntro, PublicShell} from "@/components/public-site";

export const metadata: Metadata = {title: "Restaurant Management FAQ | Orvilo", description: "Answers about guest ordering, staff roles, guest payments, and early access."};
const groups = [
  {title: "Using Orvilo", questions: [
    ["Do guests need to install an app?", "Guests open the menu in their phone’s browser by scanning their table’s QR code. Ordering follows the rules you set for your restaurant."],
    ["How does the kitchen receive orders?", "New orders appear as tickets on the kitchen display. Staff can update the order status as it moves through preparation and service."],
    ["Can a table place a second order on the same bill?", "Yes. Orders from the same dining visit can be combined into a single table bill."],
    ["How are guest payments recorded?", "Staff record payments after confirming they’ve received them. Automatic online payment confirmation is currently unavailable."],
    ["Can staff have different permissions?", "Yes. Staff access can be restricted by role, branch, and the approved plan."],
  ]},
  {title: "Early access and plans", questions: [
    ["Can my restaurant start immediately?", "Applications are reviewed in batches based on available capacity. Selected restaurants receive an invitation to register."],
    ["Do I have to pay to apply?", "Applying is free. Your chosen plan is a preference for the application."],
    ["Can I use Orvilo at multiple branches?", "Tell us how many branches you operate when you apply. Onboarding starts with one branch. Additional access depends on your approved arrangement."],
    ["What should I do if my invitation expires?", "Request a replacement through the same channel where you received the invitation."],
  ]},
];
export default function FAQ() {
  return <PublicShell path="/faq"><main>
    <PublicIntro eyebrow="FAQ" title="Questions from restaurant teams." description="Find out how guests order, how staff track service, and what happens after you apply." />
    <section className="marketing-wrap marketing-faq">
      {groups.map(({title,questions}) => <div key={title}><h2>{title}</h2><div className="marketing-questions">{questions.map(([question,answer]) => <details key={question}><summary>{question}<Plus size={18} aria-hidden="true" /></summary><p>{answer}</p></details>)}</div></div>)}
    </section>
    <PublicCTA />
  </main></PublicShell>;
}
