# Pharmacy Store

An online shop for medicines and hospital equipment: customers pay, you deliver.

**Stack:** Next.js (App Router, TypeScript) · PostgreSQL + Prisma · Tailwind CSS · Paystack (mobile money + cards) · Nodemailer (email)

Storefront and admin are one app, so there is one thing to host and maintain.

## Run it locally

You need Node 20+ and Docker (or any PostgreSQL database).

```bash
cp .env.example .env          # then edit ADMIN_PASSWORD and AUTH_SECRET
docker compose up -d          # starts PostgreSQL
npm install
npm run db:deploy             # creates the tables from prisma/migrations
npm run db:seed               # demo categories, delivery zones, products
npm run dev                   # http://localhost:3000
```

Admin: http://localhost:3000/admin. The first visit asks you to create the owner
account (you confirm with `ADMIN_PASSWORD` from `.env`). After that everyone signs in
with their own email and password, and the owner adds staff under **Staff**.

Run the tests with `npm test`.

## What is included

| Area | Details |
| --- | --- |
| Storefront | Home, shop with filters (type, category, brand, strength, pack size, search, sort, pagination), product pages with specs and structured data for Google |
| Cart and checkout | Cookie cart, stock checks, delivery zones, Paystack (cards + MTN/Vodafone/AirtelTigo), bank transfer, pay-on-delivery (capped by `POD_MAX_MINOR`) |
| Prescriptions | Products can be flagged "prescription required"; checkout demands an upload; files are private and only the admin can open them |
| Quotes | "Request a quote" form plus WhatsApp links for equipment and bulk orders |
| Stock | Batches with expiry (medicines) and serial numbers (equipment); expired batches are not sold; orders use first-expiry-first-out; cancelling restores stock |
| Admin | Orders (search, status, mark paid, prescription, WhatsApp), products and batches, quotes, delivery zones, low-stock and expiring-soon alerts |
| Staff accounts | Personal logins (scrypt-hashed passwords), Owner and Staff roles, "sign out everywhere", an Activity log of who changed what |
| Unpaid orders | Online payments not completed within `ONLINE_HOLD_MINUTES` (default 120) and bank transfers not confirmed within `BANK_HOLD_HOURS` (default 72) are cancelled and their stock released |
| Email | Order confirmations and status emails via any SMTP provider (Brevo, Resend, Gmail…). Without SMTP they are only logged |

## Swapping images and design

* **Colours and the Felduf gradient:** edit the block at the top of `tailwind.config.ts`. They are normal hex codes like `#1F6AD2`. Save and the whole site follows. The logo files in `public/brand` use the same colours.
* **Fonts:** `src/app/layout.tsx` (Fraunces for headings, DM Sans for text).
* **Images:** put files in `public/products/` and set the product's *Image URL* in the admin to `/products/your-file.jpg` (or any `https://` URL). Without an image a neutral placeholder is shown.
* **Homepage:** `src/app/page.tsx`. **Logo/name:** `NEXT_PUBLIC_STORE_NAME` and `src/components/Header.tsx`.

## Paystack setup

1. Create a Paystack account and put the secret key in `PAYSTACK_SECRET_KEY`.
2. In the Paystack dashboard set the webhook URL to `https://YOUR-DOMAIN/api/paystack/webhook`.
3. Set `SITE_URL` to your public address.

Payments are confirmed twice (return page + webhook) and the amount is checked, so a customer cannot mark an order paid by editing a URL.

## Deploying (Vercel + Neon + R2)

* Push to GitHub; Vercel builds automatically.
* Database changes live in `prisma/migrations`. After changing `schema.prisma`, run
  `npm run db:migrate` locally to create a migration, then `npm run db:deploy`
  against Neon before pushing the code that needs it.
* `vercel.json` runs `/api/cron/expire-orders` daily. Set `CRON_SECRET` in Vercel.
  Busy pages also run the same clean-up every few minutes.
* Product photos and prescriptions are stored in the R2 bucket (`R2_*` variables).
  Prescriptions are only served to signed-in staff.
* Staff are signed out of the admin about 30 seconds after closing it, after 5 minutes
  without touching it, and always after 12 hours. The times are at the top of `src/lib/session.ts`.

## Before you go live

* Set a long random `AUTH_SECRET` (changing it signs everyone out).
* Check the rules for selling medicines online with the Ghana FDA and the Pharmacy Council, especially for prescription-only products.
* Add a privacy policy page (health-related orders are sensitive personal data).
* Replace the demo products with your real catalogue.

## Growing later

* More than a few thousand products: add database indexes for your common filters, and Meilisearch or Typesense for search.
* Higher order volume: switch email to SMS or the WhatsApp Business API, and add courier API dispatch.
* Stock is already tracked per batch, so connecting to a POS or accounting system later is mostly an import/export job.

## Customer accounts

Shoppers can create an account at `/account/register` (email + password, hashed
with scrypt like staff passwords). Signed-in customers see their order history at
`/account`, save their delivery details, and get them filled in at checkout. Guest
checkout still works. "Forgot password" emails a one-hour reset link, so SMTP must
be set up for that to work.
