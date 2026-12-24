# Quefolio Arcade community leaderboard

The Arcade keeps personal bests and achievements in browser storage. The optional community leaderboard is a separate, opt-in feature. It stays unavailable until its database is configured, and it never replaces local records.

## Configure Supabase

1. Create a Supabase project.
2. Run `database/arcade-leaderboard.sql` in the Supabase SQL editor.
3. In Vercel, add these server-side environment variables:
   - `SUPABASE_URL`: the project's HTTPS URL.
   - `SUPABASE_SERVICE_ROLE_KEY`: the project's service-role key.
4. Redeploy the Vercel project.

Never expose the service-role key in browser code, public environment variables, or a committed file. The API checks that the URL is an HTTPS Supabase host and keeps the key server-side.

## Submission and integrity

Visitors must explicitly enable score sharing and choose a display name. Only scores from a finished game are submitted. Names are limited to 18 letters, numbers, spaces, dots, underscores, and hyphens. The API validates the game and score range and applies a best-effort in-memory submission rate limit.

This is an honor-system community board, not a cheat-proof competitive ranking. Scores are not replay-verified, and the per-instance rate limit is not a substitute for durable abuse prevention. Do not use it for prizes, wagering, or consequential rankings. If stronger integrity is required, add signed game sessions, durable rate limits, and server-side replay validation before presenting scores as verified.

If the environment variables are absent or the database is unreachable, the API returns an unavailable status. The Arcade continues to work with local records.
