// Asks The Movie Database (TMDB) for titles, their details and their pictures.
import { KIND, LANGUAGE, sameText } from '../_shared/rules.js';

const API = 'https://api.themoviedb.org/3';
const IMAGES = 'https://image.tmdb.org/t/p';
const SIZE = { POSTER: 'w500', SMALL_POSTER: 'w185', BACKDROP: 'w1280' };
const TMDB_KIND = { [KIND.MOVIE]: 'movie', [KIND.SHOW]: 'tv' };
const KIND_OF = { movie: KIND.MOVIE, tv: KIND.SHOW };
const MAX_RESULTS = 8;
const MAX_ACTORS = 6;
const MAX_PICTURES = 12;
const NOT_FOUND = 404;
const UNAUTHORIZED = 401;
const TIMEOUT_MS = 10_000;

/** Languages TMDB names with a code that has no usual English name, or that the tracker writes its own way. */
const LANGUAGE_NAME = { vi: LANGUAGE.VIETNAMESE, zh: LANGUAGE.CHINESE, cn: LANGUAGE.CHINESE };
/** TMDB's genre names, written the short way. A name with "&" is two genres. */
const GENRE_NAME = { 'Science Fiction': 'Sci-Fi', Reality: 'Reality TV' };

/** TMDB could not be asked, or refused. The message is shown to the user. */
export class TmdbError extends Error {}

const picture = (size, path) => (path ? `${IMAGES}/${size}${path}` : null);
const yearOf = (day) => (day ? Number(day.slice(0, 4)) : null);

function languageName(code) {
  if (!code) return null;
  if (LANGUAGE_NAME[code]) return LANGUAGE_NAME[code];
  try { return new Intl.DisplayNames(['en'], { type: 'language' }).of(code) ?? null; } catch { return null; }
}

const genreNames = (genres) => [...new Set(genres.flatMap((g) => g.name.split(' & ')).map((name) => GENRE_NAME[name] ?? name))];

/** One search result, the same for movies and shows. */
function candidate(r, kind) {
  const name = r.title ?? r.name;
  const original = r.original_title ?? r.original_name;
  return {
    tmdbId: r.id, kind, title: name, originalTitle: original && original !== name ? original : null,
    year: yearOf(r.release_date ?? r.first_air_date), poster: picture(SIZE.SMALL_POSTER, r.poster_path), overview: r.overview || null,
  };
}

/** `token` is the account's API Read Access Token; `fetchUrl` the fetch to use. */
export function createTmdb({ token, fetchUrl }) {
  async function get(path, params = {}) {
    let res;
    try {
      res = await fetchUrl(`${API}${path}?${new URLSearchParams(params)}`, {
        headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
    } catch {
      throw new TmdbError('The Movie Database did not answer. Please try again.');
    }
    if (res.status === NOT_FOUND) return null;
    if (res.status === UNAUTHORIZED) throw new TmdbError('The Movie Database refused the key. Check the TMDB_API_TOKEN secret in Supabase.');
    if (!res.ok) throw new TmdbError(`The Movie Database answered with an error (${res.status}). Please try again.`);
    return res.json();
  }

  return {
    /** Titles that match the text: movies, shows, or both when `kind` is empty. */
    async search(query, kind) {
      const found = await get(kind ? `/search/${TMDB_KIND[kind]}` : '/search/multi', { query, include_adult: 'false' });
      const results = (found?.results ?? []).map((r) => [r, kind ?? KIND_OF[r.media_type]]).filter(([, k]) => k);
      return results.slice(0, MAX_RESULTS).map(([r, k]) => candidate(r, k));
    },

    /** The details of one title, or null when TMDB does not have it. */
    async details(tmdbId, kind) {
      const d = await get(`/${TMDB_KIND[kind]}/${tmdbId}`, { append_to_response: 'credits,external_ids' });
      if (!d) return null;
      const name = d.title ?? d.name;
      const original = d.original_title ?? d.original_name;
      return {
        tmdbId: d.id,
        language: languageName(d.original_language),
        genres: genreNames(d.genres ?? []),
        actors: (d.credits?.cast ?? []).slice(0, MAX_ACTORS).map((person) => person.name),
        releaseYear: yearOf(d.release_date ?? d.first_air_date),
        runtime: d.runtime || d.episode_run_time?.[0] || null,
        seasonCount: d.number_of_seasons || null,
        episodeCount: d.number_of_episodes || null,
        originalTitle: original && !sameText(original, name) ? original : null,
        description: d.overview || null,
        posterUrl: picture(SIZE.POSTER, d.poster_path),
        backdropUrl: picture(SIZE.BACKDROP, d.backdrop_path),
        score: d.vote_count ? Math.round(d.vote_average * 10) / 10 : null,
        imdbId: d.imdb_id || d.external_ids?.imdb_id || null,
      };
    },

    /** Other posters and scene pictures of one title. */
    async pictures(tmdbId, kind) {
      const found = await get(`/${TMDB_KIND[kind]}/${tmdbId}/images`);
      const list = (items, size) => (items ?? []).slice(0, MAX_PICTURES).map((item) => picture(size, item.file_path));
      return { posters: list(found?.posters, SIZE.POSTER), backdrops: list(found?.backdrops, SIZE.BACKDROP) };
    },
  };
}

/**
 * The best match for a title that was typed without choosing from a list.
 * A result with exactly this name wins, then one from the same year, then TMDB's own first result.
 */
export function bestMatch(candidates, title, year) {
  const named = candidates.filter((c) => sameText(c.title, title) || sameText(c.originalTitle, title));
  const pool = named.length ? named : candidates;
  return pool.find((c) => year && c.year === year) ?? pool[0] ?? null;
}
