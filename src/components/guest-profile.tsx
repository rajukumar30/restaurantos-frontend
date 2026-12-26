import type { ReactNode } from "react";
import { UserRound } from "lucide-react";

export function GuestPageTitle({
  restaurant,
  title,
  description,
}: {
  restaurant?: string;
  title: string;
  description?: string;
}) {
  return (
    <header className="mb-6">
      {restaurant && (
        <p className="text-xs font-bold uppercase tracking-widest text-[var(--guest-link)]">
          {restaurant}
        </p>
      )}
      <h1 className="mt-2 text-3xl font-black">{title}</h1>
      {description && (
        <p className="mt-2 text-sm text-[var(--guest-muted)]">{description}</p>
      )}
    </header>
  );
}

export function GuestProfile({
  name,
  status,
  children,
}: {
  name: string;
  status: string;
  children: ReactNode;
}) {
  return (
    <div className="overflow-hidden rounded-[var(--guest-radius)] border border-[var(--guest-border)] bg-[var(--guest-surface)] shadow-sm">
      <div className="h-20 bg-[linear-gradient(120deg,var(--guest-primary),var(--guest-accent))]" />
      <div className="p-6">
        <div className="mb-6 flex items-center gap-4">
          <div className="-mt-10 grid h-16 w-16 shrink-0 place-items-center rounded-[var(--guest-radius)] border-4 border-[var(--guest-surface)] bg-[var(--guest-tint)] shadow-sm">
            <UserRound size={28} aria-hidden />
          </div>
          <div>
            <h2 className="text-xl font-extrabold">{name}</h2>
            <p className="text-sm text-[var(--guest-muted)]">{status}</p>
          </div>
        </div>
        {children}
      </div>
    </div>
  );
}
