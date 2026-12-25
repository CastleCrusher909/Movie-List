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
- **Movie data** is in `public/js/movies.js`: 94 real films (James's 44, Kate's 34, then 16 family suggestions added 2026-12-25), pulled from TMDB and baked into the file (the site makes no TMDB calls). Ids are title slugs (e.g. `pulp-fiction`) and must not change once logging starts.
  - **Order:** the book, List and Wall are alphabetical by title, ignoring a leading The/A/An (James's sister's idea, 2026-12-21). Numbers like 12 Angry Men and 1917 come first. Order in `movies.js` doesn't matter.
  - **Themes are labels only:** Drama, Crime, Thrillers, Comedy & Romance, Action & Adventure, Sci-Fi, War. Claude assigned them; James can change any.
  - **Meta line** = year · runtime · TMDB audience score (e.g. "★ 7.8/10"). No PG/R age rating: James decided it isn't relevant.
  - `pick` (james/kate) is stored but not shown. 11 long TMDB summaries were shortened by hand to fit the page.
  - **Trailer popup:** ▶ TRAILER plays the YouTube trailer (youtube-nocookie embed, autoplay) in a popup over the page, from the book or the Wall/List pop-forward pages. Close with ×, Esc or by clicking outside; closing removes the video so it stops. A "Watch on YouTube" link sits under it in case one won't embed (all 78 checked embeddable on 2026-12-21).
  - **Where to watch** (James, 2026-12-21): next to ▶ TRAILER, a tiny STREAM / RENT / BUY label plus up to 3 service logos (US), linking to the TMDB watch page. Looked up live through `GET /api/watch/:tmdbId` (functions/api/watch/[id].js), which calls TMDB watch/providers, merges plan variants into one service, drops add-on "channels", and caches each answer at Cloudflare for 12 h. The page loads all 78 in the background, 4 at a time. Titles over 20 characters are set a bit smaller so the info column fits.
  - **Link preview:** Open Graph/Twitter tags in index.html with `public/og.jpg` (1200×630, the closed cover rendered with headless Chrome).
  - The TMDB key is in `.dev.vars` (git-ignored) and is also a Cloudflare Pages production secret (`TMDB_KEY`) for the watch lookup. The TMDB + JustWatch attribution line is on the back cover.
- **Contents search & filters** (James, 2026-12-21): only on the first Contents page, never on movie pages. Search, All / To watch / Watched, and a theme dropdown, styled in ink on the paper. Matches fill page 1 first; later Contents pages say "No more matches" while filtering. Separate from the List/Wall filters.
- **Contents** has no page-number column (James, 2026-12-21); each row is number, title, checkbox. It spans three pages (26 movies each, odd page count so posters stay on left pages). Each page has the "Contents" header ("cont." on pages 2–3), rows spread evenly down the page, and "1 of 3" at the bottom.

## Other views: List ← Book → Wall
- **One sliding track:** List, Book and Wall sit side by side, and switching glides the whole track sideways over about 1 second. The page leaving dims. The book is dimmed with an overlay, never by fading or scaling it, because that made its 3D pages flash white. The fixed buttons have no blur, so they don't redraw every frame.
  - Inactive panes are `inert`, so you can't click or tab into them.
  - The address follows the view (`/`, `/#list`, `/#wall`).
