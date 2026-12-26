import type {GuestMenuIssue} from "@/lib/guest-menu";

export default function GuestMenuRetry({issue, onRetry}: {issue: GuestMenuIssue; onRetry: () => void}) {
  return <div role="status" className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border p-3 text-sm">
    <p>{issue.message} {issue.kind === "invalid" && "Scan the current QR code or ask staff for help."}</p>
    <button className="ghost-button min-h-11" type="button" onClick={onRetry}>Retry menu</button>
  </div>;
}
