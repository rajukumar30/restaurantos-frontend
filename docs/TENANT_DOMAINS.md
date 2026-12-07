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

### OR-57 backend authorization checkpoint

Backend workspace endpoints are implemented but disabled by default (`RESTAURANTOS_IDENTITY_ENABLED=false`). Do not enable in production until the browser flow, identity-only source token, centralized logout and regression gates pass.

- POST /api/v1/auth/workspace/issue: authenticated bearer request from exact identity origin; body tenantId (null only for admin), label, challenge. Server checks current authorized membership and label, or current platform role and MFA. Response contains a short-lived code and expiry.
- POST /api/v1/auth/workspace/exchange: request from exact destination origin with tenantId, label, code, verifier. Server atomically consumes the grant and rechecks identity, source revocation, membership/role and admin MFA; returns LoginResponse containing only the selected workspace and scoped bearer token.
- Scoped REST and WebSocket requests reject other tenant IDs, even if the same user is entitled to those tenants. Workspace credentials cannot outlive their source identity session; source revocation invalidates descendants.
- Browser flow still to implement: destination generates proof/state before redirecting back to identity, identity issues code, destination validates state and consumes verifier once, no JWT in URL. Use a trusted configured hostname and role-derived route; never use a caller-provided arbitrary redirect. Preserve legacy login and QR flows during staged rollout.

### OR-57 / OR-58 rollout and verification

Identity UI, workspace selection, destination callback, scoped dashboard guards and family logout are implemented. Production defaults remain disabled. Use the matching backend and frontend commits with RESTAURANTOS_IDENTITY_ENABLED and NEXT_PUBLIC_IDENTITY_ENABLED enabled only after the following gates: isolated CI tests pass, V1047–V1049 applied by Flyway, verified domain/TLS routes, staging browser E2E for owner/staff/admin (including MFA), multiple memberships, invalid credentials, duplicate email across tenants, expired/wrong-tab/replayed code, cross-tenant HTTP and realtime denial, centralized logout, QR ordering and payment regressions. Never enable just the frontend flag without working backend endpoints. Retain previous builds for rollback; do not manually edit Flyway history. The database uniqueness migration fails on duplicates rather than merging accounts.

Dec 8 production preflight: Vercel main/wildcard domain records verified; production Neon ResturantOS database has zero normalized email duplicate groups and zero reserved domain collisions; Flyway latest applied version 1046. New migrations have not been verified in production.

### Release verification checkpoint (Dec 8)

Vercel preview 0beb6ea is READY; previous missing staff import corrected. Backend CI 70707d6 passed; latest V1049 and HTTP integration changes must still pass. Neon production Flyway V1047 and V1048 now applied successfully. Production frontend is still an older deployment, not the identity-enabled release. Direct HTTPS checks from the assistant runtime could not resolve the production hostnames (not evidence of public DNS failure). Verify TLS and route behavior from a normal network. Do not turn on frontend identity flag before the backend is deployed, V1049 is present, and gated browser tests pass. Use dedicated test accounts, never real customer payments. If rollout fails, restore the prior frontend build and disable identity feature flags; do not reverse applied migrations manually.

Authenticated backend test: WorkspaceIdentityHttpPostgresTest runs on isolated PostgreSQL in Backend CI and exercises login, exact origin, browser proof, two authorized tenant memberships, replay rejection, tenant scope and session-family logout through actual MVC controllers. CI result remains pending. Browser test still required: complete the redirects on actual HTTPS hosts with an approved test owner, staff and admin, then verify menu/QR and payment regressions.
