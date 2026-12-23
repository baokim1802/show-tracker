// A stand-in for the Open Movie Database with made-up scores, for `npm run dev` and the tests.
// Every title gets the same three scores; the IMDb id "tt0" has none.
export const SAMPLE_SCORES = { imdb: 8.1, rottenTomatoes: 87, metacritic: 74 };
export const UNKNOWN_IMDB_ID = 'tt0';

export function createSampleOmdb() {
  return {
    async scores(imdbId) {
      return imdbId === UNKNOWN_IMDB_ID ? { imdb: null, rottenTomatoes: null, metacritic: null } : SAMPLE_SCORES;
    },
  };
}
