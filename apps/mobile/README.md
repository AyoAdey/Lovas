# Lovas mobile foundation

An independent Expo app; the original browser concept remains at the repository root. The foundation requires a Supabase development backend, not simulated users. No production service is configured.

1. In this directory, run npm ci.
2. Copy .env.example to .env.local with the **development** project URL and anon/publishable key only. Never expose service-role keys. For email OTP instead of links, configure the Supabase magic-link template to include the six-digit {{ .Token }}. Use synthetic test accounts and configure mail delivery before testing.
3. Apply the repository's pairing migration to a disposable development database only. Never apply it to a production project without review.
4. Run npm run typecheck, then npx expo start --web (keep Codespaces forwarded port private). Browser sessions are memory-only. Native apps use SecureStore; native build/device validation is still required.
5. Create accounts A and B in separate browsers/devices; each chooses their name. A creates and privately shares a token, B reviews and accepts, A confirms B. Both can now see their shared space; either can leave without the other's permission. Accounts C and D have no access to A/B. Chat, Home check-ins, and shared Plans use authenticated database RPCs.

Before real users: validate hosted Supabase Auth and RLS with independent sessions; finalize deletion and retention, email abuse controls, native token storage, cross-device notification privacy, and encryption policy. This does not claim end-to-end encryption.

## Local backend tests (no hosted project)

Run from the repository root:

- bash scripts/test-pairing.sh: disposable PostgreSQL isolation and consent tests.
- npx supabase@2.122.1 start -x realtime,storage-api,imgproxy,studio,edge-runtime,logflare,vector,supavisor,postgres-meta: local Auth and REST services.
- Set LOVAS_TEST_ANON_KEY to the local public anon key from Supabase status, then run node apps/mobile/scripts/test-local-pairing.mjs to verify real OTP with synthetic accounts via Mailpit.
- Keep all forwarded ports private. Stop the local stack with npx supabase@2.122.1 stop after testing. No hosted project required.

Native devices still require independent validation before a pilot. Two independent mobile browser contexts passed the connected UI journey.

## Connected communication and private Codespaces preview

- From the repo root, run bash scripts/start-private-preview.sh to start the local Supabase stack, apply pending local migrations, build the app, and start the same-origin development preview. Keep port 8081 and the Mailpit test inbox on 54324 private. Stop forwarding 54321 and 54322. Never deploy this development server publicly or use real personal data.
- Use two browser tabs with distinct fictional @example.com addresses. Retrieve each OTP from the private Mailpit inbox; accept and confirm the invite using both accounts. Browser sessions are memory-only, so reloading signs you out.
- Share or withdraw a mood with an optional note. It expires from the visible feed after 24 hours. Chat stores actual text messages with server timestamps and idempotent retries; only active members can read/write. The UI polls every 3 seconds while focused; it displays the latest 100 messages. Separate native-device testing, pagination, push, realtime subscriptions, deletion/retention policy, encryption decisions and production hardening remain outstanding.
- For the UI test: install Chromium via npx playwright install --with-deps chromium from apps/mobile, then run LOVAS_TEST_WEB_URL=http://127.0.0.1:8081 node scripts/test-ui.mjs --features. Run node scripts/test-preview-guards.mjs to verify the private proxy rejects unexpected origins and disabled endpoints. Run bash scripts/test-communication.sh from the repo root for isolated adversarial SQL checks.
- Stop the preview process and run npx supabase@2.122.1 stop when finished. Stop the Codespace when not needed.

## Shared Plans

- Browse date ideas even before pairing. After pairing, use an idea or create a custom title, date, local time, and optional location/note. Proposals count as the creator's consent, and only the other partner can accept or decline.
- A revised proposal invalidates earlier confirmation; the old time is removed from the calendar until both agree on its current revision. Either partner can cancel a future proposal or confirmed plan. Closed and past plans appear in history.
- Calendar lists confirmed plans only, grouped by the viewer's local day. Home shows the next confirmed future plan. Dates are persisted as UTC instants with the proposal's named timezone. Invalid/past input is rejected; ambiguous DST times use the device's normal local-time conversion.
- Each partner can independently opt in to a 15-minute, one-hour or one-day reminder on a confirmed revision. The reminder appears in Home and Plans while the app is open and within the reminder window. No push/background scheduling yet; rescheduling/cancellation clears reminders for the previous revision.
- Tests: from the root run bash scripts/test-plans.sh. From apps/mobile run node scripts/test-plans-unit.mjs and LOVAS_TEST_WEB_URL=http://127.0.0.1:8081 node scripts/test-ui.mjs --features --plans against a current private preview.

Production notification scheduling, device testing, history pagination, account lifecycle and retention review remain outside this implementation.

## Us: daily questions and memories

- A new prompt appears each UTC day. Both partners receive the same prompt. Each may submit, revise, or skip until both have submitted; after the reveal, answers are immutable. Unrevealed partner text is never returned by the API. The archive shows up to the 30 most recent mutually revealed prior days; a shared timezone preference and longer archive pagination remain future work.
- Text memories are shared explicitly. A partner may record a memory for a past confirmed plan only once, after it occurred, or enter a standalone memory. Date memories use the confirmed plan's original timezone date. The timeline is sorted by occurrence date, not submission order. Only the person who shared a memory may remove it for both; copied content cannot be recalled. The feed is limited to 200 recent memories.
- Active pair membership gates all question and memory access; neither direct table access nor former-pair access is allowed. This is not E2EE, and full retention/account deletion and media handling remain production work.
- Run bash scripts/test-us.sh from the root for isolated database checks. Run LOVAS_TEST_WEB_URL=http://127.0.0.1:8081 node scripts/test-ui.mjs --features --plans --us from apps/mobile for the connected browser workflow.

