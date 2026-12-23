// The API. Two kinds of callers:
//   an iPhone Shortcut, with its key in the x-show-key header: adds a title, moves it to another status, or lists what you are watching
//   the website, with the signed-in person's token: searches The Movie Database, fills in a title's details or its scores on other sites, or lists its other pictures
import { ADD_RESULT, KEY_HEADER, KEY_PREFIX, KIND, KIND_LABEL, LOOKUP, MAX_RATING, STATUS, STATUS_LABEL, fullTitle, lookupPatch, sameText, scoresPatch, sha256Hex, splitPart, titleCase } from '../_shared/rules.js';
import { OmdbError } from './omdb.js';
import { TmdbError, bestMatch } from './tmdb.js';

const HTTP = { OK: 200, BAD_REQUEST: 400, UNAUTHORIZED: 401, NOT_FOUND: 404, NOT_ALLOWED: 405, ERROR: 500, BAD_GATEWAY: 502, NOT_SET_UP: 503 };
const CHECK_VIOLATION = '23514'; // Postgres: a value breaks one of the table's rules
const MAX_TITLE = 300;
const MAX_LISTED = 5; // titles to choose from in the Finish shortcut
const NOT_SET_UP = 'Automatic details are not set up yet: the TMDB_API_TOKEN secret is missing in Supabase.';
const SCORES_NOT_SET_UP = 'Scores from IMDb, Rotten Tomatoes and Metacritic are not set up yet: the OMDB_API_KEY secret is missing in Supabase.';
const DETAILS_FIRST = 'Find the details of this title first.';
const NO_SCORES = {}; // for a title that IMDb does not have

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': `authorization, apikey, content-type, ${KEY_HEADER}`,
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

/** Words a Shortcut may send for each status. */
const STATUS_WORDS = {
  [STATUS.WATCHING]: ['watching', 'now watching'],
  [STATUS.WATCHLIST]: ['watchlist', 'to watch', 'want to watch'],
  [STATUS.WATCHED]: ['watched', 'finished', 'done'],
  [STATUS.STOPPED]: ['stopped', "didn't finish"],
};
/** Words a Shortcut may send for a movie or a show. */
const KIND_WORDS = {
  [KIND.MOVIE]: ['movie', 'film'],
  [KIND.SHOW]: ['show', 'tv', 'tv show', 'series'],
};

class BadRequest extends Error {}

const reply = (status, body) => new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });

const textOf = (v) => (typeof v === 'string' || typeof v === 'number' ? String(v).normalize('NFC').trim() : '');

/** The entry of `words` that has this word, or undefined. */
const keyOf = (words, word) => Object.entries(words).find(([, list]) => list.includes(word.toLowerCase()))?.[0];

function statusOf(word) {
  if (!word) return STATUS.WATCHLIST;
  const status = keyOf(STATUS_WORDS, word);
  if (!status) throw new BadRequest(`I don't know the status "${word}". Use "watching", "watched" or "to watch".`);
  return status;
}

function kindOf(word) {
  if (!word) return null;
  const kind = keyOf(KIND_WORDS, word);
  if (!kind) throw new BadRequest(`I don't know the type "${word}". Use "movie" or "show".`);
  return kind;
}

function ratingOf(value) {
  if (!value) return null;
  const rating = Number(value.replace(',', '.'));
  if (!(rating >= 0 && rating <= MAX_RATING)) throw new BadRequest(`The rating must be a number from 0 to ${MAX_RATING}.`);
  return rating;
}

function dayOf(value, timezone) {
  if (!value) return new Intl.DateTimeFormat('en-CA', { timeZone: timezone }).format(new Date()); // en-CA writes 2026-12-18
  const time = Date.parse(`${value}T00:00:00Z`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || Number.isNaN(time) || new Date(time).toISOString().slice(0, 10) !== value) {
    throw new BadRequest('The date must look like 2026-12-18.');
  }
  return value;
}

const MESSAGE = {
  [ADD_RESULT.ADDED]: (title, status) => `🎬 Added "${title}" to ${status}`,
  [ADD_RESULT.MOVED]: (title, status) => `🎬 Moved "${title}" to ${status}`,
  [ADD_RESULT.UNCHANGED]: (title) => `👌 "${title}" is already in your tracker`,
};

