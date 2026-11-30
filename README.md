# Inboks — Ontario condominium news

A news aggregator that collects condominium news from 80+ Ontario sources, filters out off-topic
stories, removes duplicates, and shows them on a clean, fast, searchable site built for Google.
It runs entirely on Cloudflare's free plan.

## What's in here

| File | What it does |
|---|---|
| `src/config.js` | **The file you'll edit most.** Topics, every source, and the keyword rules |
| `src/collect.js` | The collector: checks a few sources every 5 minutes |
| `src/feed.js` | Reads RSS, Atom, YouTube and WordPress feeds; finds feeds automatically |
| `src/classify.js` | Decides whether a story is relevant and how prominent it is |
| `src/render.js`, `src/styles.js` | The pages and the design |
| `src/index.js` | Web addresses (routes), search, sitemap, RSS |
| `schema.sql` | The database tables, plus the "Coming into force" dates |
| `wrangler.toml` | Cloudflare settings |
| `test/run.mjs` | Automated checks (`node test/run.mjs`) |

## Pages

`/` home (swipe feed on phones) · `/topic/governance` etc. · `/topics` · `/source/lash` etc. ·
`/search?q=` · `/key-dates` · `/sources` (live status of every source) · `/saved` · `/about` ·
`/privacy` · `/feed.xml` · `/sitemap.xml` · `/robots.txt`

## Setting it up (about 30 minutes, no coding)

Cloudflare's menus change from time to time, so labels may differ slightly.

### 1. Put the code on GitHub
Create a free account at github.com and a new repository named `inboks`, then upload these
files (or give Claude the repository name and it will push them for you).

### 2. Create the database
1. Sign in at dash.cloudflare.com (free plan).
2. Go to **Storage & Databases → D1 → Create database**, name it `inboks`.
3. Copy the **Database ID** it shows.
4. Open the database's **Console** tab, paste everything from `schema.sql`, and run it.
5. In GitHub, edit `wrangler.toml` and replace `REPLACE_WITH_YOUR_DATABASE_ID` with the ID.

### 3. Connect GitHub to Cloudflare
1. Go to **Workers & Pages → Create → Import a repository**, pick `inboks`.
2. Deploy. Cloudflare gives you a test address like `inboks.yourname.workers.dev`.
3. From now on, every change saved to GitHub goes live automatically.

### 4. Add a private key for manual runs
In the Worker's **Settings → Variables and Secrets**, add a **Secret** named `ADMIN_KEY` with any
long random phrase. Visiting `/admin/collect?key=YOUR_PHRASE` runs the collector immediately.
The site fills up on its own within about an hour either way.

### 5. Check the sources page
Open `/sources`. Each source shows **Active**, **No feed found**, or **Temporarily unavailable**.
Sources with no feed need a feed address added by hand in `src/config.js` (`feed: '…'`) or a
custom reader — send Claude the list.

### 6. Connect inboks.ca
1. In Cloudflare, **Add a site → inboks.ca**. Cloudflare shows two nameservers.
2. At your domain registrar, replace the nameservers with Cloudflare's.
3. In the Worker's **Settings → Domains & Routes**, add `inboks.ca` and `www.inboks.ca`.

### 7. Tell Google
1. Go to search.google.com/search-console, add `inboks.ca` as a **Domain** property and
   verify (Cloudflare can add the verification record for you).
2. Under **Sitemaps**, submit `https://inboks.ca/sitemap.xml`.

## Day-to-day changes

- **Add a source:** add a line in `src/config.js` under the right section.
- **Add a key date:** run an `INSERT INTO keydates …` line in the D1 console (see `schema.sql`).
- **Turn on the newsletter box:** set `NEWSLETTER_URL` in `wrangler.toml` to your signup page.
- **Contact link:** set `CONTACT_EMAIL` in `wrangler.toml`.

## Free-plan limits

Each collector run handles 6 sources and at most 40 web requests, so every source is checked
about once an hour. If you want faster updates later, Cloudflare's $5/month plan removes these limits.

## Still to do

- [ ] **YouTube channel IDs** for the 16 video sources (`channel: 'UC…'` in `src/config.js`)
- [ ] **CanLII API key** for Condominium Authority Tribunal decisions (request at canlii.org)
- [ ] **Toronto development applications** from the City's open data (later version)
- [ ] Custom readers for important sources with no feed (see `/sources` after the first day)
- [ ] Confirm the two starting key dates against official sources
- [ ] Newsletter tool (optional)
