# Show Tracker

Movie and TV show tracker: a static website (GitHub Pages, installable on iPhone) on Supabase. Plain JavaScript modules, no dependencies, Node 26+. See `README.md`.

- `app/rules.js` is a link to `supabase/functions/_shared/rules.js`: names and rules used by the website, the function and the tests. New constants go there.
- `supabase/schema.sql` must stay safe to run again on a database with data (`create table if not exists`; add `alter table … add column if not exists` for new columns).
- Changes that touch several rows (status + dates, adding, lists, importing) are Postgres functions, so they happen together or not at all.
- The function uses the project's secret key, which skips Row Level Security: every query there must be limited to the caller's `user_id`.
- Details come from The Movie Database (TMDB), through `supabase/functions/show-api/tmdb.js` only. A lookup by name only fills empty details (`lookupPatch`). Details are replaced only when the user chooses another TMDB entry for a title that already has one.
- Scores on IMDb, Rotten Tomatoes and Metacritic come from the Open Movie Database (OMDb), through `supabase/functions/show-api/omdb.js` only, by the IMDb id that TMDB gives. Its key is optional: without it everything else works as before.
- One row of `show_titles` is one entry, not one show: "Squid Game (S1-2)" and "Squid Game (S3)" are two rows with the same `title` and another `watched_part`.
- The Supabase project is shared with other personal apps (book journal, budget, …). Everything this app creates there starts with `show_` or `show-`.
- The looks are in `app/themes.css`: each one sets the variables that `app/style.css` uses. A new look needs its name in `THEME` (`app/data.js`) and in `THEMES` (`app/app.js`).
- The opening of the favorites list is in `app/opening.css`: the shared parts first, then the curtain of each look. A look without its own part gets the velvet curtain. The times are in `app/app.js` (`playOpening`).
- The friend that crosses the bottom of the screen in each look is drawn and timed in `app/friends.js` and moves in `app/friends.css`. A new look needs its own friend in `FRIENDS`. Only the friend itself takes clicks; the strip around it lets them through.
- `notion_export/` holds personal data and is not in git.
- Test with `npm test`; try changes in the browser with `npm run dev` (local database, sample answers in place of TMDB).
