# jade-express

React site for Wilson & Bay: home, spaces, one page per space, gallery, and a contact / inquiry form.

Built with Vite + React + React Router. No backend; it builds to plain static files.

## Run it

Needs Node 20 or newer (tested versions of the tooling: Vite 6, React 19).

```bash
npm install
npm run dev        # local site at http://localhost:5173
npm run build      # production build into dist/
npm run preview    # serve the production build locally
```

Note: this project was written without being able to install packages or run a build,
so the first `npm install && npm run dev` is its first real run. If something errors, that's the place to look.

## Where things live

| What | Where |
| --- | --- |
| Email, phone, Instagram, form endpoint, home page copy | `src/data/site.js` |
| All spaces (names, descriptions, facts, photos) | `src/data/spaces.js` |
| Photos | `public/images/<space>/01.jpg` (full) and `01-sm.jpg` (small) |
| Look and feel (colors, type, spacing) | `src/styles.css` (colors are variables at the top) |
| Pages | `src/pages/` |
| Reusable pieces (gallery, form, booking card) | `src/components/` |

## Spaces and photos

Each space in `src/data/spaces.js` points at a folder in `public/images/`. Photos are numbered
`01.jpg`, `02.jpg`, ... each with a small `01-sm.jpg` twin (800px wide) used in grids.
Anything you leave blank on a space (price, capacity, hours, power) is simply hidden on the page.

To add a space: add photos to `public/images/<slug>/`, then add an entry to `spaces.js`.

### Photos still needed

- **Studio 1D**: on the LoopNet listing but no photos yet, so it uses a placeholder.
- Capacity and hours for **The Studio** (photos are in; size and description come from the old Squarespace page).
- Image folders keep their old names (`suite-2g` = Studio 2G, `unit-3` = 2D, `unit-4` = 1A, `unit-5` = 2H).
- Optional: a floor plan for the Loft.

## Instagram

The handle and link are in `src/data/site.js`. The home page "From Instagram" grid uses saved copies of 12 photos in
`public/images/instagram/` (Instagram doesn't allow a free live feed without an app token). Swap the images any time,
and give a tile an `href` to link to the exact post.

## Inquiry form

Right now the form opens the visitor's email app addressed to the email in `site.js`.
To get proper submissions by email, make a free form at formspree.io (or similar) and paste its URL into
`formEndpoint` in `src/data/site.js`.

## Deploy

Netlify, Cloudflare Pages or Vercel all work:

- Build command: `npm run build`
- Output directory: `dist`

`public/_redirects` handles page refreshes on Netlify and Cloudflare Pages.

## SEO, images, and analytics

- **Search metadata** lives in `src/seo.js` (titles, descriptions, share images, structured data). Pages are pre-rendered
  at build (`scripts/prerender.mjs`), which also writes `sitemap.xml` and `404.html`. Visible headings are not tied to it.
- **Photos**: put originals in `public/images/...`, then run `node scripts/image-variants.mjs` (needs ImageMagick). It writes
  compressed WebP sizes next to each photo and updates `src/data/imageManifest.json`; the `<Img>` component then serves
  them with `srcset`, intrinsic sizes, and lazy loading (`priority` for the main hero photo).
- **Analytics (GA4)** is inactive until `VITE_GA4_ID` (e.g. `G-XXXXXXXXXX`) is set in the Vercel project's Environment
  Variables. Optional `VITE_ANALYTICS_CONSENT=required` keeps analytics storage denied until consent is granted
  (`grantAnalyticsConsent()` in `src/analytics.js`). Events: `page_view`, `view_space`, `inquiry_cta_click`,
  `schedule_tour_click`, `contact_click` (email/phone), and on completed forms `generate_lead` plus
  `lease_inquiry_submitted` / `rental_inquiry_submitted` / `tour_request_submitted` / `inquiry_submitted`.
  Form submissions only count as confirmed when `formEndpoint` in `src/data/site.js` is set; without it the form opens the
  visitor's email app and reports `inquiry_email_opened` instead. No names, emails, or message text are sent.
