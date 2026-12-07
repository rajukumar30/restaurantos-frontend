import { NextRequest, NextResponse } from "next/server";
import { tenantBaseDomain, tenantSubdomain } from "@/lib/tenant-domain";

/** Public hostname routing only. Protected operations still require backend JWT and membership authorization. */
export function middleware(request: NextRequest) {
  const hostname = (request.headers.get("host") ?? "").split(":")[0].toLowerCase().replace(/\.$/, "");
  if (!tenantBaseDomain || !hostname.endsWith("." + tenantBaseDomain)) return NextResponse.next();

  // Until the secure identity exchange is implemented, keep system hosts closed.
  // They must not be mistaken for guest restaurants or expose a partial login flow.
  const subdomain = tenantSubdomain(hostname);
  if (!subdomain) return new NextResponse("Restaurant not found", { status: 404 });
  const url = request.nextUrl.clone();
  url.pathname = "/tenant-host/" + subdomain;
  return NextResponse.rewrite(url);
}

export const config = { matcher: ["/", "/menu"] };