## Design fidelity

The existing root prototype (index.html, styles.css and app.js) is the visual and interaction reference, while the Expo app uses real paired accounts and the existing secured backend. The mobile app uses the original Lovas wordmark, rendered line icons, white/pink/lavender palette and cropped illustrative cover. Home shows actual paired names, mood, completed-date memories and next confirmed plan; no invented relationship countdown or simulated presence. Chat has draft-only quick replies. Plans uses Dates, Calendar and Ideas views; Us has a compact question card, memories and accessible relationship settings. The initial prototype and its simulated data are unchanged.

Rebuild the locally bundled artwork from the original assets with node scripts/build-brand-assets.mjs in apps/mobile (Playwright Chromium required). The bundled source font and image originate in the root prototype; license information is in the repository root. The real anniversary setup/countdown, voice/video calls, playlist controls, push notifications and native-device validation are still future work, not simulated in the connected experience.

## Native internal preview with Google sign-in (iOS and Android)

This adds a separate Google-account login path for native testing; the private Codespaces web preview remains synthetic OTP via Mailpit. Google requests identity/email/profile only, not access to Gmail or other Google data. The native flow uses the system browser, PKCE code exchange, an exact callback and SecureStore. An Expo Go session cannot validate the custom scheme; install a signed preview build on each test device. Do not put actual relationship data into staging.

1. Create or select a **new, empty Lovas staging** Supabase project (not the Codespace local stack or an existing production database). Apply all repository migrations in order in that project only. Confirm RLS, RPC permissions and active-member isolation; do not import local test data. Set Google as the login provider; turn off email/password login and anonymous sign-in for this staging project, as no real SMTP is configured. Set a short test-user list in Google Cloud Auth Platform's Testing audience.
2. In the Google Cloud project for Lovas, create a Web application OAuth client with the exact Supabase Google callback shown by its dashboard (https://<project-ref>.supabase.co/auth/v1/callback). Enter the client ID and secret in Supabase Authentication > Providers > Google. Keep the secret in that dashboard, never in source, build env, or chat. In Supabase Authentication > URL Configuration add exactly lovas://auth/callback. Do not enable relaxed nonce validation or wildcard redirect addresses. Use the Google consent screen only for approved testers.
3. Set EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY to the staging project's HTTPS URL and publishable/anon key in the Expo preview environment. The EAS preview profile sets EXPO_PUBLIC_LOVAS_GOOGLE_AUTH=1 and disables the private dev proxy; the build hook rejects missing environment or non-public credentials.
4. From apps/mobile, sign in to an authorized Expo account, link an isolated Lovas preview EAS project, and disable unauthenticated internal build downloads in project settings. Preview-only package/bundle ID: com.ayoadey.lovas.preview. Confirm ownership and signing before generating credentials. For iPhone internal distribution, Apple Developer Program membership and registered test devices are required; use eas device:create for iOS test devices. Android uses an installable APK. Once account and signing access are approved, run npx eas-cli build --profile preview --platform all. Check plan/quota and do not authorize payment without the owner. No store submission is included.
5. Install both builds. Verify Google login/cancel/wrong account/signed out, app resume and session refresh, two independent accounts' invite/accept/confirm, cross-device chat, mood, Plans/calendar, daily answers, memories, and unpair access revocation. Verify keyboard, safe area, back navigation and app restart on both physical devices. Only call real device testing complete after both pass.

Outstanding outside the first internal preview: shared anniversary/settings, delivery/push/background reminders, native security review, real calls and playlists, media, account retention/deletion/export and store readiness (including applicable Apple sign-in requirements). This is not a production launch.

## Home carousel and anniversary

Swipe or tap dots/arrows to see the next anniversary, next confirmed plan and last completed date. Each partner proposes a relationship start date in Us > Relationship settings. Only matching proposals establish or revise it; the previous agreed date remains until both approve a change. The calendar shows days together and days until the next anniversary in the viewer's local calendar; Feb 29 anniversaries fall on Feb 28 in non-leap years. No fake anniversary is seeded. The photo override is opt-in for the private web development preview only: build with EXPO_PUBLIC_LOVAS_PRIVATE_HERO=1 and EXPO_PUBLIC_LOVAS_DEV_PROXY=1, then copy an authorized private PNG to private-hero.png in the temporary export directory outside Git. Never commit personal photos or enable this override in a distributed build. Native builds retain the original illustrative cover until private per-couple photo handling is implemented.

Run bash scripts/test-anniversary.sh, the anniversary unit test in apps/mobile, and test-ui.mjs --anniversary --features --plans --us against a local private preview.

### Hosted Google-only web preview

Keep the existing synthetic preview on port 8081. For real account testing, export web with the hosted Supabase URL and publishable key, GOOGLE_AUTH=1, DEV_PROXY=0, and EXPO_PUBLIC_LOVAS_WEB_ORIGIN set to the exact HTTPS private forwarded port origin (no trailing slash). Add that origin plus /auth/callback to Supabase Auth redirect URLs, without a wildcard. Run node scripts/hosted-preview.mjs <export-directory> on loopback 8082 and keep the forwarded port Private. The static server never proxies auth or data. Sign in using an authorized Google test account; tokens stay in memory, and only the PKCE verifier and random tab marker are kept in session storage. Reloading requires sign-in again. Do not bundle personal photographs in shared builds.
