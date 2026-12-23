// A stand-in for The Movie Database with made-up answers, for `npm run dev` and the tests.
// Every search finds one movie and one show with the name you typed; "nothing" finds none.
import { KIND } from '../supabase/functions/_shared/rules.js';

const COLORS = ['#7a1f2b', '#1f4e7a', '#6b5a1f', '#2f6b4f', '#5a2f7a', '#8a4a22'];
const NOTHING = 'nothing';

/** A drawn picture with the name on it, as an address the browser can show without the internet. */
function drawing(name, width, height, number) {
  const color = COLORS[number % COLORS.length];
  const words = name.replace(/[<&>]/g, '');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}"><defs><linearGradient id="g" x2="1" y2="1"><stop stop-color="${color}"/><stop offset="1" stop-color="#111"/></linearGradient></defs>
    <rect width="${width}" height="${height}" fill="url(#g)"/><circle cx="${width * 0.72}" cy="${height * 0.3}" r="${height * 0.22}" fill="#fff2"/>
    <text x="${width / 2}" y="${height * 0.82}" font-family="Georgia" font-size="${width / 12}" fill="#fff" text-anchor="middle">${words}</text></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

export function createSampleTmdb() {
  const names = new Map(); // id -> the name it was found under
  const idOf = (name, kind) => {
    const id = [...name].reduce((n, c) => (n * 31 + c.codePointAt(0)) % 900000, kind === KIND.MOVIE ? 1 : 2) + 1;
    names.set(id, name);
    return id;
  };
  const candidate = (name, kind) => {
    const tmdbId = idOf(name, kind);
    return { tmdbId, kind, title: name, originalTitle: null, year: 2000 + (tmdbId % 25), poster: drawing(name, 200, 300, tmdbId), overview: `Sample details for ${name}.` };
  };
  return {
    async search(query, kind) {
      if (query.toLowerCase().includes(NOTHING)) return [];
      return [KIND.MOVIE, KIND.SHOW].filter((k) => !kind || k === kind).map((k) => candidate(query, k));
    },
    async details(tmdbId, kind) {
      const name = names.get(tmdbId);
      if (!name) return null;
      return {
        tmdbId, language: 'English', genres: ['Drama', 'Mystery'], actors: ['Sample Actor', 'Another Actor'], releaseYear: 2000 + (tmdbId % 25),
        runtime: kind === KIND.MOVIE ? 118 : 45, seasonCount: kind === KIND.SHOW ? 3 : null, episodeCount: kind === KIND.SHOW ? 24 : null,
        originalTitle: null, description: `Sample details for ${name} from the local test lookup.`,
        posterUrl: drawing(name, 400, 600, tmdbId), backdropUrl: drawing(name, 1280, 720, tmdbId + 3), score: 7.4, imdbId: `tt${tmdbId}`,
      };
    },
    async pictures(tmdbId) {
      const name = names.get(tmdbId) ?? '';
      return { posters: [1, 2, 3].map((n) => drawing(name, 400, 600, tmdbId + n)), backdrops: [4, 5].map((n) => drawing(name, 1280, 720, tmdbId + n)) };
    },
  };
}
