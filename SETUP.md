# Setup

## 1. Requirements
- Node.js 20+
- Supabase project
- GitHub App
- Groq API key
- Discord webhook or bot destination

## 2. Install
```bash
npm install
cp .env.example .env.local
npm run dev
```
Fill in the environment values. Never commit `.env.local`.

## 3. Supabase
Run `supabase/migrations/0001_initial_schema.sql` in the Supabase SQL editor. Enable email/password authentication and configure the site URL plus `/auth/callback` redirect URL.

## 4. Current implementation status
Implemented in this repository: Next.js application foundation, Titanium Black interface, Supabase auth pages/session helpers, RLS schema, GitHub App installation ID capture, repository synchronization, manual-only Groq inspection endpoint, basic report/history pages, and a first pass at secret redaction.

Still incomplete: GitHub App setup hardening/state validation and full webhook lifecycle, report comparison/deletion/export, verified dependency vulnerability feeds, Discord webhook encryption and delivery, scheduled reminder worker, rate limiting, automated tests, audit logging, and production deployment validation. Do not treat this as production-ready until these are completed and tested.

## 5. Manual-only guarantee
Do not attach inspection work to GitHub webhooks, login, page loads, or repository sync. The inspection API must be invoked only by an authenticated user action and must verify repository installation access before reading files.

## 6. Deploy
Import this repository into Vercel, add the environment variables from `.env.example`, and deploy. Apply the Supabase migration before opening the dashboard.
