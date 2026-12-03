import {redirect} from "next/navigation";

export default async function PickupOrdersRedirect({searchParams}: {searchParams: Promise<{branch?: string}>}) {
  const {branch} = await searchParams;
  redirect(branch ? "/owner/orders?branch=" + encodeURIComponent(branch) : "/owner/orders");
}
