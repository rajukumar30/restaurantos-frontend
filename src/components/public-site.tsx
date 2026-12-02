import Link from "next/link";
import {ArrowRight, Menu, UtensilsCrossed} from "lucide-react";
import type {ReactNode} from "react";

const links = [
  ["/features", "Product"],
  ["/solutions", "Solutions"],
  ["/how-it-works", "How it works"],
  ["/pricing", "Pricing"],
  ["/security", "Security"],
  ["/faq", "FAQ"],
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
      <header className="marketing-header">
        <div className="marketing-wrap marketing-header-inner">
          <PublicBrand />
          <nav aria-label="Public navigation">
            {links.map(([href, label]) => <Link href={href} key={href} aria-current={path === href ? "page" : undefined}>{label}</Link>)}
          </nav>
          <div className="marketing-header-actions">
            <Link href="/login">Sign in</Link>
            <Link href="/join" className="marketing-button marketing-button-small">Get started <ArrowRight size={14} aria-hidden="true"/></Link>
            <button type="button" className="mobile-menu-trigger" popoverTarget="public-menu" aria-label="Open navigation"><Menu size={20}/></button>
            <div id="public-menu" popover="auto">
              <nav aria-label="Mobile navigation">
                {links.map(([href,label]) => <Link key={href} href={href} aria-current={path===href?"page":undefined}>{label}</Link>)}
                <Link href="/explore">Product tour</Link><Link href="/about">About</Link><Link href="/login">Sign in</Link>
              </nav>
            </div>
          </div>
        </div>
      </header>
      <div id="public-content" tabIndex={-1}>{children}</div>
      <footer className="marketing-footer">
        <div className="marketing-wrap">
          <div className="marketing-footer-row">
            <div><PublicBrand /><p>One connected workspace for restaurant teams.</p><Link className="marketing-text-link" href="/join">Request early access <ArrowRight size={16}/></Link></div>
            <nav aria-label="Footer navigation"><div><strong>Product</strong>{links.slice(0,3).map(([href,label])=><Link href={href} key={href}>{label}</Link>)}<Link href="/explore">Product tour</Link></div><div><strong>Company</strong><Link href="/about">About Orvilo</Link><Link href="/security">Security</Link><Link href="/faq">FAQ</Link></div><div><strong>Get started</strong><Link href="/pricing">Pricing</Link><Link href="/join">Early access</Link><Link href="/login">Sign in</Link></div></nav>
          </div>
          <p className="marketing-copyright">© {new Date().getFullYear()} Orvilo</p>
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
