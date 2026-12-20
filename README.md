# The Family Movie Diary

A page-flipping movie diary website for the family's 2027 movie list.

- **Anyone with the link** can read and edit it: set the date watched and write notes. Changes save automatically and everyone sees them. Keep the link in the family.
- **Recent activity** (top-right button) lists every change, with the device, a rough location, and an **Undo** button, so a surprise edit is easy to spot and reverse.

**Live:** https://family-movie-diary.pages.dev. Pushing to GitHub does not update it; run `npm run deploy` to publish changes.

It runs on **Cloudflare Pages** (free): static files in `public/`, a small API in `functions/`, and a **D1** database for watched dates and notes.

## Run it on your computer

```bash
npm install
npm run db:init:local
npm run dev
```

Then open http://127.0.0.1:8788. Local data is kept in `.wrangler/`, separate from the real site.

## Put it online (one-time setup)

You run these yourself. The first command opens Cloudflare in your browser so you can sign in.

1. **Sign in to Cloudflare** (create a free account if you need one):
   ```bash
   npx wrangler login
   ```
2. **Create the database:**
   ```bash
   npx wrangler d1 create movie-diary
   ```
   It prints a `database_id`. Paste it into `wrangler.toml` in place of the `0000…` placeholder.
3. **Create the tables in the online database:**
   ```bash
   npm run db:init:remote
   ```
4. **Create the Pages project.** The project name becomes your link: `family-movie-diary.pages.dev`. Pick a different name if you want a different link.
   ```bash
   npx wrangler pages project create family-movie-diary --production-branch main
   ```
5. **Publish:**
   ```bash
   npm run deploy
   ```

To publish changes later, run `npm run deploy` again.

## Good to know

- **Undo** only shows on the newest change for each movie, so undoing never skips over a later edit.
- **Typing notes** autosaves. Edits from the same device to the same movie within 10 minutes show up as one change.
- **The activity list** keeps the last 1000 changes. The location is approximate, based on the internet connection, not GPS.
- **The movie list** is in `public/js/movies.js`. Each movie's `id` links it to its saved date and notes, so don't change an id once you've started logging.
