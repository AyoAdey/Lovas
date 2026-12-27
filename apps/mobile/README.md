# Lovas mobile foundation

An independent Expo app; the original browser concept remains at the repository root. The foundation requires a Supabase development backend, not simulated users. No production service is configured.

1. In this directory, run npm ci.
2. Copy .env.example to .env.local with the **development** project URL and anon/publishable key only. Never expose service-role keys. For email OTP instead of links, configure the Supabase magic-link template to include the six-digit {{ .Token }}. Use synthetic test accounts and configure mail delivery before testing.
3. Apply the repository's pairing migration to a disposable development database only. Never apply it to a production project without review.
4. Run npm run typecheck, then npx expo start --web (keep Codespaces forwarded port private). Browser sessions are memory-only. Native apps use SecureStore; native build/device validation is still required.
5. Create accounts A and B in separate browsers/devices; each chooses their name. A creates and privately shares a token, B reviews and accepts, A confirms B. Both can now see their shared space; either can leave without the other's permission. Accounts C and D have no access to A/B. Chat, Plans and relationship content are explicit placeholders, not implemented features.

Before real users: validate hosted Supabase Auth and RLS with independent sessions; finalize deletion and retention, email abuse controls, native token storage, cross-device notification privacy, and encryption policy. This does not claim end-to-end encryption.

## Local backend tests (no hosted project)

Run from the repository root:

- bash scripts/test-pairing.sh: disposable PostgreSQL isolation and consent tests.
- npx supabase@2.122.1 start -x realtime,storage-api,imgproxy,studio,edge-runtime,logflare,vector,supavisor,postgres-meta: local Auth and REST services.
- Set LOVAS_TEST_ANON_KEY to the local public anon key from Supabase status, then run node apps/mobile/scripts/test-local-pairing.mjs to verify real OTP with synthetic accounts via Mailpit.
- Keep all forwarded ports private. Stop the local stack with npx supabase@2.122.1 stop after testing. No hosted project required.

Native device and connected UI flows still require independent testing before a pilot.
