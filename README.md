# 🎬 Show Tracker

A movie and TV show tracker for the web and iPhone. It keeps your titles, dates, ratings, lists and notes in your own
[Supabase](https://supabase.com) database, and fills in posters, cast, genres and more from [The Movie Database](https://www.themoviedb.org) (TMDB).

- **Home:** what you are watching, large, with a scene from it behind (it turns to the next one by itself, or use < and >), your latest titles on a strip of film, your watchlist, and the year in numbers
- **Library:** every title with its poster, your rating as stars and the date, with search (accents don't matter) and filters by status, movie or show, service, language, year and genre
- **Add a title:** type the name and choose the right one from TMDB's matches, so "The Host" from 2013 is not mixed up with the one from 2006. Write seasons after the name to track them on their own: `Squid Game (S1-2)`
- **One title:** poster, details, your rating next to its scores on IMDb, Rotten Tomatoes, Metacritic and TMDB (yours, IMDb's and Rotten Tomatoes' are also on the posters in Home, Library, Lists and Stats), notes and photos, and a ticket for each time you watched it. **Wrong title?** chooses another TMDB entry; **Change poster** offers its other posters and scenes, or your own picture
- **Favorites:** a list you choose yourself, marked with a heart. Press the heart button on a title, or **Choose titles** in the list, to mark several at once. When you open the list, a film countdown runs, a heart beats and bursts, the curtain opens and the posters come in. Every look has its own opening: velvet and spotlights, rain on window blinds, a neon sign, an awning and popcorn, or fireworks at the drive-in. Click the curtain to skip it. You can give the list your own name in Settings
- **Lists:** Top rated on top (everything you rated 9 or more), then your favorites and your own lists, such as All Time Greats
- **Stats:** movies and shows per month and per year, your ratings, your top 5, genres, services and languages
- **No scrolling on a computer:** every page fits the screen. A long list shows as many posters as fit, with < and > (or the arrow keys) to the rest. A phone shows the whole list and scrolls
- **Friends in every look:** now and then one or two little friends cross the bottom of the screen, stop to do a trick and go on. Each look has four: mice (Premiere: an usher, a film star, a director and a reporter), cats (Film noir: a detective, a film star, a kitten in the rain and a film thief), bunnies that collect coins (Neon: a game hero, a music fan, a roller skater and an astronaut), snacks (Matinee: popcorn, a soda, a hot dog and a sundae) and puppies (Drive-in: one in an open car, a waiter on roller skates, a rocker and one on a bike). Click one and it gives you a heart. When your device is set to reduce motion, nobody comes
- **Your own look:** in **Settings → Make your own look**, choose a page color, a button color, a background picture and up to six pictures that walk along the bottom of the screen like the friends do. GIFs keep moving. The pictures are saved in your account, not in the code. Like posters and photos, they can be opened by anyone who has their address
- **Settings:** the name of your tracker, the name of your favorites list, five looks (Premiere, Film noir, Neon, Matinee, Drive-in), a look you make yourself, import, backup and Shortcut keys
- **iPhone Shortcuts:** add a title, or mark what you are watching as watched, without opening the app
- **Import from Notion**, a backup file, and an offline copy to look things up without internet

## Set it up

You need Node 26 or newer (`nvm use`). There is nothing to install.

### 1. Database

The tracker can share one Supabase project with your other personal apps: everything it creates starts with `show`.
One account signs in to all of them.

1. **SQL Editor → New query**: paste all of [`supabase/schema.sql`](supabase/schema.sql) and run it.
2. **Authentication → URL Configuration → Redirect URLs**: add your website (`https://<you>.github.io/<repo>/`) and `http://localhost:4343/`.
3. Put the **Project URL** and the **publishable key** (Project Settings → API Keys) into `supabase.config.json`. Both are safe to publish: without a sign-in they open nothing. Never put a secret key there.

In a new project also turn **off** "Allow new users to sign up" (Authentication → Sign In / Providers) and add your own account (Authentication → Users → Add user).

Try it with `npm start`, then open http://localhost:4343.

### 2. The Movie Database key

1. Make a free account at [themoviedb.org](https://www.themoviedb.org/signup).
2. Open [Settings → API](https://www.themoviedb.org/settings/api) and ask for an API key (choose personal use).
3. Copy the **API Read Access Token** (the long one) and save it in Supabase under **Edge Functions → Secrets** as `TMDB_API_TOKEN`.

The key is free for personal use. Without it the tracker still works; titles just have no posters or details.

### 3. The Open Movie Database key

This one is for the scores on IMDb, Rotten Tomatoes and Metacritic. You can leave it out: titles then show only your rating and TMDB's score.

1. Ask for a free key at [omdbapi.com](https://www.omdbapi.com/apikey.aspx).
2. Save it in Supabase under **Edge Functions → Secrets** as `OMDB_API_KEY`.

A free key has a limit for each day. When it is used up, titles are still filled in, and **Settings → Fill in missing details → Get the scores** asks for the missing scores later.

### 4. Function (lookups and Shortcuts)

```bash
npx supabase login
npx supabase functions deploy show-api --use-api --remote=<project id>
```

The project id is the first part of the Project URL.

### 5. Website

Push to GitHub, then in the repository set **Settings → Pages → Source** to **GitHub Actions**. Every push to `main` publishes the site.
Your titles are not in the repository; they stay in Supabase.

On the iPhone, open the site in Safari → **Share → Add to Home Screen**.

### 6. Your Notion tracker

In Notion: **••• → Export → Markdown & CSV**, with subpages. In the app: **Settings → Import from Notion**. You see what will be
added before anything is saved. Importing again only adds new entries and never changes the ones you have.

Then **Settings → Fill in missing details** looks every title up by its name. A title TMDB does not know under that name is listed
there: open it, press **Find details** and search for its original or English name.
Titles that were filled in before the Open Movie Database key was saved get their scores there too, with **Get the scores**.

Not imported: Notion's "IMDB Rating" and "Number of Seasons/Movies" (the lookups give the scores and the number of seasons), and "Stars" (drawn from your rating).

## iPhone Shortcut

**Settings → iPhone Shortcuts → New key** shows your key, the address and the steps. The request:

```bash
curl -X POST https://<project id>.supabase.co/functions/v1/show-api \
  -H 'x-show-key: sh_…' -H 'Content-Type: application/json' \
  -d '{"title": "Paddington", "status": "watched", "rating": 8}'
```

| Field | |
|---|---|
| `title` | required. Seasons can follow the name: `Squid Game (S3)` |
| `status` | `to watch` (used when empty), `watching`, `watched` or `stopped` |
| `type` | `movie` or `show`. When empty, a title already in the tracker keeps its type, and a new one gets the type of TMDB's best match |
| `date` | the day you started or watched it, like `2026-12-18`; today when empty |
| `rating` | 0 to 10 |
| `service`, `language` | such as `Netflix`, `Korean` |

A title that is already in the tracker is moved to the new status, not added twice. A new title gets its capitals by itself: "the lion king" becomes "The Lion King".
The answer has a `message` to show as a notification.

To choose from a list in a Shortcut, send `{"list": "watching"}` first. The answer has `titles`: up to five titles you are watching, the one you
started last first. Send the chosen title with the status `watched`.

A key can only add, move and list titles. Delete it in Settings to turn it off.

## Commands

| Command | What it does |
|---|---|
| `npm start` | Build the site and open it at http://localhost:4343 |
| `npm run dev` | The whole app with a local test database in Docker and sample posters. Nothing reaches your real tracker |
| `npm test` | Tests of the database, the API and the import (needs Docker) |
| `npm run build` | Build the site into `dist/` |

## Layout

```
app/                      the website: app.js (actions), pages.js (screens), data.js (your tracker), themes.css (the looks), own-look.js (the colors of your own look), opening.css (the opening of your favorites), friends.js, friends-art.js and friends.css (the friends of each look), …
supabase/schema.sql       tables, privacy rules and the functions that change several rows together
supabase/functions/       show-api (lookups and Shortcuts); _shared/rules.js is also used by the website
scripts/                  build
tests/                    tests, and a local stand-in for Supabase and TMDB
```

Good to know: Supabase pauses a free project after a week without activity; press **Restore** in its dashboard and nothing is lost.
Pictures you upload can be opened by anyone who has their exact, unguessable link.

This product uses the TMDB API but is not endorsed or certified by TMDB.
