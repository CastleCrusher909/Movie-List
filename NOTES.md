# Family Movie List — Notes

Christmas 2026 gift: a website for the family's ~50-movie watch list for 2027.
James picks the movies (with some of his sister's suggestions). Deadline: Dec 25, 2026.

## Current direction: "The Family Movie Diary" (a book)
- The site is a page-flipping notebook (inspired by a zine artifact James found). The earlier poster-reel concept was scrapped on 2026-12-20.
- **Look:** burgundy cloth cover with gold foil, elastic band, ribbon bookmark; cream paper pages with grain; Fraunces (titles), Caveat (handwriting), Special Elite (typewriter labels).
- **Cover:** "EST. CHRISTMAS 2026" directly above the title, the gold-foil title "The Family Movie Diary", and a gold movie-camera icon (custom SVG, cropped tightly so it's exactly centered under the title). It has no year, no tagline and no "open me".
- **Inside cover:** a card on polka-dot endpaper that says only "Merry Christmas!".
- **Themes page** (right side of the first spread) lists each theme with its film count and page number. Clicking a theme jumps to its section. The themes are currently placeholders (Heist, Comedy, Romance, Action, Classics, 10 films each); James will choose the real ones.
- **Contents** (two pages) lists all 50 with page numbers and checkboxes, and watched titles are crossed out. Clicking any movie jumps to its spread.
- **Theme divider:** a right-hand page with the theme name and film count. A blank left page with a faint camera sits opposite.
- **Movie spread:**
  - Top: the number and theme.
  - Left page: the poster, taped in and hanging straight (not tilted), the title, a meta line and a trailer button. The "Sister's pick" stamp still shows where it applies.
  - Right page: ruled lines with only DATE WATCHED and no header, plus a large red WATCHED stamp once watched. James will add more fields later.
- **Back cover:** "THE END".
- **Navigation:** click the right or left page, use the arrow keys, or the Themes and Contents buttons. Long jumps snap the middle pages and animate only the last two flips.

## How the live site works
- **Stack:** Cloudflare Pages. Static files are in `public/`, the API in `functions/api/`, and shared helpers in `src/util.js`. Data lives in a D1 database (`schema.sql`).
- **No accounts (James's call, 2026-12-20):** anyone with the link can edit. The link only goes to family. The earlier single-admin login was removed.
- **Recent activity:** every change is logged in the `activity` table with its kind (watched / unwatched / date / note), the before and after values, the device and browser, a rough city from Cloudflare, and the time. The **Recent activity** button opens the list.
  - Clicking a title jumps to that movie.
  - **Undo** appears only on each movie's newest change. It restores the values from before that change and logs itself as "(undo)".
  - Note autosaves from the same device on the same movie within 10 minutes merge into one entry.
  - The log keeps the last 1000 changes.
- **API:** `GET /api/entries`, `GET /api/activity`, `PUT /api/entries/:id`.
  - Writes need JSON plus an `X-Diary: 1` header, which blocks simple cross-site forms.
  - Validation: movie ids match `^[a-z0-9][a-z0-9-]{0,63}$`, dates must be real `YYYY-MM-DD` dates, notes are capped at 2000 characters.
  - Notes are shown as plain text, so they can't inject HTML.
- **Right page:** the date is handwritten on the "Date watched" line; click it to pick a date. Below it are notes on the ruled lines (autosaves), a "✓ Watched today" / "Unmark" button, and the WATCHED stamp.
- **Phone layout:** on screens narrower than 760px, or tall and narrow, the book shows one page at a time. Tap the right half to go forward and the left half to go back, or swipe.
- **Movie data** is in `public/js/movies.js`, still a placeholder. Each movie needs a permanent `id`.

## Other views (Wall and List)
- **Switcher:** a pill in the top-left with **BOOK · WALL · LIST**. The address follows the view (`/`, `/#wall`, `/#list`), so a view can be bookmarked or sent as a link.
- **Shared header:** title, a progress bar ("X watched · Y to go"), theme chips, an All / To watch / Watched toggle, search, and **✦ Pick tonight's movie**. Filters apply to both views.
- **Wall:** a poster mosaic in 2–5 columns, depending on screen width.
  - Columns are staggered and drift at different speeds as you scroll, inspired by the masonry site James liked.
  - Posters fade up into view, and hovering lifts a poster and zooms its art.
  - Watched posters get a red WATCHED stamp with the date. Sister's picks get a blue badge.
  - Clicking a poster opens that movie in the book.
- **List:** one bar per movie, grouped by theme with "x / 10 watched".
  - Each bar shows the number, a small poster, the title and theme, a sister's pick badge, and the date watched in handwriting.
  - A round ✓ button marks the movie watched today, or unmarks it. It's logged in Recent activity like any edit.
  - Clicking a bar opens the movie in the book.
- **Pick tonight's movie:** shuffles through unwatched movies (respecting the current filters), slows down, and lands with a gold glow. Then: **Spin again** or **Open in the diary**.

## Still planned
- Real movies and themes, plus TMDB posters, meta and trailers (James will supply the list).
- Go live: James runs the steps in README.md (Cloudflare login, D1 create, deploy).

## Open questions
- What else goes on the log page (James will decide)
- How the trailer opens (popup over the book?)
- Whether the movie list itself should be editable from the site (right now it's `movies.js`)

## Files
- `public/index.html`, `public/css/diary.css`, `public/js/app.js` (book, editing, activity panel), `public/js/movies.js` (data)
- `functions/api/entries/index.js`, `functions/api/entries/[id].js`, `functions/api/activity.js`
- `src/util.js`, `schema.sql`, `wrangler.toml` (the D1 `database_id` placeholder must be replaced before deploying)
- `README.md`: local dev and deploy steps
- `.claude/launch.json`: the `site` config runs `npm run dev` on 127.0.0.1:8788
- Repo: its own git repo, separate from the ProgramsHome folder, pushed to GitHub.

## Changelog
- 2026-12-20: Made the poster-reel concept mockup, then scrapped it per James.
- 2026-12-20: Built the diary book mockup with a 3D page flip, cover, bookplate, two-page contents, a section divider, three sample movie spreads (one watched, two not), and a back cover. Fixed the contents overflow, aligned the handwriting to the ruled lines, made half-stars render, and hid the ribbon at the back cover.
- 2026-12-20: Applied James's revisions. The cover has a camera icon and no year, tagline or "open me". The inside cover says only "Merry Christmas!". Added a themes contents page. All 50 movies now have their own pages and every contents entry links to them. Removed "Part one" and the "why it's on the list" note. The log page is cut down to date watched plus the WATCHED stamp. The back cover says "THE END".
- 2026-12-20: Removed the "Screening log · No. X" header from the right-hand pages and straightened the posters. The tape stays.
- 2026-12-20: Moved "EST. CHRISTMAS 2026" down from the top edge of the cover so it sits just above the title.
- 2026-12-20: Positioned the cover elastic band in the gap between the "y" of "Diary" and the gold border (`right: 2.55em`, which scales with the book size).
- 2026-12-20: Replaced the camera icon with a gold popcorn bucket: kernels, a rim and stripes. The faint icon on the blank pages changed with it.
- 2026-12-20: Went back to the camera, per James. The SVG is cropped to its own bounds so it centers exactly, and it measures the same center as the title and frame. The elastic band moved very slightly right (`right: 2.3em`).
- 2026-12-20: Shifted the cover camera slightly right (`translateX(.35em)`) to center it optically. The lens side is visually light, so the exact geometric center looked left-heavy.
- 2026-12-20: Built the real site: one admin login, watched dates and notes saved in D1, public read-only view, editing controls, and the one-page phone layout. Tested locally: API auth, validation and rate limiting; login in the browser; marking watched and notes persisting after logout and reload; phone navigation. Removed the mockups.
- 2026-12-20: Removed accounts and login, so anyone with the link can edit. Added a Recent activity panel: device, rough location, time, and Undo for every change. The date is now picked by clicking the handwritten date. Tested in the API and the browser, desktop and phone. Made Movie-List its own git repo on GitHub.
- 2026-12-20: Added the Wall (drifting poster mosaic) and List (one bar per movie) views, with a view switcher, filters, search, a progress bar and Pick tonight's movie. Tested on desktop and phone.
