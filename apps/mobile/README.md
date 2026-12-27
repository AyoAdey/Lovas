# Lovas mobile foundation

An independent Expo app; the original browser concept remains at the repository root. The foundation requires a Supabase development backend, not simulated users. No production service is configured.

1. In this directory, run npm ci.
2. Copy .env.example to .env.local with the **development** project URL and anon/publishable key only. Never expose service-role keys. For email OTP instead of links, configure the Supabase magic-link template to include the six-digit {{ .Token }}. Use synthetic test accounts and configure mail delivery before testing.
3. Apply the repository's pairing migration to a disposable development database only. Never apply it to a production project without review.
4. Run npm run typecheck, then npx expo start --web (keep Codespaces forwarded port private). Browser sessions are memory-only. Native apps use SecureStore; native build/device validation is still required.
5. Create accounts A and B in separate browsers/devices; each chooses their name. A creates and privately shares a token, B reviews and accepts, A confirms B. Both can now see their shared space; either can leave without the other's permission. Accounts C and D have no access to A/B. Chat and Home mood sharing now use authenticated database RPCs. Plans remains an explicit placeholder.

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
