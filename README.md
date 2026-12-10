# Bat Media website + Brand Kit generator

- `/` – the marketing site (static: `public/index.html`, `styles.css`, `main.js`)
- `/brand-kit` – Brand Kit generator (Next.js app in `app/`, `lib/`, `components/`)

## Run locally

```bash
cp .env.example .env.local   # fill in values; DATABASE_URL=file:./data/dev.db uses SQLite
npm install
npm run dev                  # http://localhost:4321
```

## How the generator works

1. `/brand-kit` – 6-step intake form → `POST /api/guidelines` (validates, rate-limits 2 unpaid previews per email/IP, converts the logo to PNG).
2. The server calls Claude (`lib/claude.ts`) after the response is sent, using structured outputs plus a Zod check, with one retry. The result is saved with status `unpaid`.
3. `/preview/[token]` polls until it's ready, then shows the cover, contents and Brand essence. Locked sections are **removed on the server** (`lib/access.ts`), not just blurred.
4. Pricing: Starter AED 99 · **Brand Kit AED 399 (highlighted, pre-selected)** · Studio AED 1,099 – edit in `lib/tiers.ts`.
5. Stripe Checkout → `POST /api/stripe/webhook` is the only place a guideline becomes `paid`. It checks the signature and that the amount matches the tier (AED).
6. `/g/[token]` – full guideline for the paid tier, PDF download (`/api/g/[token]/pdf`), section regeneration, and the link is emailed via SMTP.

Colour RGB/CMYK and WCAG contrast are calculated in code (`lib/enrich.ts`), not by the model.

## Go live (Hostinger Node.js hosting)

1. **Stripe dashboard:** create one product with three one-time **AED** prices (99, 399, 1099). Put the price IDs in `STRIPE_PRICE_STARTER/PRO/STUDIO`.
2. **Stripe webhook:** endpoint `https://YOUR-DOMAIN/api/stripe/webhook`, events `checkout.session.completed` and `checkout.session.async_payment_succeeded`. Copy the signing secret into `STRIPE_WEBHOOK_SECRET`.
3. **Hostinger MySQL:** create a database; set `DATABASE_URL=mysql://USER:PASS@127.0.0.1:3306/DB`. Tables are created automatically on first request.
4. **Hostinger mailbox:** fill `SMTP_*` and `EMAIL_FROM`.
5. Set every variable from `.env.example` in Hostinger's environment settings (`APP_URL` = your real domain, `LINK_SECRET` = `openssl rand -hex 32`).
6. Build command `npm run build`, start command `npm start`. Make sure `UPLOAD_DIR` points at a folder that survives redeploys.

Test payments end to end with Stripe test mode and `stripe listen --forward-to localhost:4321/api/stripe/webhook` before switching to live keys.
