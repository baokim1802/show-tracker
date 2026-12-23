// Asks the Open Movie Database (OMDb) for the scores a title has on IMDb, Rotten Tomatoes and Metacritic.

const API = 'https://www.omdbapi.com/';
const UNAUTHORIZED = 401;
const TIMEOUT_MS = 10_000;
const FOUND = 'True'; // OMDb's "Response" for a title it has
const ROTTEN_TOMATOES = 'Rotten Tomatoes'; // the name of its entry in OMDb's list of ratings

/** OMDb could not be asked, or refused. The message is shown to the user. */
export class OmdbError extends Error {}

/** "8.8", "87%" or "74" as a number. OMDb writes "N/A" for a score it does not have: that is null. */
function numberOf(text) {
  const number = Number.parseFloat(text);
  return Number.isFinite(number) ? number : null;
}

/** `key` is the account's API key; `fetchUrl` the fetch to use. */
export function createOmdb({ key, fetchUrl }) {
  return {
    /**
     * The scores of the title with this IMDb id: { imdb, rottenTomatoes, metacritic }.
     * IMDb is out of 10, the other two out of 100. A score OMDb does not have is null, and all are null for a title it does not have.
     */
    async scores(imdbId) {
      let res;
      try {
        res = await fetchUrl(`${API}?${new URLSearchParams({ i: imdbId, apikey: key })}`, { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(TIMEOUT_MS) });
      } catch {
        throw new OmdbError('The Open Movie Database did not answer. Please try again.');
      }
      let answer;
      try { answer = await res.json(); } catch { answer = {}; }
      if (res.status === UNAUTHORIZED) throw new OmdbError(`The Open Movie Database refused the request: ${answer.Error ?? 'no reason given'} Check the OMDB_API_KEY secret in Supabase. A free key also has a limit for each day.`);
      if (!res.ok) throw new OmdbError(`The Open Movie Database answered with an error (${res.status}). Please try again.`);
      const has = answer.Response === FOUND;
      const rotten = has ? (answer.Ratings ?? []).find((rating) => rating.Source === ROTTEN_TOMATOES)?.Value : null;
      return { imdb: has ? numberOf(answer.imdbRating) : null, rottenTomatoes: numberOf(rotten), metacritic: has ? numberOf(answer.Metascore) : null };
    },
  };
}
