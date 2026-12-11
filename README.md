# Luma Prints – photo printing website

Two versions are included:
- **Full site (Node, root folder)** – uploads, online payment (Stripe), admin page for orders + contact messages.
- **Static site (`static-site/`)** – pure HTML/CSS (+ a little JS for the price list), publish free on Netlify; forms handled by Netlify Forms.

## Prices – edit in ONE place
`public/prices.js` (copy it to `static-site/prices.js` too if you use the static version). Standard prints have all 21 sizes; glossy and satin = same price as standard (free finish option: Matte, Glossy, or Satin). Invitations are printed on 100 lb or 120 lb card stock at the same pack price, in Matte or Satin. Customers who want a different paper type can message via the contact page. Canvas is not offered. (If you ever set a price to `null` it shows as [SET PRICE] and orders for it become price-to-be-confirmed inquiries.)

## Placeholders to replace (search for `[ADD` and `[OWNER`)
`[ADD BUSINESS ADDRESS]`, `[ADD PHONE]`, `[ADD EMAIL]`, `[ADD HOURS]` (footer + contact page), About Us text, gallery images in `public/img/` (currently free placeholder photos from picsum.photos — replace with your own work).

## Publish the static version (no server)
**Netlify (recommended – forms work automatically):** log in at app.netlify.com → *Add new site → Deploy manually* → drag the `static-site` folder in. Order inquiries (with up to 5 photo files) and contact messages appear under *Site → Forms*; turn on email notifications there. Netlify limits: 8 MB total upload per submission, 30 s timeout, free tier 100 submissions/month.
**GitHub Pages:** works for pages, but forms need a backend — use Netlify, or point the forms' `action` to a service like Formspree.
The static version doesn't take online payment; you confirm and invoice by email.

