# Emerald Market & Smoke

A display-only site for a neighborhood smoke shop. There is no cart, checkout, or payment. Visitors browse the shelf and come to the counter.

## Swap in the real shop

Edit **`src/data/store.ts`** for the store name, tagline, about copy, phone, email, address, map pin, hours, and social links.

The shelf is kept at **`/counter`**. Sign in, then add, edit, hide, or remove products, and add or rename departments. A department can be removed once nothing is left in it. A photo is a JPEG, PNG, or WebP under about 1 MB. The front shelf holds four. Price stays text — use `Ask in store` when the tag moves. Hiding a product takes it off the public page and keeps its id, so a later order can still point at it.

Online ordering is not built. The product id is stable on purpose so delivery can be added later without rebuilding the shelf.

The first time the database is empty it copies `src/data/products.ts` and creates one counter login:

- email: `counter@emeraldmarket.local`
- password: the `OWNER_PASSWORD` environment variable, or `emerald-counter` when that is unset on your own machine. In production no login is created until it is set

Hosting: the site runs on Railway as a plain Node server (`railway.json`, `npm start`). Set `POSTGRES_URL`, `POSTGRES_URL_NON_POOLING`, `OWNER_PASSWORD` and `COUNTER_SECRET` there. The Supabase connection is checked against `certs/supabase-ca.crt`; `scripts/supabase-ca.mjs` holds the same text, so update both together.

Change the password on the counter page before anyone else uses the site. The login page does not show the password. Production needs `COUNTER_SECRET`, a long random value that signs the session cookie. Sign-in fails without it.

Locally the shelf is stored in `.data/pglite` (gitignored). On a host with `DATABASE_URL`, or the `POSTGRES_URL` and `POSTGRES_URL_NON_POOLING` that the Supabase integration on Vercel sets, the same tables live in Postgres and `npm run db:migrate` applies the files in `migrations/`. Uploaded photos are stored in the database. The seed photos stay as files in `public/images/products/`.

## Photos

Files live in **`public/images/`**. Replace a file and keep the same name, or change the `image` path on that product.

| File | Used for |
| --- | --- |
| `hero.jpg` | Opening banner |
| `storefront.jpg` | Exterior, location section |
| `shelves.jpg` | About section |
| `products/` | One photo per card on the shelf |

Device and pack photos are studio shots made for this shelf, in the colors and shapes of what the counter stocks. They are not manufacturer pack shots. Swap any file and keep the path on that product.

## What was borrowed from other shops

The layout mixes patterns from current smoke-shop sites and Apple’s product pages: a permanent 21+ line and a mobile call / directions bar (independent vape themes such as GT Vape), a dark product-first grid (Trendies-style shops and tobacco templates such as Cigarely / Vapehub), a featured row instead of a promo slideshow (Xhale City), category tiles into a filterable shelf, and scroll-scrubbed chapter type with a fading hero (Apple). Amber on near-black is the cigar-counter palette, not neon vape chrome.
