# Orvilo Business — Android implementation

## Architecture and acceptance criteria
The Android package uses Android Browser Helper's Trusted Web Activity (TWA), not a duplicated React Native frontend or a JavaScript bridge. It launches the same HTTPS origin at /business and routes restaurant users to existing Owner/Staff screens. The website remains the source of truth. Backend authorization is unchanged. TWA is browser-engine powered: compatible Android browsers render without address bars only after Digital Asset Links verification; an unverified build may show browser controls. Do not present that as a finished app. External origins (e.g. receipts and payment providers) may show browser UI. Test all features on physical Android phones/tablets. No offline financial writes or auth/API caching.

## Build and signing
Package com.orvilo.business, debug com.orvilo.business.debug. JDK 17, SDK 36, Gradle 8.13, AGP 8.12.1. Run gradle -p android :app:assembleDebug :app:lintDebug. GitHub Actions Android APK uploads an installable debug artifact (zip containing APK), not a production release. Debug signing keys are temporary and deliberately not trusted by the production website.

Release build requires a stable private signing key owned/backed up securely by the project owner. Set protected GitHub environment android-release, approval rules and branch restrictions. Store ORVILO_SIGNING_STORE_BASE64, ORVILO_SIGNING_STORE_PASSWORD, ORVILO_SIGNING_KEY_ALIAS, ORVILO_SIGNING_KEY_PASSWORD as environment secrets. Never commit keys or paste secrets into chat. Run Android APK workflow with release=true from reviewed permitted branch. Workflow dispatch must be available on default branch. Release produces APK/AAB and verifies signing cert. Retain signing key and maintain increasing versionCode for updates. Do not replace package name after release.

Set Vercel production ORVILO_ANDROID_CERT_SHA256 to actual SHA-256 signing fingerprint in colon-separated format; only public certificate fingerprints, no private keys. For Play distribution add actual Play app-signing fingerprint as appropriate. Deploy site, check /.well-known/assetlinks.json returns 200 application/json with exact release package/fingerprint; no unsigned placeholder. Check /business launch and domain verification on physical Android. Do not disable validation or trust debug certs. No custom domain required for first pilot; changing origin needs explicit association and migration.

## Session work — outstanding launch blocker
Current website stores expiring JWT in localStorage and clears it on expiry/401; APK installation alone does not fix it. Never increase JWT lifetime to simulate persistent login. Implement rotating random refresh tokens stored as hashes in PostgreSQL, per-device sessions, expiry/idle policy, revocation after logout/password change/deactivation, reuse handling and tests. For TWA/web share secure same-origin HttpOnly Secure SameSite refresh cookie via deliberately scoped Next.js route handler/proxy; protect against CSRF and enforce exact origins, never expose refresh credentials to JS. Short-lived access tokens, coordinate refresh across tabs, do not blindly retry order/payment writes. Revalidate tenant/roles and refresh WebSocket auth, avoid redirect during transient network loss. Existing API/auth migration and physical-device testing required before production release. TWA uses browser-managed cookie security, not direct Android Keystore token storage; a future custom native auth bridge requires a separate design. No claim of persistent sessions yet.

## Verification checklist
- Signed APK install, launch without browser toolbar on verified origin, branded launch appearance.
- All permitted Owner/Staff routes and mobile landscape/tablet layouts, no permission escalation.
- Reopen app after process death, restart, token expiry and temporary network loss.
- Staff deactivation/password reset/manual logout revokes sessions; refresh replay fails.
- WebSocket reconnect, duplicate order/payment protection, native back, file uploads, receipts and payment links.
- Push notifications and delivery permissions are a later phase.
- Existing public and guest pages unchanged; no extra backend/database or paid hosting.
