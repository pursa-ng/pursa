# Pursa app

The Pursa team wallet ledger: a phone-first web app. Next.js (App Router), Supabase, shadcn/ui themed with the Pursa design system.

## Run locally
```bash
cp .env.example .env.local   # add the Supabase URL and anon key
npm install
npm run dev
```

## Structure
- `src/app/(app)/`: signed-in screens (Home first)
- `src/app/login/`: phone sign-in (WhatsApp code, SMS after 30s)
- `src/components/pursa/`: Pursa pieces (logos, Money, money buttons, nav)
- `src/components/ui/`: shadcn/ui components
- `src/app/globals.css`: Pursa tokens (light and dark)

## Rules
- Every amount goes through `<Money>` so hide-balance covers the whole app.
- Money in is green with +, Money out is red with −, always labelled. Brand blue is for general actions.
- Never rebuild the logo in a font. Use the SVGs in `public/brand/`.
- No secrets in the repo. The service_role key lives only in Netlify settings.
