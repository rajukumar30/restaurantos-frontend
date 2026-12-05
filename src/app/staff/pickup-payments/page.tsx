"use client";

import PickupPaymentsWorkspace from "@/components/pickup-payments-workspace";
import {useStaffBootstrap} from "../bootstrap-context";

export default function PickupPaymentsPage() {
  const staff = useStaffBootstrap();
  return staff && <PickupPaymentsWorkspace tenant={staff.tenantId} token={staff.token} branches={staff.branches}/>;
}
