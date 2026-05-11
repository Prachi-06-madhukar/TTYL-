# ttyl — talk to your future self

Send a voice note, image, or written letter to your future self (or anyone). Built with Next.js (App Router), Supabase (Postgres + Storage), and nodemailer.

## Setup

1. **Install Node 20+** and run `npm install`.
2. **Supabase**: open the SQL editor in your project and paste `supabase/setup.sql`. This creates the `memories` table, opens RLS for the publishable key, and creates the `memories` storage bucket.
3. **Env**: copy `.env.local.example` → `.env.local` and fill in:
   - SMTP_* — for Gmail use an [app password](https://myaccount.google.com/apppasswords) (port 465, secure=true).
   - `CRON_SECRET` — any long random string. Required to call `/api/cron/send-due`.
   - `SUPABASE_SERVICE_ROLE_KEY` — optional but recommended; lets the cron route bypass RLS.
4. **Run**: `npm run dev`, open http://localhost:3000.

## Sending due emails

The `/api/cron/send-due` route grabs every memory whose `deliver_at` is in the past and `sent_at` is null, emails the recipient (with a 7-day signed URL for any media), and marks it sent.

Trigger it however you like:

```bash
curl -H "x-cron-secret: $CRON_SECRET" http://localhost:3000/api/cron/send-due
```

On Vercel, the included `vercel.json` runs it every 15 minutes — replace `REPLACE_WITH_CRON_SECRET` with your secret first.

## How it works

- **POST `/api/memories`** — accepts multipart form: `recipient_email`, `prompt`, `media_kind` (`audio|image|none`), `deliver_at` (ISO), optional `note`, optional `file`. Uploads media to the `memories` bucket and inserts a row.
- **GET `/api/cron/send-due`** — protected by `x-cron-secret` header (or `?secret=` query). Sends + marks sent.
- The mic recorder uses `MediaRecorder` and ships a `.webm` blob.
- Files cap at 25 MB.
# TTYL-
# TTYL-