- **Switching:** use the top-left **LIST · BOOK · WALL** pill, or the round gold buttons on the screen edges, labeled with where they go. On phones there are no edge buttons (James, 2026-12-21: they were confused with the page-turn arrows). Instead the closed cover shows labeled **‹ LIST · OPEN · WALL ›** buttons along the bottom, and the top pill switches views anywhere.
- **Start view** (James, 2026-12-21): a first visit opens on the book (the Christmas reveal). After that each device opens on the view it used last (saved in localStorage as `view`). A link with `#list` or `#wall` still wins.
- **"Check out the wall!" note** (James, 2026-12-21): handwritten gold note that fades in 8 s after load (was 3 s; James, 2026-12-25), bobbing gently. On laptops and up it sits above the WALL edge button with an arrow down to it; on phones it sits just above the WALL › button beside OPEN, arrow aimed at it; skipped on tablet-size screens (641–999px), where it would cover the book. Since 2026-12-25 (James) it also shows while the book is open and on the List. Where the big note doesn't fit beside the open book (`hint-room` class, set in `size()`), and always on the List (whose right edge button goes to BOOK), a small bubble (`.wh-top`) under the WALL tab shows instead, tablets included. Gone for good on that device once the Wall is opened (localStorage `wallSeen`).
- **Wall:** the posters, a filter bar at the top (same All / To watch / Watched, theme and search as the List, and the two stay in sync), plus the **− | +** zoom pill. The movie popup's ‹ › steps through only the posters showing. Zooming animates: each poster on screen glides and resizes from its old spot to its new one, and newly visible posters fade in. Default posters per row: 9 on desktop, 5 on tablet, 3 on phone (James, 2026-12-21). Zoom changes it: up to 10 on desktop, 6 on tablet, 4 on phone. It's remembered on each device, and trackpad pinch and phone pinch also work.
  - Watched posters are grayed out, and hovering shows the watched date.
  - Clicking a poster opens it in the book.
- **List ("The List"):** one plain list in alphabetical order, not grouped. No dates.
  - Optional filters: All / To watch / Watched, an "All themes" dropdown, and search.
  - Watched rows are grayed out.
  - The ✓ circle toggles watched, and **only that row updates in place**. Nothing re-renders or moves; the progress bar and that movie's Wall poster update too.
- **Removed (James, 2026-12-20):** the picker, the theme chips, and the section grouping in the List.

## Still planned
- Go live: James runs the steps in README.md (Cloudflare login, D1 create, deploy).

## Open questions
- What else goes on the log page (James will decide)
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
- 2026-12-20: Reworked the views. The order is now List ← Book → Wall, with edge arrows and slide transitions. The Wall is posters only, with zoom. Watched movies are grayed out in both views. Removed the theme chips and the picker, and the titles are no longer italic.
- 2026-12-20: List, Book and Wall are now panes on one track that glides sideways between them. The edge buttons are bigger, round and labeled. The List is flat, with no dates and an optional theme dropdown, and checking a movie updates only that row.
- 2026-12-20: Wall zoom now animates, with posters gliding to their new spots. Fixed the white flash on the book when switching views: dim with an overlay instead of opacity/scale on the 3D book, give panes a solid background, and drop backdrop blur from the floating buttons.
- 2026-12-20: Fixed the real cause of the white flash, found in James's screen video. Every leaf sat at the same 3D depth, so during redraws (view slides, page refresh) the browser sometimes drew the Themes page on top of the cover. Each leaf now has its own small translateZ (`--zr` for the right stack with the cover on top, `--zl` for the left stack with the last turned page on top, 0.3px apart), so the stacking order is fixed.
- 2026-12-20: The flash continued after the depth fix. Real cause: the gold-foil shimmer (an animated background-position on clipped text) made Chrome repaint the cover every frame, so during slides or refresh the cover sometimes wasn't painted in time and the Themes page underneath showed through.
  - Fix 1: the shimmer is gone; the foil is now static.
  - Fix 2: only the top page of each stack is drawn (`.leaf.hide` = visibility:hidden). Pages next to a turning page are kept visible during the flip. Nothing sits under the cover anymore.
- 2026-12-20: James confirmed the cover flash is fixed, and the book feels smoother without the shimmer. Wall zoom no longer rebuilds the posters: the same poster elements move into the new columns, and every poster on screen before or after glides there, with none fading in from blank. The poster in the middle of the screen stays put while zooming.
- 2026-12-20: Wall zoom confirmed smooth by James. New pop-forward view: clicking a poster on the Wall or a row in the List no longer jumps to the book. The view blurs behind (backdrop-filter) and that movie's two diary pages grow out of the clicked poster.
  - The pages are fully editable there: watched today, unmark, date picker, notes. Changes sync to the book's copy, the list and the wall (entries render into every `.entry[data-id]` host).
  - ‹ › arrows and the keyboard ← → step through movies; on the List they follow the current filters.
  - Close (button, Esc, or clicking the blurred area) shrinks the pages back into the poster. (The "Open in the book" button was removed 2026-12-21, per James: the popup already does everything the book page does.)
  - Phones: the two pages stack vertically and scroll, with the Close button pinned at the bottom.
