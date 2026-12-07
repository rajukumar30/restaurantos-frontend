# Restaurant domains

The existing tenant subdomain column and unique constraint assign a DNS-safe label at onboarding (including invitation registration). No per-restaurant DNS or deployment is needed.

Configure wildcard DNS and HTTPS for `*.orvilo.byraju.in` and the platform domain `orvilo.byraju.in` on the same frontend. The frontend defaults to this namespace; set NEXT_PUBLIC_TENANT_BASE_DOMAIN at build time and RESTAURANTOS_TENANT_BASE_DOMAIN on the backend to the same value when migrating. NEXT_PUBLIC_API_BASE_URL must point to the deployed backend. The optional RESTAURANTOS_INTERNAL_API_BASE_URL must point to the same backend.

The restaurant root and /menu resolve the assigned active subdomain and redirect to the existing public menu on the same host. Pickup restaurants can start ordering from that menu; table-service guests use their existing QR tokens. Owner/staff authentication remains on the main platform. Existing QR URLs and path-based URLs remain supported.

Release checks: backend CI and deployment, frontend build, valid wildcard TLS; open an existing active restaurant, unknown subdomain (404), inactive restaurant (404), duplicate restaurant names, invitation registration, guest menu and pickup checkout, and legacy login/QR flows. The hostname is a public routing hint, not an authorization boundary. JWT membership and guest tokens continue to authorize API operations.

## OR-56 / OR-57 / OR-58: centralized identity rollout

System labels: id, admin, api, auth, assets, cdn, www, app, support, login, mail, status, docs. These cannot be restaurant addresses. Before backend migration V1046, check for existing collisions and resolve them explicitly without silently renaming any tenant.

Phase 1 only reserves the namespace. Existing platform login remains functional. Do not enable identity or admin host redirects until the destination-bound one-time code exchange and backend workspace scope are complete. The current localStorage credentials are origin-specific; never copy them through URL parameters or a domain-wide cookie. 

Release gate for OR-57: use exact destination origins, random one-time codes stored hashed with short expiry and atomically consumed, bind exchange to a browser-initiated state/proof, revalidate tenant membership and role, prohibit open redirects, isolate workspace sessions, preserve legacy login and QR routes, and verify logout/revocation, replay, cross-tenant denial and MFA behavior before enabling production redirects.

OR-57 implementation checkpoint: backend V1047 adds a hashed 60-second transfer-code store with atomic DELETE RETURNING and exact origin/tenant/proof binding. Frontend workspace-transfer.ts generates proof and state in the destination tab. Neither is wired to public endpoints or navigation yet. Next: authenticate source, resolve active membership and current role, validate source session on exchange, mint tenant-scoped sessions, enforce REST and websocket scope, then connect the identity and callback pages with rollout flag. Central logout/revocation remains a release gate.
