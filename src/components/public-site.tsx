import Link from "next/link";
import {ArrowRight, UtensilsCrossed} from "lucide-react";
import {PublicNavigation} from "./public-navigation";
import type {ReactNode} from "react";

const links = [
  ["/features", "Product"],
  ["/solutions", "Solutions"],
  ["/how-it-works", "How it works"],
  ["/pricing", "Pricing"],
  ["/security", "Security"],
  ["/faq", "FAQ"],
  ["/about", "About"],
] as const;

export function PublicBrand() {
  return (
    <Link href="/" className="marketing-brand" aria-label="Orvilo home">
      <span><UtensilsCrossed size={17} aria-hidden="true" /></span>Orvilo<span className="brand-dot" aria-hidden="true"/>
    </Link>
  );
}

export function PublicShell({children, path}: {children: ReactNode; path?: string}) {
  return (
    <div className="marketing">
      <a className="marketing-skip" href="#public-content">Skip to content</a>
      <PublicNavigation brand={<PublicBrand/>} path={path??"/"} links={links}/>
      <div id="public-content" tabIndex={-1}>{children}</div>
      <footer className="marketing-footer motion-public-footer">
        <div className="marketing-wrap">
          <div className="marketing-footer-row">
            <div><PublicBrand /><p>One connected workspace for restaurant teams.</p><Link className="marketing-text-link" href="/join">Request early access <ArrowRight size={16}/></Link></div>
            <nav aria-label="Footer navigation"><div><strong>Product</strong>{links.slice(0,3).map(([href,label])=><Link href={href} key={href}>{label}</Link>)}<Link href="/explore">Product tour</Link></div><div><strong>Company</strong><Link href="/about">About Orvilo</Link><Link href="/security">Security</Link><Link href="/faq">FAQ</Link></div><div><strong>Get started</strong><Link href="/pricing">Pricing</Link><Link href="/join">Early access</Link><Link href="/login">Sign in</Link></div></nav>
          </div>
          <div className="motion-footer-brand" aria-hidden="true">Orvilo<span>.</span></div><p className="marketing-copyright">© {new Date().getFullYear()} Orvilo <Link href="#public-content" className="motion-back-top">Back to top ↑</Link></p>
        </div>
      </footer>
    </div>
  );
}

export function PublicCTA() {
  return (
    <section className="marketing-wrap marketing-cta-wrap">
      <div className="marketing-cta">
        <div>
          <h2>Bring Orvilo to your restaurant.</h2>
          <p>Tell us about your restaurant to apply for early access. Applying is free.</p>
        </div>
        <Link href="/join" className="marketing-button marketing-button-warm">Request early access <ArrowRight size={17} aria-hidden="true" /></Link>
      </div>
    </section>
  );
}

export function PublicIntro({eyebrow, title, description}: {eyebrow: string; title: string; description: string}) {
  return (
    <section className="marketing-intro">
      <div className="marketing-wrap">
        <p className="marketing-label">{eyebrow}</p>
        <h1>{title}</h1>
        <p className="marketing-lede">{description}</p>
      </div>
    </section>
  );
}
