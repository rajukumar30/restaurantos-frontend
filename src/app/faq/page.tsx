import type {Metadata} from "next";
import Link from "next/link";
import {PublicQuestions, publicFAQ} from "@/components/public-faq";
import {PublicCTA, PublicIntro, PublicShell} from "@/components/public-site";

export const metadata: Metadata = {title: "Restaurant Management FAQ | Orvilo", description: "Answers about guest ordering, staff roles, guest payments, and early access."};
export default function FAQ() {
  return <PublicShell path="/faq"><main>
    <PublicIntro eyebrow="FAQ" title="Questions from restaurant teams." description="Find out how guests order, how staff track service, and what happens after you apply." />
    <section className="marketing-wrap marketing-faq">
      {publicFAQ.map(({title, questions}) => <div key={title}><h2>{title}</h2><PublicQuestions questions={questions} /></div>)}
    </section>
    <section className="marketing-wrap marketing-faq-next"><h2>Ready to see it in action?</h2><Link className="marketing-text-link" href="/explore">Explore the product tour →</Link></section><PublicCTA />
  </main></PublicShell>;
}
