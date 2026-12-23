// Names and rules shared by the website, the API function and the tests.

export const STATUS = { WATCHLIST: 'watchlist', WATCHING: 'watching', WATCHED: 'watched', STOPPED: 'stopped' };
export const STATUS_LABEL = {
  [STATUS.WATCHING]: 'Watching',
  [STATUS.WATCHLIST]: 'Watchlist',
  [STATUS.WATCHED]: 'Watched',
  [STATUS.STOPPED]: "Didn't finish",
};
export const KIND = { MOVIE: 'movie', SHOW: 'show' };
export const KIND_LABEL = { [KIND.MOVIE]: 'Movie', [KIND.SHOW]: 'TV show' };
export const LANGUAGE = { VIETNAMESE: 'Tiếng Việt', CHINESE: 'Chinese' };
export const MAX_RATING = 10;
export const RATING_STEP = 0.5;

export const LOOKUP = { NONE: 'none', DONE: 'done', NOT_FOUND: 'not_found' };
/** Whether a title's scores on IMDb, Rotten Tomatoes and Metacritic were asked for. */
export const SCORES = { NONE: 'none', DONE: 'done' };
export const IMAGE_BUCKET = 'show-images';
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // the same limit as the bucket in schema.sql
export const API_FUNCTION = 'show-api';
export const KEY_HEADER = 'x-show-key';
export const KEY_PREFIX = 'sh_';

/** What the function answers after adding a title (show_add in schema.sql). */
export const ADD_RESULT = { ADDED: 'added', MOVED: 'moved', UNCHANGED: 'unchanged' };

/** Details a lookup can fill in: [column, name in the lookup's answer]. */
const LOOKUP_FIELDS = [
  ['language', 'language'],
  ['genres', 'genres'],
  ['actors', 'actors'],
  ['release_year', 'releaseYear'],
  ['runtime', 'runtime'],
  ['season_count', 'seasonCount'],
  ['episode_count', 'episodeCount'],
  ['original_title', 'originalTitle'],
  ['description', 'description'],
  ['poster_url', 'posterUrl'],
  ['backdrop_url', 'backdropUrl'],
];
/** Details that always follow the catalog entry, because you never type them yourself. */
const CATALOG_FIELDS = [['tmdb_id', 'tmdbId'], ['tmdb_score', 'score'], ['imdb_id', 'imdbId']];
/** The scores of other sites: [column, name in the answer]. */
const SCORE_FIELDS = [['imdb_score', 'imdb'], ['rotten_score', 'rottenTomatoes'], ['metacritic_score', 'metacritic']];

const isBlank = (v) => v === null || v === undefined || (typeof v === 'string' ? !v.trim() : Array.isArray(v) && !v.length);

/** Same text apart from capitals, spaces at the ends and how accents are stored. */
export const sameText = (a, b) => fold(a) === fold(b);
const fold = (s) => String(s ?? '').normalize('NFC').trim().toLowerCase();

/** Short English words that stay small in the middle of a title. */
const SMALL_WORDS = new Set(['a', 'an', 'the', 'and', 'but', 'or', 'nor', 'of', 'in', 'on', 'at', 'to', 'for', 'by', 'from', 'with', 'as']);

/**
 * Capitalizes a title: "the lion king" becomes "The Lion King". Only words in small letters change, so "iCarly" stays.
 * A title with accents, such as a Vietnamese one, gets a capital on every word: "an" in "Trường An" is not the English "an".
 */
export function titleCase(title) {
  const accented = /[^\p{ASCII}\P{L}]|\p{M}/u.test(title);
  return title.replace(/[\p{L}\p{M}\p{N}'’]+/gu, (word, at) => {
    if (word !== word.toLowerCase()) return word;
    const starts = /(^|[:.?!(–—]|\s-\s)[\s"“‘]*$/u.test(title.slice(0, at));
    const ends = !/[\p{L}\p{N}]/u.test(title.slice(at + word.length));
    if (SMALL_WORDS.has(word) && !accented && !starts && !ends) return word;
    return word.replace(/\p{L}/u, (letter, i) => (/\p{N}/u.test(word.slice(0, i)) ? letter : letter.toUpperCase()));
  });
}

const PART_IN_BRACKETS = /\s*\((s?\d+(?:\s*-\s*\d+)?)\)\s*$/i; // "Squid Game (S1-2)", "Now You See Me (1-2)"
const RANGE_AT_END = /\s+(\d+\s*-\s*\d+)\s*$/; // "Harry Potter 1-8". A single number stays: "Moana 2" is the name of a movie.

/**
 * Splits what you watched from the name: "Squid Game (S1-2)" is { title: 'Squid Game', part: 'S1-2' }.
 * `part` is null when the title names no seasons or movies.
 */
export function splitPart(text) {
  const title = text.trim();
  const match = title.match(PART_IN_BRACKETS) ?? title.match(RANGE_AT_END);
  if (!match || match.index === 0) return { title, part: null };
  return { title: title.slice(0, match.index), part: match[1].replace(/\s+/g, '').toUpperCase() };
}

/** The name with what you watched of it: "Squid Game (S1-2)". */
export const fullTitle = (row) => (row.watched_part ? `${row.title} (${row.watched_part})` : row.title);

/**
 * The columns to change after a lookup. Empty ones are filled in; what you typed yourself is never replaced.
 * With `replace`, you chose another catalog entry yourself, so everything that came from the old one changes too.
 */
export function lookupPatch(row, found, replace = false) {
  const patch = {};
  for (const [column, name] of LOOKUP_FIELDS) {
    if (replace || (isBlank(row[column]) && !isBlank(found[name]))) patch[column] = found[name];
  }
  for (const [column, name] of CATALOG_FIELDS) patch[column] = found[name];
  return patch;
}

/**
 * The columns to change after asking for the scores of other sites. A score that was not found is emptied.
 * Without `found` nobody could be asked: the scores are emptied and the title waits for the next try.
 */
export function scoresPatch(found) {
  const patch = { scores_status: found ? SCORES.DONE : SCORES.NONE };
  for (const [column, name] of SCORE_FIELDS) patch[column] = found?.[name] ?? null;
  return patch;
}

/** SHA-256 as hex. Used for Shortcut keys, so the key itself is never stored. */
export async function sha256Hex(text) {
  const bytes = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)));
  return [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('');
}