On the order page, **Customize** (on a photo) or **Design your own card** opens the in-browser design studio: start from an original Luma template (holiday cards, photo prints, and announcements) or pick a photo print or holiday card, choose a layout (including 2-photo side-by-side or stacked layouts that follow the print's aspect, plus 4, 6, 8, 9 and 10-photo grids), drag photos from the tray into slots, tap a photo to crop it (drag, pinch, zoom, rotate, fit or fill), edit text, add stickers from the original Luma library (holiday, winter, lettering, celebration, frames, and cute — drag, resize, rotate, flip, tint, and layer them), and add a background, border, or frame. Holiday cards have a Front / Back toggle so you can leave the back blank or design it with its own photo layouts, a personal message, stickers, and the same tools as the front. On phones the studio is a full-screen layout with the preview on top, a sticky Add to cart button, and a scrollable bottom tab bar (Templates, Layout, Photos, Crop, Text, Stickers, Background, Border) so you adjust one compact panel at a time, clear of the iPhone home bar. A live preview includes front/back for cards and a gentle notice when a photo may print a little soft; that never blocks the order — Add to cart asks you to confirm, then continues. **Add to cart** attaches a print-ready JPEG (about 300 DPI of the physical size). If the card back is designed, two files are attached (`…_front` and `…_back`) and the line is marked **double-sided**. Customizing or designing is free and uses the same published pack prices. Photo edits keep the original upload and mark the export **CUSTOMER-EDITED, print as-is**. Holiday cards and multi-photo layouts attach the composed file as **CUSTOMER-DESIGNED, print as-is**. Customers can still upload a finished design. The studio is original Luma Prints layouts, templates, and stickers only. Templates are complete starting designs (layout, type, background, and border); photo slots stay empty until the customer adds their own photos. The gallery uses small pre-rendered thumbnails (with sample photos only to show how a design looks) so a phone does not have to draw every template live. Uploaded photos are downscaled for on-screen editing; the original file is kept for the print export, which stays within iPhone canvas limits.

Customers upload photos, choose size (4×6 $0.69 · 8×10 $4.00 · 16×20 $18.00) and quantity per photo (one photo can be ordered in several sizes with **Add another size**, and the file is uploaded once), enter contact + pickup/shipping, and pay with Stripe Checkout.

**Upload limits:** 50 MB per file and no limit on how many photos an order has. Photos are uploaded one by one (3 at a time, each retried up to 3 times) before the order is placed, so a big order never becomes one huge request, and a failed photo can be retried without losing the rest. An order can have up to 5,000 size lines. Total space is the size of the persistent disk. You receive every order (files + details) in a password-protected admin page, plus optional email alerts.

## Run locally
```bash
npm install
cp .env.example .env   # edit values, then export them (or use your host's env settings)
npm start              # http://localhost:3000   admin: http://localhost:3000/admin
```
Node 18+. Without `STRIPE_SECRET_KEY` the site runs in **demo mode**: orders are saved and marked **"unpaid - payment pending (demo mode)"**, and customers see a banner saying so.

## Photo books

`/photo-books.html` sells single, 60-page photo books (no subscription), pickup only in West Point, UT. Sizes and prices live in `public/prices.js` (`photobook_hard`, `photobook_soft`): hardcover 6x6 $35, 7.5x8 $50, 10x10 $95; softcover is $10 less ($25 / $40 / $85). The size list, page count and photo limits are in `LUMA_PRICING.BOOK` (`public/pricing.js`).

On the order form, **Photo Book** (or `order.html?type=photobook&size=7.5x8&cover=Hardcover`) switches to a book flow (`public/order-book.js`): size and cover, up to about 60 photos (hard limit 80), an optional title or month, and an optional note about photo order or captions. Photos upload one by one through `/api/uploads`, then `/api/orders` receives one book line. The server prices the book from size and cover only, forces quantity 1 and pickup (no shipping fee, no address kept), and rejects mixed carts. Each photo is stored in the order's file manifest (`PHOTOBOOK_<size>_<cover>_photoNN_<name>`), so the confirm-received flow works as usual. Tests: `test/photobooks.test.js` and `test/photobooks-stripe.test.js` (Stripe mocked, nothing is sent to Stripe).

### Book builder (`/book-builder.html`)

The main way to order a book. Customers design it on a phone or computer, like Shutterfly or Social Print Studio:

- **Photos:** size and cover (same prices), add up to 120 photos, sort by date taken (EXIF) or the order added, and **auto-fill** all 60 pages (photos are spread evenly, 1 to 4 per page; the first photo goes on the cover).
- **Cover:** cover photo, title, subtitle, 3 cover styles, 4 title fonts, background colour.
- **Pages:** always 60. Layouts for 1, 2, 3 and 4 photos, full bleed and text only. Tap a slot to replace, crop (drag, pinch, wheel or slider) or remove a photo; optional caption; background colour; move a page earlier or later. The photo tray shows which photos are used. Photos under 200 DPI at their printed size get a "Low res" badge, but the customer can still order.
- **Preview:** flip through two-page spreads from the cover to the back. Empty pages are listed, and must be confirmed before checkout.
- **Autosave:** the project and the photos stay in IndexedDB (`luma-photobook`), so a refresh loses nothing. Thumbnails are made one photo at a time; the originals are only read again for upload.
- **Order:** only the photos used in the book are uploaded (3 at a time, with retries) through `/api/uploads`, then `/api/orders` gets the book line plus `bookProject` (the layout). The server checks the layout (`validateProject`: exactly 60 pages, known layouts, photo references), checks that size and cover match the priced line, and keeps the usual book rules (price from size and cover, one book, pickup only).
- **Print files:** the server makes two PDFs with `book-pdf.js` (pdf-lib): a 1-page front cover and a 60-page interior. Every page is the trim size plus 0.125 in bleed on each side, with TrimBox and BleedBox set (6x6 → 6.25 x 6.25 in, 7.5x8 → 7.75 x 8.25 in, 10x10 → 10.25 x 10.25 in). Photos are the original JPEG bytes (full resolution, EXIF rotation applied), streamed from disk so a big book doesn't need much server memory. Text uses the OFL fonts in `public/fonts/book/`, the same files the browser uses, so line breaks match. The PDFs are listed first in the order's files as `PRINT-READY_…_trim+bleed.pdf`, so they show in the admin and the order email like other files. Admin also has **Layout (JSON)** and **Regenerate PDFs** links on builder orders. If making the PDFs fails, the order still goes through and the admin shows the error.
- Layout maths, validation and auto-fill are in `public/book-layouts.js`, shared by the browser and the server.
- The simple upload flow below is still there as a secondary option ("Just upload your photos").
- The static fallback site (`static-site/`) has no builder; its Photo Books page still links to the simple order form.

Tests: `test/photobooks-builder.test.js` (layouts, validation, auto-fill, PDFs, orders, and a browser run that builds and orders a small book).

## Design studio templates

- Templates live in `public/studio-templates.js` (groups: Classic Holiday, Modern Holiday, Birthday, Thank You, Baby, More Holiday, Celebrations, Prints).
- The Luma card designs draw their patterns and ornaments from `public/studio-art.js` (original SVG artwork, no third-party assets). Templates never include stickers.
- Gallery thumbnails are static JPEGs in `public/img/template-thumbs/`. Rebuild with `node scripts/render-template-thumbs.js` (set `THUMB_ONLY=id1,id2` to redo only some).
- Open a template directly: `order.html?type=invitations&design=card&template=<id>`.
- Sample design previews on the Holiday Cards page are in `public/img/card-designs/` (480 and 960 px, JPEG + WebP).

## Environment variables
| Var | Required | Purpose |
|---|---|---|
| `ADMIN_PASSWORD` | **yes** (no default – /admin is disabled until set) | Password for /admin (any username). If unset, read from the Render secret file `/etc/secrets/admin_password` (trimmed) |
| `BREVO_API_KEY` | recommended on Render | Sends all emails via Brevo's HTTPS API (Render's free plan blocks SMTP). When set, SMTP is not used |
| `BASE_URL` | yes in production | Public URL, used for Stripe return links |
| `STRIPE_SECRET_KEY` | to take payments | `sk_test_…` for testing, `sk_live_…` to go live |
| `SHIPPING_FEE` | no (default 5.00, placeholder) | Flat shipping fee |
| `DATA_DIR` | recommended in prod | Folder for orders/uploads (point at a persistent disk) |
| `OWNER_EMAIL` | no (default `Luma.prints1@gmail.com`) | Where order + contact emails go |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` | to send email | See *Email setup* below. SMTP fallback, used only if `BREVO_API_KEY` is unset. Neither set = no emails (orders still saved) |
| `MAX_ATTACH_MB` | no (default 10) | Max photos attached per order email; extra photos become admin download links |
| `UPLOAD_TTL_DAYS` | no (default 7) | Photos uploaded but never used in an order (abandoned carts) are deleted after this many days. `0` turns cleanup off |
| `FILES_CONFIRM_TOKEN` | recommended | Secret for the email bot. Enables the confirm-received API (`Authorization: Bearer …`), the signed *Confirm all files received* link and signed download links in the owner email. Without it, confirm from `/admin` only |

## Where orders go
- `data/orders/<ORDER-ID>.json` – customer, delivery, items, totals, payment + status
- `data/uploads/` – the original photo files
- `data/upload-meta/` – the name and time of each photo uploaded before checkout
- `data/messages/` – contact form messages (also shown in /admin)
- `/admin` – list of orders + contact messages, file download links, status (new → printing → ready → shipped → completed) and a "paid" toggle (useful for cash/demo orders).

Payment is confirmed when Stripe redirects the customer back (`/api/stripe/return`). Always double-check in your Stripe Dashboard before printing.

## Deploy
**Render:** New → Web Service → connect repo. Build `npm install`, start `npm start`. Add env vars above. Add a **Persistent Disk** (e.g. mount `/var/data`) and set `DATA_DIR=/var/data` — otherwise uploads are lost on redeploy.
**Railway:** New Project → Deploy from GitHub. Add the env vars, add a **Volume** mounted at e.g. `/data`, set `DATA_DIR=/data`. Set `BASE_URL` to the generated domain.

## Before going live – fill in
- Stripe account → Developers → API keys → secret key into `STRIPE_SECRET_KEY`.
- Footer placeholders in `public/*.html`: `[ADD BUSINESS ADDRESS]`, `[ADD PHONE]`, `[ADD EMAIL]`.
- Your real shipping fee, and a strong `ADMIN_PASSWORD`.

## Email setup (Gmail) – full Node site
Every order emails **Luma.prints1@gmail.com** with: customer name/email/phone, each photo's size, finish and quantity, totals, pickup or shipping address, and the **photo files attached** (up to `MAX_ATTACH_MB`, default 10 MB — Brevo caps a message at ~20 MB encoded; any photos that don't fit are listed as password-protected `/admin` download links). Reply-to is set to the customer. The customer gets a confirmation email; with Stripe you also get a short "PAID" email after payment. Contact-form messages are emailed to the same address.

### Brevo (recommended; required on Render free plan)
Render's free plan blocks outbound SMTP, so use Brevo's HTTPS API:
1. Create a free account at brevo.com, then **Senders, Domains & Dedicated IPs → Senders** and add/verify `Luma.prints1@gmail.com` as a sender.
2. **SMTP & API → API Keys → Generate a new API key**.
3. In Render → your service → **Environment**, add `BREVO_API_KEY=<key>` (and optionally `SMTP_FROM=Luma.prints1@gmail.com`), save, and let it redeploy.
Failures are logged as `Email failed: Brevo <status>: <error body>` in Render's logs.

1. Sign in to Luma.prints1@gmail.com → https://myaccount.google.com/security → turn on **2-Step Verification** (required for app passwords).
2. Go to https://myaccount.google.com/apppasswords → name it "Luma Prints website" → **Create** → copy the 16-character password.
3. On your host (Render/Railway → Environment), set:
   `SMTP_HOST=smtp.gmail.com`, `SMTP_PORT=465`, `SMTP_SECURE=true`, `SMTP_USER=Luma.prints1@gmail.com`, `SMTP_PASS=<the app password, no spaces>`, `SMTP_FROM=Luma.prints1@gmail.com`
4. Redeploy and place a test order. If nothing arrives, check the server logs for `Email failed:`.
Note: Gmail allows ~500 emails/day from a personal account — plenty for a small shop.

## Email notifications – static Netlify site
Netlify site → **Site configuration → Forms → Form notifications → Add notification → Email notification** → event "New form submission", form **Any form** (or add one each for `order` and `contact`) → email **Luma.prints1@gmail.com** → Save. Each email contains all form fields; uploaded photos appear as **download links** (not attachments). Submissions also stay under *Forms* in the Netlify dashboard. Also enable *Forms → Form detection* if it is off.

## Deploy on Render (render.yaml included)
Render dashboard → **New → Blueprint** (or Web Service) → paste this public repo URL → it reads `render.yaml`. Fill in the secret values when prompted (`ADMIN_PASSWORD`, `BREVO_API_KEY`, optional `STRIPE_SECRET_KEY`), then set `BASE_URL` to `https://www.lumaprintshop.com` and redeploy.
**Free plan caveat:** free web services have no persistent disk and sleep when idle — uploaded photos/orders stored on the server are wiped on each redeploy/restart. Orders are still emailed to you with photos attached, so the email is your record. For permanent storage upgrade to a paid instance with a Disk mounted at e.g. `/var/data` and set `DATA_DIR=/var/data`.


## Files are held until confirmed received

Photos of a placed order are **never deleted by time**. Each order saves a file manifest (name, bytes, sha256). The owner order email lists that manifest. Files that don't fit in the email come with download links.

To release the space after every file has arrived (and gone to editing), use one of these:
- **Email bot (API):** `POST /api/orders/<orderId>/confirm-received` with header `Authorization: Bearer $FILES_CONFIRM_TOKEN`. An optional JSON body `{ "received": [{ "sha256": "…", "bytes": 123 }] }` must then match the manifest exactly. `GET /api/orders/<orderId>/manifest` (same header) returns the manifest.
- **Link in the owner email:** *Confirm all files received* opens a page that lists the files, with a button. Only the button (a POST) deletes, so link scanners can't.
- **Admin page:** *Confirm files received & delete from website* on each order.

Before deleting, the server re-checks every file's size and sha256. If anything is missing or changed, it deletes nothing and returns 409 with the problems. A repeat confirmation just returns the earlier result. The order record stays, marked `filesDeleted` / `filesReceivedAt`. `/admin` shows *Files held* or *Received & deleted*, disk usage, and the orders still holding files.
