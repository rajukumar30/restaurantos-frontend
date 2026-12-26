import { notFound, redirect } from "next/navigation";
import { validTenantSubdomain } from "@/lib/tenant-domain";

const API = process.env.RESTAURANTOS_INTERNAL_API_BASE_URL
  ?? process.env.NEXT_PUBLIC_API_BASE_URL
  ?? "https://krlio-g5egfgctbteadvc4.westus3-01.azurewebsites.net";

type DomainResponse = { success: boolean; data?: { slug?: string } };

export default async function TenantHostPage({
  params, searchParams
}: {
  params: Promise<{ subdomain: string }>;
  searchParams: Promise<{ branchId?: string | string[] }>;
}) {
  const { subdomain } = await params;
  if (!validTenantSubdomain(subdomain)) notFound();

  let slug: string | undefined;
  try {
    const response = await fetch(
      API + "/api/v1/public/restaurants/domains/" + encodeURIComponent(subdomain),
      { cache: "no-store", signal: AbortSignal.timeout(8000) }
    );
    if (!response.ok) notFound();
    const payload: DomainResponse = await response.json();
    if (!payload.success) notFound();
    slug = payload.data?.slug;
  } catch {
    notFound();
  }
  if (!slug || !/^[a-z0-9-]+$/.test(slug)) notFound();
  const { branchId } = await searchParams;
  const query = typeof branchId === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(branchId)
    ? "?branchId=" + encodeURIComponent(branchId) : "";
  redirect("/r/" + encodeURIComponent(slug) + "/menu" + query);
}