- 2026-12-20: Pop-forward background blur reduced from 14px to 7px (dim .55 → .5) so the List/Wall shows through more.
- 2026-12-20: LIVE at https://family-movie-diary.pages.dev (Cloudflare Pages project `family-movie-diary`, production branch main; D1 `movie-diary` id in wrangler.toml).
  - Deployed with `npm run deploy`, which runs `wrangler pages deploy public`. Cloudflare isn't connected to GitHub, so pushing does NOT redeploy: run the deploy after changes.
  - Tested saving and activity live, then wiped the test rows so the diary starts empty.
- 2026-12-20: Removed the Themes page, the theme section divider pages, and the THEMES button from the diary. Order: cover → Merry Christmas | camera page → Contents i | Contents ii (one open spread) → one spread per movie, numbered from page 1 → THE END. Each movie page still shows its theme in the "NO. xx · THEME" label, and the List keeps its theme filter.
- 2026-12-20: Book buttons hide when they do nothing. There is no ‹ on the closed cover and no › on the back cover (on phones, on the last page). CONTENTS only appears once the book is open. They fade out but keep their space.
- 2026-12-20: Removed the blank camera page. Contents is now ONE page with two columns of 25, opposite Merry Christmas, and movie spreads start right after. Long titles get cut off with an ellipsis there. The closed cover shows only a gold OPEN button; once the book is open you get ‹ CONTENTS ›.
- 2026-12-20: Tab icon: the gold cover camera on a burgundy rounded square (public/favicon.svg). There is also a 180px public/apple-touch-icon.png for "Add to Home Screen" on iPhone (rendered with qlmanage).
- 2026-12-20: Each movie poster page now has the poster on the left (52%) and on the right the title, meta line, DIRECTED BY, STARRING, the trailer button and the Sister's pick stamp, with the summary below across the page (clamped to 8 lines). New movies.js fields: `director`, `cast` (array) and `summary`, which hold placeholder text until the real list and TMDB data are in.
- 2026-12-20: Sister's pick removed everywhere (data field, book stamp, list badge, CSS). The info column next to the poster now spans the poster's height, with the title on top and the trailer level with the poster bottom. Right page: Date watched moved to the top line, "Saved ✓" is hidden (only errors show), and the Watched today/Unmark button starts at the red margin line.
- 2026-12-20: The Watched today/Unmark button now sits inside one ruled row. It is slimmer, and pinned from the top to the row between the lines at 29.4em and 31em: ruled lines fall at .6em + 1.6em*k.
- 2026-12-20: The button now reads "Watched today?" with no checkmark. Its row is pinned at exactly 29.4em, between the ruled lines. The earlier 29.27em came from measuring on screen, where the 3D page depth scales the page by about 0.4%, so always measure with offsetTop, not getBoundingClientRect.
- 2026-12-20: Suggestions. SUGGEST button (a round + on phones) opens a panel: anyone types a movie title, Add puts it in a shared list (newest first), and duplicates are refused regardless of case. ✕ removes one after a confirm. Adding and removing are logged in Recent activity, with no Undo. Table `suggestions` (schema.sql); API: GET/POST /api/suggestions, DELETE /api/suggestions/:id. James adds the good ones by asking Claude, who reads them with `curl https://family-movie-diary.pages.dev/api/suggestions`.
- 2026-12-21: Loaded the real 78-movie list from TMDB (posters, year, runtime, audience score, director, cast, summary, trailer). Book follows list order; contents split over three pages; TMDB credit on the back cover. Old placeholder ids (m01–m50) are gone, so the two test entries on the live site no longer show.
- 2026-12-21: Trailers play in a popup over the page instead of opening YouTube in a new tab.
- 2026-12-21: Opens on the book the first time, then on each device's last view. Added search/filters to the Wall (shared with the List) and to the first Contents page.
- 2026-12-21: Wall defaults to 9 across (desktop). Added the first-visit "Check out the wall!" note.
- 2026-12-21: Link preview card for texting the link. Where-to-watch logos on every movie page.
- 2026-12-21: Wiped all test data from the live database (entries, activity, suggestions) before sharing. Phones no longer show the edge view-switch buttons (they looked like page-turn arrows); the top pill switches views there.
- 2026-12-21: Phones: labeled ‹ LIST and WALL › buttons beside OPEN on the cover; the wall note now points at WALL ›.

