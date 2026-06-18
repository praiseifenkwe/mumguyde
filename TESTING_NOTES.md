# ⚠️ Temporary testing bypass — REMOVE BEFORE REAL LAUNCH

This file tracks a temporary change made to work around Supabase's email
rate limit during hackathon testing. Supabase's free-tier project has a
strict limit on how many OTP emails it can send per hour (shared test SMTP
relay), which was blocking repeated login testing.

**What this bypass does:** lets you log in by entering any email, then
typing the fixed code `000000` instead of waiting for a real emailed OTP.
It mints a real, valid Supabase session via the admin API server-side — so
the rest of the app behaves exactly as if you'd logged in normally.

This does **not** touch the `/api/ask` rate limiter (10 req/min per IP) —
that one was restored and was never part of this bypass.

## How to revert (when asked)

1. **`mobile/.env.local`** — delete the `EXPO_PUBLIC_DEV_LOGIN_ENABLED=true` line
   (or set it to `false`).
2. **`api/.env.local`** — delete the `DEV_LOGIN_ENABLED=true` line (or set it
   to `false`). This alone disables `/api/dev-login` even if the code stays.
3. To fully remove the code (not just disable it):
   - Delete `api/src/dev-login.ts`
   - Remove the `/api/dev-login` route entry from `api/vercel.json`
   - In `mobile/src/app/(auth)/email.tsx`: remove the `devLoginEnabled` check
     and the `if (!devLoginEnabled)` wrapper around the real `signInWithOtp`
     call, so it always sends a real OTP again.
   - In `mobile/src/app/(auth)/verify.tsx`: remove the `DEV_LOGIN_ENABLED`/
     `DEV_LOGIN_CODE` constants and the `if (DEV_LOGIN_ENABLED && code ===
     DEV_LOGIN_CODE)` branch in `handleVerify`, keeping only the real
     `supabase.auth.verifyOtp` path.

## Files touched for this bypass

- `api/src/dev-login.ts` (new)
- `api/vercel.json` (added route)
- `api/.env.local` (new — also has `SUPABASE_URL`/`SUPABASE_SERVICE_ROLE_KEY`
  needed for other API features, not just this bypass)
- `mobile/.env.local` (added `EXPO_PUBLIC_DEV_LOGIN_ENABLED=true`)
- `mobile/src/app/(auth)/email.tsx` (skips real OTP send when enabled)
- `mobile/src/app/(auth)/verify.tsx` (accepts `000000` when enabled)

## Real fix for the underlying problem (for later)

The actual issue is Supabase's default email sending limit. To fix properly
post-hackathon: Supabase Dashboard → Authentication → SMTP Settings → add a
real SMTP provider (e.g. Resend, SendGrid free tier). That removes the
shared-relay limit entirely and this whole bypass becomes unnecessary.