/** `db` is the small database client from db.js; `tmdb` and `omdb` are the clients from tmdb.js and omdb.js, or null when their key is not set. */
export function createHandler({ db, tmdb, omdb }) {
  const freshRow = async (id) => (await db.select('show_titles', `select=*&id=eq.${id}`))[0];

  /**
   * Fills in a title from one TMDB entry and returns its new lookup status.
   * `replace` also changes details that are filled in already, for when you choose another entry yourself.
   */
  async function fillFrom(row, tmdbId, replace) {
    const found = await tmdb.details(tmdbId, row.kind);
    const scores = found && await scoresNow(found.imdbId);
    const now = found && await freshRow(row.id); // you may have typed something in while TMDB was answering
    if (!now) return LOOKUP.NOT_FOUND;
    await db.update('show_titles', `id=eq.${row.id}`, { ...lookupPatch(now, found, replace), lookup_status: LOOKUP.DONE, ...scores });
    return LOOKUP.DONE;
  }

  /** The score columns for a title that is being filled in. When OMDb cannot be asked now, the title is still filled in and its scores wait. */
  async function scoresNow(imdbId) {
    if (!omdb) return scoresPatch(null);
    if (!imdbId) return scoresPatch(NO_SCORES);
    try {
      return scoresPatch(await omdb.scores(imdbId));
    } catch (err) {
      if (!(err instanceof OmdbError)) throw err;
      return scoresPatch(null);
    }
  }

  /** Asks for the scores of a title that has its details already. Returns "done" when at least one score was found. */
  async function fillScores(row) {
    const found = await tmdb.details(row.tmdb_id, row.kind);
    const scores = scoresPatch(found?.imdbId ? await omdb.scores(found.imdbId) : NO_SCORES);
    await db.update('show_titles', `id=eq.${row.id}`, { imdb_id: found?.imdbId ?? null, ...scores });
    return [scores.imdb_score, scores.rotten_score, scores.metacritic_score].some((score) => score !== null) ? LOOKUP.DONE : LOOKUP.NOT_FOUND;
  }

  /** Finds a title on TMDB by its name and fills in what is empty. Returns its new lookup status. */
  async function fillByName(row) {
    const match = bestMatch(await tmdb.search(row.title, row.kind), row.title, row.release_year);
    if (match) return fillFrom(row, match.tmdbId, false);
    await db.update('show_titles', `id=eq.${row.id}`, { lookup_status: LOOKUP.NOT_FOUND });
    return LOOKUP.NOT_FOUND;
  }

  /** What you are watching, the one you started last first, written with its seasons. */
  async function listWatching(user) {
    const rows = await db.select('show_titles', `select=title,watched_part,show_watches(started_on)&user_id=eq.${user}&status=eq.${STATUS.WATCHING}&show_watches.finished_on=is.null&order=created_at.desc`);
    const startOf = (row) => row.show_watches[0]?.started_on ?? '';
    const titles = rows.sort((a, b) => startOf(b).localeCompare(startOf(a))).slice(0, MAX_LISTED).map(fullTitle);
    return reply(HTTP.OK, { titles, message: titles.length ? 'Which one did you finish?' : 'You are not watching anything right now.' });
  }

  /** Movie or show, for a title sent without a type: what the tracker already has under this name, else TMDB's best match. */
  async function guessKind(user, title, part) {
    const rows = await db.select('show_titles', `select=title,kind,watched_part&user_id=eq.${user}&order=created_at`);
    const named = rows.filter((r) => sameText(r.title, title));
    const known = named.find((r) => sameText(r.watched_part, part)) ?? named[0];
    if (known) return known.kind;
    const match = tmdb && bestMatch(await tmdb.search(title), title, null);
    if (!match) throw new BadRequest(`I could not tell whether "${title}" is a movie or a show. Send it again with the type: movie or show.`);
    return match.kind;
  }

  async function addFromShortcut(key, body) {
    const hash = await sha256Hex(key);
    const [owner] = await db.select('show_api_keys', `select=id,user_id,timezone&key_hash=eq.${hash}`);
    if (!owner) return reply(HTTP.UNAUTHORIZED, { message: 'This key does not work any more. Make a new one in Settings → iPhone Shortcuts.' });

    const list = textOf(body.list);
    if (list) {
      if (statusOf(list) !== STATUS.WATCHING) throw new BadRequest('Only the list "watching" is available.');
      return await listWatching(owner.user_id);
    }

    const typed = textOf(body.title);
    if (!typed) throw new BadRequest('Send a title.');
    if (typed.length > MAX_TITLE) throw new BadRequest('That title is too long.');
    const { title, part } = splitPart(titleCase(typed));
    const status = statusOf(textOf(body.status));
    const args = {
      p_user: owner.user_id,
      p_title: title,
      p_kind: kindOf(textOf(body.type)) ?? await guessKind(owner.user_id, title, part),
      p_status: status,
      p_day: dayOf(textOf(body.date), owner.timezone),
      p_part: part,
      p_language: textOf(body.language) || null,
      p_service: textOf(body.service) || null,
      p_rating: ratingOf(textOf(body.rating)),
    };
    const added = await db.rpc('show_add', args);
    await db.update('show_api_keys', `id=eq.${owner.id}`, { last_used_at: new Date().toISOString() });

    if (added.result === ADD_RESULT.ADDED && tmdb) {
      // The title is saved already. When TMDB fails now, "Fill in missing details" finds it later.
      try { await fillByName(await freshRow(added.id)); } catch (err) { if (!(err instanceof TmdbError)) throw err; }
    }
    const name = fullTitle({ title: added.title, watched_part: part });
    return reply(HTTP.OK, { message: MESSAGE[added.result](name, STATUS_LABEL[status]), kind: KIND_LABEL[args.p_kind], ...added });
  }

  async function answerWebsite(token, body) {
    const user = await db.userOf(token);
    if (!user) return reply(HTTP.UNAUTHORIZED, { message: 'Please sign in again.' });
    if (!tmdb) return reply(HTTP.NOT_SET_UP, { message: NOT_SET_UP });

    const search = textOf(body.search);
    if (search) return reply(HTTP.OK, { results: await tmdb.search(search.slice(0, MAX_TITLE), kindOf(textOf(body.kind))) });

    const [row] = await db.select('show_titles', `select=*&user_id=eq.${user}&id=eq.${encodeURIComponent(textOf(body.titleId))}`);
    if (!row) return reply(HTTP.NOT_FOUND, { message: 'This title is not in your tracker.' });
    if (body.pictures) {
      if (!row.tmdb_id) throw new BadRequest(DETAILS_FIRST);
      return reply(HTTP.OK, await tmdb.pictures(row.tmdb_id, row.kind));
    }
    if (body.scores) {
      if (!omdb) return reply(HTTP.NOT_SET_UP, { message: SCORES_NOT_SET_UP });
      if (!row.tmdb_id) throw new BadRequest(DETAILS_FIRST);
      return reply(HTTP.OK, { status: await fillScores(row) });
    }
    const tmdbId = Number(body.tmdbId);
    if (body.tmdbId !== undefined && !Number.isInteger(tmdbId)) throw new BadRequest('That is not an entry of The Movie Database.');
    const status = tmdbId ? await fillFrom(row, tmdbId, row.tmdb_id !== null && row.tmdb_id !== tmdbId) : await fillByName(row);
    return reply(HTTP.OK, { status });
  }

  return async function handle(req) {
    if (req.method === 'OPTIONS') return new Response(null, { headers: CORS });
    if (req.method !== 'POST') return reply(HTTP.NOT_ALLOWED, { message: 'Use POST.' });
    try {
      let body;
      try { body = await req.json(); } catch { body = null; }
      if (!body || typeof body !== 'object') throw new BadRequest('Send the title as JSON.');
      const key = req.headers.get(KEY_HEADER)?.trim();
      if (key?.startsWith(KEY_PREFIX)) return await addFromShortcut(key, body);
      const token = req.headers.get('authorization')?.match(/^Bearer (.+)$/)?.[1];
      if (token) return await answerWebsite(token, body);
      return reply(HTTP.UNAUTHORIZED, { message: `Send your key in the ${KEY_HEADER} header.` });
    } catch (err) {
      if (err instanceof BadRequest) return reply(HTTP.BAD_REQUEST, { message: err.message });
      if (err instanceof TmdbError || err instanceof OmdbError) return reply(HTTP.BAD_GATEWAY, { message: err.message });
      if (err.code === CHECK_VIOLATION) return reply(HTTP.BAD_REQUEST, { message: 'The last day is before the first day.' });
      console.error(err);
      return reply(HTTP.ERROR, { message: 'Something went wrong in the tracker. Please try again.' });
    }
  };
}
