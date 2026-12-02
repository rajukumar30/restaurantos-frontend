import {ArrowUpRight, BellRing, CreditCard, Utensils} from "lucide-react";
import {safeImage, type Branding} from "@/lib/guest-branding";

const steps = [
  {label: "Choose dishes", icon: Utensils},
  {label: "Pay online", icon: CreditCard},
  {label: "Collect at counter", icon: BellRing},
];

export default function PickupGuestGuide({branding, onTrack}: {branding: Branding; onTrack: () => void}) {
  const cover = branding.showBanner ? safeImage(branding.bannerUrl) : "";
  return <section aria-label="How self-service works" className="mb-7 overflow-hidden rounded-[var(--guest-radius)] border bg-[var(--guest-surface)] shadow-sm sm:mb-9">
    <div className="relative isolate overflow-hidden bg-[var(--guest-primary)] px-5 py-5 text-[var(--guest-primary-text)] sm:px-7 sm:py-6">
      {cover ? <div aria-hidden="true" className="absolute inset-0 -z-10 bg-cover bg-center"
        style={{backgroundImage: `linear-gradient(90deg, rgba(0,0,0,.84), rgba(0,0,0,.56)), url("${cover.replaceAll('"', '%22')}")`}}/> :
        <div aria-hidden="true" className="guest-hero-ornament absolute -z-10"/>}
      <div className={cover ? "text-white" : undefined}>
        <h1 className="max-w-[20ch] text-[clamp(1.65rem,6vw,2.45rem)] font-extrabold leading-[1.12]">Order &amp; pay here</h1>
        <p className="mt-2 max-w-[40ch] text-sm leading-5 opacity-90">Sit at any free table. We’ll show you when to collect your food.</p>
      </div>
    </div>
    <div className="px-4 pb-3 pt-4 sm:px-6">
      <ol className="grid grid-cols-3 divide-x divide-[var(--guest-border)]">
        {steps.map(({label, icon: Icon}) => <li key={label}
          className="flex min-w-0 flex-col items-center gap-1.5 px-1 text-center text-[11px] font-bold leading-snug sm:text-sm">
          <span className="grid size-8 place-items-center rounded-lg bg-[var(--guest-tint)] text-[var(--guest-link)]"><Icon aria-hidden size={16}/></span>
          {label}
        </li>)}
      </ol>
      <div className="mt-3 flex justify-center border-t border-[var(--guest-border)] pt-1">
        <button type="button" onClick={onTrack} className="inline-flex min-h-10 items-center gap-1.5 text-sm font-bold text-[var(--guest-link)]">
          Track my order <ArrowUpRight size={15} aria-hidden/>
        </button>
      </div>
    </div>
  </section>;
}
