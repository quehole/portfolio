# Quefolio Arcade community leaderboard

The Arcade keeps player identity, personal bests, run statistics, daily challenge progress, and achievements in browser storage. The community leaderboard is a separate, opt-in feature. It stays unavailable until its database is configured, and it never replaces local records.

## Configure Supabase

1. Create a Supabase project.
2. Run `database/arcade-leaderboard.sql` in the Supabase SQL editor.
3. In Vercel, add these server-side environment variables:
   - `SUPABASE_URL`: the project's HTTPS URL.
   - `SUPABASE_SERVICE_ROLE_KEY`: the project's server-only Supabase secret key (`sb_secret_...`), or the legacy service-role key if the project still uses it.
4. Redeploy the Vercel project.

Never expose the service-role key in browser code, public environment variables, or a committed file. The API checks that the URL is an HTTPS Supabase host and keeps the key server-side.

## Submission and integrity

Visitors can save a local player name without sharing anything publicly. They must separately enable score sharing before finished-game scores are submitted. Names are limited to 18 letters, numbers, spaces, dots, underscores, and hyphens. The API validates the game and score range and applies a best-effort in-memory submission rate limit.

The leaderboard supports `period=all`, `period=week`, and `period=month`. Weekly and monthly windows are applied to `created_at` in the Supabase query, covering the previous 7 or 30 days. The page combines this with a per-game filter and shows up to 20 scores.

This is an honor-system community board, not a cheat-proof competitive ranking. Scores are not replay-verified, and the per-instance rate limit is not a substitute for durable abuse prevention. Do not use it for prizes, wagering, or consequential rankings. If stronger integrity is required, add signed game sessions, durable rate limits, and server-side replay validation before presenting scores as verified.

If the environment variables are absent or the database is unreachable, the API returns an unavailable status. The Arcade continues to work with local records.
