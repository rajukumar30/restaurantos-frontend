export const pickupApi = process.env.NEXT_PUBLIC_API_BASE_URL ?? "https://krlio-g5egfgctbteadvc4.westus3-01.azurewebsites.net";
export const pickupMoney = (paise: number) => new Intl.NumberFormat("en-IN", {
  style: "currency", currency: "INR",
}).format(paise / 100);
export type PickupItem = {id: string; name: string; quantity: number; unitPricePaise: number; prepMinutes: number; status: "PREPARING" | "READY" | "COLLECTED"};
export type PickupQuote = {subtotalPaise: number; discountPaise: number; amountPaise: number; couponCode: string | null; gstPaise?: number};
export type PickupOrder = {id: string; pickupNumber: string | null; paidAt: string | null; amountPaise: number; items: PickupItem[]; notes?: string | null; couponCode?: string | null; discountPaise?: number; gstPaise?: number; contact?: {name: string; phone: string}};
export type PickupBranch = {id: string; name: string};
export const pickupStatus: Record<PickupItem["status"], string> = {
  PREPARING: "Preparing",
  READY: "Ready to collect",
  COLLECTED: "Collected",
};
export async function pickupRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(pickupApi + "/api/v1" + path, {...options, cache: "no-store"});
  if (response.status === 204) return undefined as T;
  const body = await response.json().catch(() => null);
  if (!response.ok || !body?.success) {
    throw new PickupError(response.status, body?.detail || body?.message || "Could not load pickup. Please try again.");
  }
  return body.data;
}
export class PickupError extends Error {
  constructor(public readonly status: number, message: string) { super(message); }
}

export function pickupIsCollected(order: PickupOrder) {
  return !!order.paidAt && order.items.length > 0 && order.items.every(item => item.status === "COLLECTED");
}

export async function pickupTrackingRequest(path: string, options: RequestInit): Promise<PickupOrder> {
  const controller = new AbortController();
  const source = options.signal;
  const cancel = () => controller.abort();
  if (source?.aborted) cancel();
  else source?.addEventListener("abort", cancel, {once: true});
  const timeout = setTimeout(cancel, 8000);
  try {
    return await pickupRequest<PickupOrder>(path, {...options, signal: controller.signal});
  } finally {
    clearTimeout(timeout);
    source?.removeEventListener("abort", cancel);
  }
}
