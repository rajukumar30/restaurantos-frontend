import { localDay } from "./order-dates";
import type { PickupOrder } from "./pickup";

function pickupOrderRows(orders: PickupOrder[]) {
  return orders.flatMap((order) => {
    if (!order.paidAt || !order.pickupNumber) return [];
    const status = order.items.every((item) => item.status === "COLLECTED")
      ? "COLLECTED"
      : order.items.every((item) => item.status !== "PREPARING")
        ? "READY"
        : "PREPARING";
    return [
      {
        id: order.id,
        orderNumber: order.pickupNumber,
        tableName: "Pickup #" + order.pickupNumber,
        status,
        totalAmount: order.amountPaise / 100,
        lineCount: order.items.length,
        itemCount: order.items.reduce(
          (total, item) => total + item.quantity,
          0,
        ),
        itemsSummary: order.items
          .map((item) => item.quantity + " × " + item.name)
          .join(", "),
        createdAt: order.paidAt,
        pickupItems: order.items,
        contact: order.contact,
        notes: order.notes,
      },
    ];
  });
}

export function pickupSnapshot(
  active: PickupOrder[],
  collected: PickupOrder[],
  params: URLSearchParams,
) {
  const timezone = "Asia/Kolkata";
  const today = localDay(new Date().toISOString(), timezone);
  const activeRows = pickupOrderRows(active);
  const mode = params.get("mode") ?? "live";
  const date = params.get("date");
  const query = (params.get("search") ?? "").toLowerCase();
  const status = params.get("status");
  const allRows =
    mode === "live"
      ? activeRows
      : [
          ...new Map(
            [...activeRows, ...pickupOrderRows(collected)].map((row) => [
              row.id,
              row,
            ]),
          ).values(),
        ].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
  const matching = allRows.filter(
    (row) =>
      (!date || localDay(row.createdAt, timezone) === date) &&
      (!query ||
        (row.tableName + " " + row.itemsSummary).toLowerCase().includes(query)),
  );
  const counts: Record<string, number> = { ALL: matching.length };
  for (const row of matching)
    counts[row.status] = (counts[row.status] ?? 0) + 1;
  const filtered = matching.filter(
    (row) => !status || status === "ALL" || row.status === status,
  );
  const size = 20;
  const page = Math.min(
    Number(params.get("page")) || 1,
    Math.max(1, Math.ceil(filtered.length / size)),
  );
  return {
    date,
    today,
    timezone,
    mode,
    counts,
    activeQueue: activeRows.length,
    olderActive: activeRows.filter(
      (row) => localDay(row.createdAt, timezone) < today,
    ).length,
    items: filtered.slice((page - 1) * size, page * size),
    total: filtered.length,
    page,
    size,
  };
}
