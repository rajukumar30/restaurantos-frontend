# Restaurant domains

The existing tenant subdomain column and unique constraint assign a DNS-safe label at onboarding (including invitation registration). No per-restaurant DNS or deployment is needed.

Configure wildcard DNS and HTTPS for `*.orvilo.byraju.in` and the platform domain `orvilo.byraju.in` on the same frontend. The frontend defaults to this namespace; set NEXT_PUBLIC_TENANT_BASE_DOMAIN at build time and RESTAURANTOS_TENANT_BASE_DOMAIN on the backend to the same value when migrating. NEXT_PUBLIC_API_BASE_URL must point to the deployed backend. The optional RESTAURANTOS_INTERNAL_API_BASE_URL must point to the same backend.

The restaurant root and /menu resolve the assigned active subdomain and redirect to the existing public menu on the same host. Pickup restaurants can start ordering from that menu; table-service guests use their existing QR tokens. Owner/staff authentication remains on the main platform. Existing QR URLs and path-based URLs remain supported.

Release checks: backend CI and deployment, frontend build, valid wildcard TLS; open an existing active restaurant, unknown subdomain (404), inactive restaurant (404), duplicate restaurant names, invitation registration, guest menu and pickup checkout, and legacy login/QR flows. The hostname is a public routing hint, not an authorization boundary. JWT membership and guest tokens continue to authorize API operations.