## Movie polls (added 2026-12-21, reworked the same evening)
- **VOTE** button in the top bar opens the polls. The host starts one: a name, 2–20 movies from our list or any other movie (TMDB search through `/api/search`, or just typed), and how many movies everyone must rank (default: all of them). Then they text the link (`/?poll=abcd2345`).
- Voting: tap movies in order until you have exactly that many, name optional. One vote per device (random key in localStorage `voterKey`), no changing it, and a name can't be used twice in a poll. `i` on a movie shows its details.
- Results stay hidden from everyone (the server doesn't send them) until the host taps **End voting & reveal results**, which also closes voting for good. While someone waits (or votes), the page checks every 4 seconds: the vote count stays current, and the results appear on their own the moment the host reveals them. Then the rounds play as an animation, one at a time: bars fill, the knocked-out movie turns red and drops away, and it ends on the winner card. Replay and "Everyone's ballots" are below.
- **Save as video**: draws the same playback onto a 1080×1350 canvas and encodes it frame by frame with WebCodecs + `public/js/vendor/mp4-muxer.mjs` (MIT, v5.2.2), about 2 seconds. Browsers without WebCodecs fall back to recording it in real time. Posters for the video come through `/api/img` because TMDB's image server blocks drawing them into a canvas.
- Counting: instant runoff in `src/irv.js`. Last-place ties are broken by overall ranking points (a 1st counts most); if still tied they all go out; if that would empty the race, it's a tie.
- The host's device keeps a token (localStorage `pollOwner:<id>`) to reveal or delete. Tables `polls` and `poll_votes`; columns added later are in `migrations/`.
- Suggest now searches TMDB too: pick a match (stored with year and poster) or just suggest the typed title. Movies already on our list can't be suggested.
- 2026-12-21: Movie polls with ranked-choice voting. Same day: rank count set by the host, optional names, one final vote per device, results hidden until revealed, animated results, save as video, movie search in Suggest.
- 2026-12-24: Added a printable gift card for the gift bag (`card/gift-card.pdf`, source `card/gift-card.html`): one flat 5×7 in card centered on a Letter sheet, cut along the burgundy edge. The link is the main element, with a small QR code below (James: no folding, link over QR). Not part of the deployed site.
- 2026-12-25: Added all 16 family suggestions (94 movies). Contents now runs over 5 pages of 19 (it needs an odd number of pages). They stay in the Suggest panel, under its second tab. The printed gift card still says 78.
- 2026-12-25: Polls: "+ Add a random movie from our list" button when making a poll. Picks an unwatched movie that isn't in the poll yet; watched ones only once the unwatched run out. Removed the test poll from the live database.
- 2026-12-25: Suggest panel has two tabs (James): **Suggested** (still waiting) and **Now on our list**. A suggestion moves over by itself once its movie is in movies.js, matched by TMDB id, or by title if it was just typed. So don't delete suggestions after adding them.
- 2026-12-25: List and Wall have a **Sort** menu (James): Title A–Z (default), Shortest first, Longest first, Director A–Z (by last name; the List then shows the director on each row), Highest rated (TMDB score). Shared by both views and the popup's ‹ ›, resets to A–Z on reload, and doesn't change the book. The themes menu is now labeled **Filter**. Runtime and rating are read from each movie's `meta`, so keep its format.
