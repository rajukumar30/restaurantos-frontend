export const tenantBaseDomain = (process.env.NEXT_PUBLIC_TENANT_BASE_DOMAIN ?? "orvilo.byraju.in").trim().toLowerCase().replace(/\.$/, "");
export const reservedSubdomains = ["www", "admin", "api", "app", "support", "login", "mail", "status", "docs", "id", "auth", "assets", "cdn"] as const;
const labelPattern = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;
export function validTenantSubdomain(value: string): boolean {
  return labelPattern.test(value) && !(reservedSubdomains as readonly string[]).includes(value);
}
export function tenantSubdomain(hostname: string): string | null {
  const host = hostname.toLowerCase().replace(/\.$/, "");
  if (!tenantBaseDomain || !host.endsWith("." + tenantBaseDomain)) return null;
  const label = host.slice(0, -(tenantBaseDomain.length + 1));
  return validTenantSubdomain(label) ? label : null;
}
export function restaurantWebsite(subdomain: string | null | undefined): string | null {
  if (!subdomain || !validTenantSubdomain(subdomain) || !tenantBaseDomain) return null;
  if (!/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/.test(tenantBaseDomain)) return null;
  return "https://" + subdomain + "." + tenantBaseDomain;
}
