import type {ReactNode} from "react";
import {ArrowLeft, Check, Clock3} from "lucide-react";

export function GuestOrderTrackingLayout({onBack, status, children}: {
  onBack: () => void;
  status?: ReactNode;
  children: ReactNode;
}) {
  return <section className="mx-auto max-w-lg">
    <button type="button" onClick={onBack} className="mb-4 inline-flex min-h-10 items-center gap-2 rounded-lg px-1 text-sm font-semibold text-[var(--guest-primary-link)]">
      <ArrowLeft size={18} aria-hidden/> Back to orders
    </button>
    <div className="mb-5 flex items-end justify-between gap-2">
      <div>
        <p className="text-[10px] font-semibold uppercase tracking-[.15em] text-[var(--guest-link)]">Your order</p>
        <h1 className="mt-1 text-2xl font-bold">Track your order</h1>
      </div>
      {status}
    </div>
    {children}
  </section>;
}

export function GuestOrderStatusCard({icon, headline, summary, number, numberLabel = "Order number", total}: {
  icon: ReactNode;
  headline: string;
  summary: string;
  number: string;
  numberLabel?: string;
  total: string;
}) {
  return <section className="overflow-hidden rounded-[var(--guest-radius)] bg-[var(--guest-primary)] text-[var(--guest-primary-text)] shadow-sm">
    <div className="flex items-start gap-3 p-5" role="status" aria-live="polite">
      <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-current">{icon}</div>
      <div className="min-w-0">
        <h2 className="text-lg font-bold">{headline}</h2>
        <p className="mt-1 text-sm leading-5">{summary}</p>
      </div>
    </div>
    <div className="flex items-center justify-between gap-4 border-t border-current px-5 py-3">
      <div className="min-w-0"><p className="text-[10px] font-semibold uppercase tracking-wider">{numberLabel}</p>
        <p className="mt-1 break-all text-sm font-bold">{number}</p></div>
      <div className="shrink-0 text-right"><p className="text-[10px] font-semibold uppercase tracking-wider">Total</p>
        <p className="mt-1 text-lg font-bold tabular-nums">{total}</p></div>
    </div>
  </section>;
}

export function GuestOrderTimeline({stages, finalStage}: {
  stages: readonly {key: string; label: string; state: string; description: string}[];
  finalStage: string;
}) {
  return <section className="panel mt-4 p-5">
    <h2 className="mb-5 text-base font-bold">Order progress</h2>
    <ol aria-label="Order progress">
      {stages.map((stage, i) => {
        const current = stage.state === "current";
        const done = stage.state === "complete";
        const finished = current && stage.key === finalStage;
        return <li key={stage.key} aria-current={current ? "step" : undefined}
          className={"relative flex gap-3 " + (i < stages.length - 1 ? "pb-5" : "")}>
          {i < stages.length - 1 && <div aria-hidden className={"absolute bottom-0 left-[16px] top-8 w-[2px] " +
            (done ? "bg-[var(--guest-success)]" : "bg-[var(--guest-border)]")}/>}
          <span className={"relative grid h-9 w-9 shrink-0 place-items-center rounded-full " +
            (current ? "bg-[var(--guest-accent)] text-[var(--guest-accent-text)]" : done
              ? "bg-[var(--guest-success-surface)] text-[var(--guest-success)]" : "bg-[var(--guest-soft)] text-[var(--guest-muted)]")}>
            {done || finished ? <Check size={17} aria-hidden/> : current ? <span className="h-2.5 w-2.5 rounded-full bg-current"/> : <Clock3 size={16} aria-hidden/>}
          </span>
          <div className="min-w-0 flex-1 pt-0.5">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <p className={"text-sm font-bold " + (current ? "text-[var(--guest-link)]" : done ? "text-[var(--guest-text)]" : "text-[var(--guest-muted)]")}>{stage.label}</p>
              {current && <span className="rounded-full border px-2 py-0.5 text-[10px] font-semibold text-[var(--guest-link)]">{finished ? "Finished" : "Current"}</span>}
            </div>
            <p className="mt-1 text-xs leading-5 text-[var(--guest-muted)]">{stage.description}</p>
          </div>
        </li>;
      })}
    </ol>
  </section>;
}
