const fallbackApiOrigins = [
  "https://krlio-g5egfgctbteadvc4.westus3-01.azurewebsites.net",
  "https://restaurantos-backend-kz2r.onrender.com",
];
const razorpay = "https://*.razorpay.com";
const postalPincode = "https://api.postalpincode.in";

/** Pages have two built-in API fallbacks, so both stay reachable when no API URL is configured. */
export function apiOrigins(configured: string | undefined): string[] {
  if (!configured) return fallbackApiOrigins;
  try {
    const url = new URL(configured);
    return url.protocol === "https:" || url.protocol === "http:" ? [url.origin] : fallbackApiOrigins;
  } catch {
    return fallbackApiOrigins;
  }
}

/**
 * Only scripts carrying this request's nonce run, plus scripts those load themselves (Razorpay checkout).
 * React style attributes and the payment dialog still need inline styles.
 */
export function contentSecurityPolicy(nonce: string, configuredApi: string | undefined, development = false): string {
  const api = apiOrigins(configuredApi);
  const sockets = api.map(origin => origin.replace(/^http/, "ws"));
  return [
    ["default-src", "'self'"],
    ["script-src", "'self'", `'nonce-${nonce}'`, "'strict-dynamic'", ...(development ? ["'unsafe-eval'"] : [])],
    ["style-src", "'self'", "'unsafe-inline'"],
    ["img-src", "'self'", "data:", "blob:", "https:", ...api],
    ["font-src", "'self'", "data:"],
    ["connect-src", "'self'", ...api, ...sockets, postalPincode, razorpay, ...(development ? ["ws:"] : [])],
    ["frame-src", razorpay],
    ["form-action", "'self'", razorpay],
    ["object-src", "'none'"],
    ["base-uri", "'none'"],
    ["frame-ancestors", "'none'"],
  ].map(directive => directive.join(" ")).join("; ");
}
