# Orvilo Business native preview

React Native/TypeScript with Expo SDK 54. Uses native views, not a WebView, TWA or browser wrapper. The isolated test application ID is com.orvilo.business.nativepreview; it can coexist with the old test APK. Run npm install, npm run typecheck and npm run android for development. CI builds a standalone APK with bundled JS and test signing; no Metro server required. Do not distribute as production.

Phase 1: native welcome, role preview selector, native role-specific tab navigation, safe areas and Android back navigation. All roles are sample previews, no credential entry, no data mutations, no fake revenue/orders, no privilege assignment.

Phase 2 release gate: design native identity contract for the Spring Boot backend (secure browser OAuth-style authorization code + PKCE or dedicated reviewed mobile API, exact app callback, one-time grants, tenant-scoped tokens, MFA, rotating revocable refresh sessions backed by secure Android storage). Existing web workspace transfer uses origin-bound browser proofs; do not reuse browser localStorage, spoof Origin or bypass workspace checks. Use server-issued memberships/roles and entitlement checks, never preview role selector, for live screens. Implement real APIs incrementally with retry, WebSocket recovery and payment idempotency.

Testing: confirm APK launches without Chrome/Metro, all preview tabs and Android back work, physical phone portrait/tablet layouts. Confirm actual launch before declaring P0 resolved. No production site or TWA changes. Production signing, CI lockfile and security checks required before release.
