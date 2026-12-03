import Link from "next/link";
import type {MouseEventHandler} from "react";

export default function GuestOrderLink({href, onClick, number, status, description}: {
  href: string;
  onClick: MouseEventHandler<HTMLAnchorElement>;
  number: string;
  status: string;
  description: string;
}) {
  return <Link href={href} prefetch={false} onClick={onClick} className="block rounded-[var(--guest-radius)] border bg-[var(--guest-surface)] p-5">
    <div className="flex items-center justify-between gap-3">
      <strong>{number}</strong><span className="text-right text-xs font-bold text-[var(--guest-link)]">{status}</span>
    </div>
    <p className="mt-2 text-sm text-[var(--guest-muted)]">{description}</p>
    <p className="mt-3 text-sm font-bold text-[var(--guest-link)]">Track order →</p>
  </Link>;
}
