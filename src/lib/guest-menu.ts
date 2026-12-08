export type GuestMenuIssue = {kind: "invalid" | "paused" | "retry"; message: string};

export function guestMenuIssue(status?: number): GuestMenuIssue {
  if (status === 404 || status === 410) {
    return {kind: "invalid", message: "This QR code is invalid or no longer active."};
  }
  if (status === 403 || status === 423) {
    return {kind: "paused", message: "Ordering is paused for this location."};
  }
  return {kind: "retry", message: "The menu could not be refreshed. Your cart will stay here while you retry."};
}

export function retainPublishedDishes(cart: Record<string, number>, dishes: readonly {id: string}[]) {
  const published = new Set(dishes.map(item => item.id));
  const entries = Object.entries(cart);
  const retained = entries.filter(([id, quantity]) => published.has(id) && quantity > 0);
  return retained.length === entries.length ? cart : Object.fromEntries(retained);
}

export function guestCartTotalPaise(cart: Record<string, number>, dishes: readonly {id: string; price: number}[]) {
  return dishes.reduce((total, item) => total + Math.round(item.price * 100) * (cart[item.id] ?? 0), 0);
}

export function guestMenuMatches(search: string, item: {name: string; description?: string | null}) {
  const text = `${item.name} ${item.description ?? ""}`.toLowerCase();
  return search.toLowerCase().trim().split(/\s+/).every(word => text.includes(word));
}
