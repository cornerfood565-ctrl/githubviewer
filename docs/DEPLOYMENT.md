# Deployment (Vercel)

1. Push this repository to GitHub and import it in Vercel (framework: Next.js).
2. Add every variable from `.env.example` in Project Settings → Environment
   Variables. Use production URLs for `NEXT_PUBLIC_APP_URL` and set
   `NODE_ENV=production` semantics via Vercel defaults.
3. Apply `supabase/migrations/001_init.sql` to your Supabase project.
4. Deploy. Vercel Cron (`vercel.json`) automatically schedules
   `GET /api/cron/reminders` every 5 minutes; set `CRON_SECRET` so Vercel
   authenticates the calls.
5. Verify: sign up → Connect GitHub → sync repositories → Inspect Project →
   open the report → save a Discord webhook and send a test → create a
   reminder due in the next few minutes.

## Notes

- `maxDuration` is set on the inspect route (300 s) for multi-chunk Groq runs.
- The in-memory rate limiter is single-instance; for multiple instances move
  it to Upstash Redis (see `lib/rateLimit.ts`).
- Local mode (`data/local-db.json`) is development-only and must not be used
  in production — set the Supabase variables.
