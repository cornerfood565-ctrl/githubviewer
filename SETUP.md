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
The repository contains the Next.js application foundation, Titanium Black interface, Supabase auth pages/session helpers, dashboard data queries, repository list page, environment template, and initial RLS-protected schema.

The GitHub App installation callback and repository synchronization, manual Groq inspection worker, detailed reports, Discord delivery, and scheduled reminder worker still require implementation and configuration. The UI does not pretend these integrations are connected. Do not deploy this as a finished production system until those milestones are completed and tested.

## 5. Manual-only guarantee
Do not attach inspection work to GitHub webhooks, login, page loads, or repository sync. The inspection API must be invoked only by an authenticated user action and must verify repository installation access before reading files.

## 6. Deploy
Import this repository into Vercel, add the environment variables from `.env.example`, and deploy. Apply the Supabase migration before opening the dashboard.
