"use client";

import {useContext} from "react";
import OrdersWorkspace from "@/components/orders-workspace";
import {OwnerServiceContext} from "@/lib/owner-service-context";

export default function OwnerOrders() {
  const service = useContext(OwnerServiceContext);
  return service ? <OrdersWorkspace key={service} selfService={service === "SELF_SERVICE_DINE_IN"}/> : null;
}
