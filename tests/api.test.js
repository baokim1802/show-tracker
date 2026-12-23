import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createClient } from '../app/supa.js';
import { KEY_HEADER, KIND, LOOKUP, SCORES, STATUS, lookupPatch, scoresPatch, sha256Hex, splitPart, titleCase } from '../supabase/functions/_shared/rules.js';
import { createDb } from '../supabase/functions/show-api/db.js';
import { createHandler } from '../supabase/functions/show-api/handler.js';
import { OmdbError, createOmdb } from '../supabase/functions/show-api/omdb.js';
import { TmdbError, bestMatch, createTmdb } from '../supabase/functions/show-api/tmdb.js';
import { PEOPLE, PUBLISHABLE_KEY, SECRET_KEY, memoryStorage, startSupabase } from './local-supabase.js';
import { SAMPLE_SCORES, createSampleOmdb } from './sample-omdb.js';
import { createSampleTmdb } from './sample-tmdb.js';

const KEY = 'sh_test';
const URL_OF = (supa) => `${supa.url}/functions/v1/show-api`;
let supa, me, other, tmdb, broken, omdbBroken;

async function shortcut(body, key = KEY) {
  const res = await fetch(URL_OF(supa), { method: 'POST', headers: { [KEY_HEADER]: key }, body: typeof body === 'string' ? body : JSON.stringify(body) });
  return { status: res.status, ...(await res.json()) };
}
const signIn = async (p) => { const c = createClient({ url: supa.url, publishableKey: PUBLISHABLE_KEY, storage: memoryStorage() }); await c.signIn(p.email, p.password); return c; };
const rowOf = async (title, part = null) => (await me.select('show_titles', `select=*,show_watches(*)&title=eq.${encodeURIComponent(title)}&watched_part=${part ? `eq.${part}` : 'is.null'}&order=id`))[0];
const add = (title, kind, status, day, part = null) => me.rpc('show_add', { p_user: me.user.id, p_title: title, p_kind: kind, p_status: status, p_day: day, p_part: part });
const watchesOf = (row) => row.show_watches.map((w) => [w.started_on, w.finished_on, w.dropped]);

before(async () => {
  supa = await startSupabase();
  const sample = createSampleTmdb();
  // The sample answers, unless a test makes The Movie Database fail.
  tmdb = Object.fromEntries(Object.entries(sample).map(([name, ask]) => [name, (...args) => { if (broken) throw new TmdbError('The Movie Database did not answer. Please try again.'); return ask(...args); }]));
  // The sample scores, unless a test makes the Open Movie Database fail.
  const sampleOmdb = createSampleOmdb();
  const omdb = { scores: (imdbId) => { if (omdbBroken) throw new OmdbError('The Open Movie Database did not answer. Please try again.'); return sampleOmdb.scores(imdbId); } };
  supa.setHandler(createHandler({ db: createDb({ url: supa.url, secretKey: SECRET_KEY, fetchUrl: fetch }), tmdb, omdb }));
  [me, other] = await Promise.all(PEOPLE.map(signIn));
  await me.insert('show_api_keys', { name: 'iPhone', key_hash: await sha256Hex(KEY), timezone: 'Asia/Ho_Chi_Minh' });
});
after(() => supa?.stop());

test('a shortcut adds a show, then moves it along', async () => {
  const added = await shortcut({ title: ' the good place ', status: 'To Watch', type: 'show' });
  assert.deepEqual([added.result, added.title, added.kind], ['added', 'The Good Place', 'TV show']);
  assert.equal((await rowOf('The Good Place')).status, STATUS.WATCHLIST);
  const moved = await shortcut({ title: 'the good place', status: 'watching', date: '2026-12-01' });
  assert.equal(moved.result, 'moved', 'no type is needed for a title that is in the tracker');
  assert.match(moved.message, /Moved "The Good Place" to Watching/);
  assert.equal((await shortcut({ title: 'The Good Place' })).result, 'unchanged', 'a title you started never goes back to the watchlist');
  await shortcut({ title: 'The Good Place', status: 'watched', date: '2026-12-10', rating: '8,5' });
  const row = await rowOf('The Good Place');
  assert.equal(row.rating, 8.5);
  assert.deepEqual(watchesOf(row), [['2026-12-01', '2026-12-10', false]]);
  await shortcut({ title: 'The Good Place', status: 'watching', date: '2026-12-15' });
  assert.equal((await rowOf('The Good Place')).show_watches.length, 2, 'watching it again keeps the first dates');
});

test('a new title is looked up: details are filled in and the type is found', async () => {
  const added = await shortcut({ title: 'Paddington', status: 'watched', date: '2026-12-02' });
  assert.equal(added.kind, 'Movie', 'the first match decides between movie and show');
  const row = await rowOf('Paddington');
  assert.deepEqual([row.kind, row.lookup_status, row.runtime, row.language], [KIND.MOVIE, LOOKUP.DONE, 118, 'English']);
  assert.ok(row.poster_url && row.backdrop_url && row.tmdb_id);
  assert.deepEqual(watchesOf(row), [[null, '2026-12-02', false]]);
});

test('seasons after the name make a separate entry', async () => {
  await shortcut({ title: 'Squid Game (S1-2)', status: 'watched', type: 'show', date: '2026-01-12' });
  await shortcut({ title: 'squid game (s3)', status: 'watching', date: '2026-07-01' });
  const [first, third] = [await rowOf('Squid Game', 'S1-2'), await rowOf('Squid Game', 'S3')];
  assert.deepEqual([first.status, third.status, third.kind], [STATUS.WATCHED, STATUS.WATCHING, KIND.SHOW]);
  const listed = await shortcut({ list: 'watching' });
  assert.ok(listed.titles.includes('Squid Game (S3)'));
  const done = await shortcut({ title: 'Squid Game (S3)', status: 'watched', date: '2026-07-03' });
  assert.match(done.message, /Moved "Squid Game \(S3\)" to Watched/);
  assert.equal((await rowOf('Squid Game', 'S1-2')).show_watches.length, 1);
});

test('a shortcut says what is wrong', async () => {
  assert.equal((await shortcut({ title: 'X' }, 'sh_wrong')).status, 401);
  assert.equal((await shortcut('not json')).status, 400);
  assert.match((await shortcut({ title: '' })).message, /Send a title/);
  assert.match((await shortcut({ title: 'X', status: 'maybe', type: 'movie' })).message, /status "maybe"/);
  assert.match((await shortcut({ title: 'X', type: 'book' })).message, /type "book"/);
  assert.match((await shortcut({ title: 'X', type: 'movie', rating: '11' })).message, /0 to 10/);
  assert.match((await shortcut({ title: 'X', type: 'movie', date: '2026-02-30' })).message, /2026-12-18/);
  assert.match((await shortcut({ title: 'Nothing here' })).message, /movie or a show/);
  assert.equal(await rowOf('X'), undefined);
  await shortcut({ title: 'Early', type: 'show', status: 'watching', date: '2026-05-10' });
  assert.match((await shortcut({ title: 'Early', status: 'watched', date: '2026-05-01' })).message, /before the first day/);
});

test('a title is still added when The Movie Database fails', async () => {
  broken = true;
  const added = await shortcut({ title: 'Offline Movie', type: 'movie', status: 'watched' });
  broken = false;
  assert.equal(added.result, 'added');
  assert.equal((await rowOf('Offline Movie')).lookup_status, LOOKUP.NONE);
});

test('the website searches, fills in a title and keeps what you typed', async () => {
  const { results } = await me.invoke('show-api', { search: 'Dark' });
  assert.deepEqual(results.map((r) => r.kind), [KIND.MOVIE, KIND.SHOW]);
  assert.deepEqual((await me.invoke('show-api', { search: 'Dark', kind: 'show' })).results.map((r) => r.kind), [KIND.SHOW]);

  const { id } = await add('Dark', KIND.SHOW, STATUS.WATCHLIST, '2026-12-01');
  await me.update('show_titles', `id=eq.${id}`, { genres: ['My own genre'], language: 'German' });
  assert.equal((await me.invoke('show-api', { titleId: id })).status, LOOKUP.DONE);
  let row = await rowOf('Dark');
  assert.deepEqual([row.genres, row.language, row.season_count], [['My own genre'], 'German', 3], 'only empty details are filled in');

  const [, show] = (await me.invoke('show-api', { search: 'Another Dark' })).results;
  await me.invoke('show-api', { titleId: id, tmdbId: show.tmdbId });
  row = await rowOf('Dark');
  assert.deepEqual([row.genres, row.language, row.tmdb_id, row.title], [['Drama', 'Mystery'], 'English', show.tmdbId, 'Dark'], 'another entry replaces the details, never the title');
  assert.match(row.description, /Another Dark/);

  const pictures = await me.invoke('show-api', { titleId: id, pictures: true });
  assert.deepEqual([pictures.posters.length, pictures.backdrops.length], [3, 2]);
});

test('a title that is not found says so, and other people cannot use yours', async () => {
  const { id } = await add('Nothing like it', KIND.MOVIE, STATUS.WATCHLIST, '2026-12-01');
  assert.equal((await me.invoke('show-api', { titleId: id })).status, LOOKUP.NOT_FOUND);
  assert.equal((await rowOf('Nothing like it')).lookup_status, LOOKUP.NOT_FOUND);
  await assert.rejects(me.invoke('show-api', { titleId: id, pictures: true }), /Find the details/);
  await assert.rejects(other.invoke('show-api', { titleId: id }), /not in your tracker/);
  assert.deepEqual(await other.select('show_titles', 'select=id&order=id'), []);
  broken = true;
  await assert.rejects(me.invoke('show-api', { search: 'Dark' }), /did not answer/);
  broken = false;
});

test('without a key for The Movie Database the website is told so', async () => {
  const handle = createHandler({ db: createDb({ url: supa.url, secretKey: SECRET_KEY, fetchUrl: fetch }), tmdb: null });
  const session = memoryStorage();
  const client = createClient({ url: supa.url, publishableKey: PUBLISHABLE_KEY, storage: session });
  await client.signIn(PEOPLE[0].email, PEOPLE[0].password);
  const res = await handle(new Request('http://x', { method: 'POST', headers: { authorization: `Bearer ${session.load().access_token}` }, body: JSON.stringify({ search: 'Dark' }) }));
  assert.equal(res.status, 503);
  assert.match((await res.json()).message, /TMDB_API_TOKEN/);
  const added = await handle(new Request('http://x', { method: 'POST', headers: { [KEY_HEADER]: KEY }, body: JSON.stringify({ title: 'No Lookup', type: 'movie' }) }));
  assert.equal((await added.json()).result, 'added', 'shortcuts still add titles');
});

const scoresOf = (row) => [row.imdb_score, row.rotten_score, row.metacritic_score, row.scores_status];
const SAMPLE_ROW = [SAMPLE_SCORES.imdb, SAMPLE_SCORES.rottenTomatoes, SAMPLE_SCORES.metacritic, SCORES.DONE];
const NOT_ASKED = [null, null, null, SCORES.NONE];

test('a title gets its scores on other sites, at once or later', async () => {
  const { id } = await add('Scored', KIND.MOVIE, STATUS.WATCHLIST, '2026-12-01');
  await assert.rejects(me.invoke('show-api', { titleId: id, scores: true }), /Find the details/);
  await me.invoke('show-api', { titleId: id });
  let row = await rowOf('Scored');
  assert.equal(row.imdb_id, `tt${row.tmdb_id}`);
  assert.deepEqual(scoresOf(row), SAMPLE_ROW);

  const later = await add('Scored Later', KIND.MOVIE, STATUS.WATCHLIST, '2026-12-01');
  omdbBroken = true;
  assert.equal((await me.invoke('show-api', { titleId: later.id })).status, LOOKUP.DONE, 'the details are filled in without the scores');
  assert.deepEqual(scoresOf(await rowOf('Scored Later')), NOT_ASKED);
  await assert.rejects(me.invoke('show-api', { titleId: later.id, scores: true }), /did not answer/);
  omdbBroken = false;
  assert.equal((await me.invoke('show-api', { titleId: later.id, scores: true })).status, LOOKUP.DONE);
  assert.deepEqual(scoresOf(await rowOf('Scored Later')), SAMPLE_ROW);
  await assert.rejects(other.invoke('show-api', { titleId: later.id, scores: true }), /not in your tracker/);
});

test('without a key for the Open Movie Database titles are filled in without scores', async () => {
  const handle = createHandler({ db: createDb({ url: supa.url, secretKey: SECRET_KEY, fetchUrl: fetch }), tmdb, omdb: null });
  const session = memoryStorage();
  const client = createClient({ url: supa.url, publishableKey: PUBLISHABLE_KEY, storage: session });
  await client.signIn(PEOPLE[0].email, PEOPLE[0].password);
  const ask = (body) => handle(new Request('http://x', { method: 'POST', headers: { authorization: `Bearer ${session.load().access_token}` }, body: JSON.stringify(body) }));
  const { id } = await add('No Scores', KIND.MOVIE, STATUS.WATCHLIST, '2026-12-01');
  assert.equal((await (await ask({ titleId: id })).json()).status, LOOKUP.DONE);
  const row = await rowOf('No Scores');
  assert.ok(row.imdb_id && row.poster_url);
  assert.deepEqual(scoresOf(row), NOT_ASKED);
  const res = await ask({ titleId: id, scores: true });
  assert.equal(res.status, 503);
  assert.match((await res.json()).message, /OMDB_API_KEY/);
});

test('answers of the Open Movie Database are read as numbers', async () => {
  const asked = [];
  const answers = {
    tt1: { Title: 'Up', Ratings: [{ Source: 'Internet Movie Database', Value: '8.3/10' }, { Source: 'Rotten Tomatoes', Value: '98%' }, { Source: 'Metacritic', Value: '88/100' }], Metascore: '88', imdbRating: '8.3', Response: 'True' },
    tt2: { Title: 'Little Known', Ratings: [{ Source: 'Internet Movie Database', Value: '6.1/10' }], Metascore: 'N/A', imdbRating: '6.1', Response: 'True' },
    tt3: { Title: 'Not Rated', Ratings: [], Metascore: 'N/A', imdbRating: 'N/A', Response: 'True' },
  };
  const fetchUrl = async (url) => {
    asked.push(url);
    const id = new URL(url).searchParams.get('i');
    if (id === 'tt401') return Response.json({ Response: 'False', Error: 'Invalid API key!' }, { status: 401 });
    if (id === 'tt500') return new Response('down', { status: 500 });
    return Response.json(answers[id] ?? { Response: 'False', Error: 'Incorrect IMDb ID.' });
  };
  const real = createOmdb({ key: 'abc', fetchUrl });
  assert.deepEqual(await real.scores('tt1'), { imdb: 8.3, rottenTomatoes: 98, metacritic: 88 });
  assert.equal(asked[0], 'https://www.omdbapi.com/?i=tt1&apikey=abc');
  assert.deepEqual(await real.scores('tt2'), { imdb: 6.1, rottenTomatoes: null, metacritic: null });
  assert.deepEqual(await real.scores('tt3'), { imdb: null, rottenTomatoes: null, metacritic: null });
  assert.deepEqual(await real.scores('tt9'), { imdb: null, rottenTomatoes: null, metacritic: null }, 'a title it does not have');
  await assert.rejects(real.scores('tt401'), (err) => err instanceof OmdbError && /Invalid API key!.*OMDB_API_KEY/.test(err.message));
  await assert.rejects(real.scores('tt500'), /error \(500\)/);
  await assert.rejects(createOmdb({ key: 'abc', fetchUrl: async () => { throw new Error('no network'); } }).scores('tt1'), /did not answer/);

  assert.deepEqual(scoresPatch({ imdb: 8.3, rottenTomatoes: null, metacritic: 88 }), { scores_status: SCORES.DONE, imdb_score: 8.3, rotten_score: null, metacritic_score: 88 });
  assert.deepEqual(scoresPatch({}), { scores_status: SCORES.DONE, imdb_score: null, rotten_score: null, metacritic_score: null });
  assert.deepEqual(scoresPatch(null), { scores_status: SCORES.NONE, imdb_score: null, rotten_score: null, metacritic_score: null });
});

test('statuses keep the dates in step', async () => {
  const { id } = await add('Steps', KIND.SHOW, STATUS.WATCHING, '2026-03-01');
  await me.rpc('show_set_status', { p_title: id, p_status: STATUS.STOPPED, p_day: '2026-03-05' });
  assert.deepEqual(watchesOf(await rowOf('Steps')), [['2026-03-01', '2026-03-05', true]]);
  const [watch] = (await rowOf('Steps')).show_watches;
  await me.rpc('show_save_watch', { p_watch: watch.id, p_title: id, p_started: '2026-03-01', p_finished: null, p_dropped: false });
  assert.equal((await rowOf('Steps')).status, STATUS.WATCHING, 'an open watch means you are watching');
  await me.rpc('show_save_watch', { p_watch: watch.id, p_title: id, p_started: '2026-03-01', p_finished: '2026-03-09', p_dropped: false });
  assert.equal((await rowOf('Steps')).status, STATUS.WATCHED);
  await me.rpc('show_save_watch', { p_watch: null, p_title: id, p_started: '2026-06-01', p_finished: '2026-06-02', p_dropped: true });
  assert.equal((await rowOf('Steps')).status, STATUS.STOPPED, 'the newest watch decides');
  await me.rpc('show_set_status', { p_title: id, p_status: STATUS.WATCHING, p_day: '2026-07-01' });
  await me.rpc('show_set_status', { p_title: id, p_status: STATUS.WATCHLIST, p_day: '2026-07-02' });
  assert.equal((await rowOf('Steps')).show_watches.length, 2, 'the watchlist removes only the open watch');
  await assert.rejects(me.rpc('show_save_watch', { p_watch: null, p_title: id, p_started: '2026-08-01', p_finished: null, p_dropped: true }));
  await assert.rejects(other.rpc('show_set_status', { p_title: id, p_status: STATUS.WATCHED, p_day: '2026-07-02' }), /not in your tracker/);
});

test('favorites are marked and unmarked together', async () => {
  const [a, b] = [await add('Favorite A', KIND.MOVIE, STATUS.WATCHLIST, '2026-01-01'), await add('Favorite B', KIND.SHOW, STATUS.WATCHLIST, '2026-01-01')];
  const marked = async () => [(await rowOf('Favorite A')).favorite, (await rowOf('Favorite B')).favorite];
  assert.deepEqual(await marked(), [false, false]);
  await me.rpc('show_set_favorites', { p_with: [a.id, b.id], p_without: [] });
  assert.deepEqual(await marked(), [true, true]);
  await me.rpc('show_set_favorites', { p_with: [], p_without: [a.id] });
  assert.deepEqual(await marked(), [false, true]);
  await other.rpc('show_set_favorites', { p_with: [a.id], p_without: [b.id] });
  assert.deepEqual(await marked(), [false, true], 'another person changes nothing');
});

test('lists take and lose titles together', async () => {
  const [a, b] = [await add('List A', KIND.MOVIE, STATUS.WATCHLIST, '2026-01-01'), await add('List B', KIND.MOVIE, STATUS.WATCHLIST, '2026-01-01')];
  const greats = await me.insert('show_lists', { name: 'Greats' });
  const hearts = await me.insert('show_lists', { name: '❤️' });
  const on = async (list) => (await me.select('show_list_titles', `select=title_id&list_id=eq.${list.id}&order=title_id`)).map((r) => r.title_id).sort();
  await me.rpc('show_set_list', { p_list: greats.id, p_titles: [a.id, b.id] });
  assert.deepEqual(await on(greats), [a.id, b.id].sort());
  await me.rpc('show_set_list', { p_list: greats.id, p_titles: [b.id] });
  assert.deepEqual(await on(greats), [b.id]);
  await me.rpc('show_set_title_lists', { p_title: a.id, p_lists: [greats.id, hearts.id] });
  assert.deepEqual([await on(greats), await on(hearts)], [[a.id, b.id].sort(), [a.id]]);
  await me.rpc('show_set_title_lists', { p_title: a.id, p_lists: [] });
  assert.deepEqual([await on(greats), await on(hearts)], [[b.id], []]);
  await assert.rejects(other.rpc('show_set_list', { p_list: greats.id, p_titles: [] }), /not in your tracker/);
  await me.remove('show_lists', `id=eq.${greats.id}`);
  assert.equal((await rowOf('List B')).title, 'List B', 'deleting a list keeps its titles');
});

test('names are split and capitalized', () => {
  assert.deepEqual(splitPart('The Umbrella Academy (S1-4)'), { title: 'The Umbrella Academy', part: 'S1-4' });
  assert.deepEqual(splitPart('Now You See Me (1-2)'), { title: 'Now You See Me', part: '1-2' });
  assert.deepEqual(splitPart('Harry Potter 1-8 '), { title: 'Harry Potter', part: '1-8' });
  assert.deepEqual(splitPart('Survivor (s28 - 16)'), { title: 'Survivor', part: 'S28-16' });
  for (const whole of ['Moana 2', 'Squid Game 3', 'Reply 1997', 'Physical: 100', 'Gia Đình Haha [Chặng Đặc Biệt]', '(S1)', '1-2']) assert.deepEqual(splitPart(whole), { title: whole, part: null });
  assert.equal(titleCase('the lord of the rings'), 'The Lord of the Rings');
  assert.equal(titleCase('vĩnh dạ tinh hà'), 'Vĩnh Dạ Tinh Hà');
});

test('a lookup fills what is empty, and replaces only when asked', () => {
  const row = { language: 'Korean', genres: [], actors: ['Me'], release_year: null, runtime: null, season_count: null, episode_count: null, original_title: null, description: '', poster_url: null, backdrop_url: null };
  const found = { tmdbId: 5, score: 8.1, imdbId: 'tt5', language: 'English', genres: ['Drama'], actors: ['A'], releaseYear: 2020, runtime: null, seasonCount: 2, episodeCount: null, originalTitle: null, description: 'About', posterUrl: 'p', backdropUrl: null };
  assert.deepEqual(lookupPatch(row, found), { genres: ['Drama'], release_year: 2020, season_count: 2, description: 'About', poster_url: 'p', tmdb_id: 5, tmdb_score: 8.1, imdb_id: 'tt5' });
  const replaced = lookupPatch(row, found, true);
  assert.deepEqual([replaced.language, replaced.actors, replaced.backdrop_url], ['English', ['A'], null]);
});

test('answers of The Movie Database are read the same for movies and shows', async () => {
  const asked = [];
  const answers = {
    '/3/search/multi': { results: [{ media_type: 'person', id: 1, name: 'Someone' }, { media_type: 'tv', id: 2, name: 'Love Game', original_name: '永夜星河', first_air_date: '2024-11-01', poster_path: '/p.jpg', overview: '' }, { media_type: 'movie', id: 3, title: 'Up', original_title: 'Up', release_date: '2009-05-28', poster_path: null, overview: 'A house flies.' }] },
    '/3/tv/2': { id: 2, external_ids: { imdb_id: 'tt2' }, name: 'Love Game', original_name: '永夜星河', original_language: 'zh', overview: 'Story', genres: [{ id: 1, name: 'Sci-Fi & Fantasy' }, { id: 2, name: 'Reality' }], episode_run_time: [45], number_of_seasons: 1, number_of_episodes: 32, first_air_date: '2024-11-01', poster_path: '/p.jpg', backdrop_path: '/b.jpg', vote_average: 8.26, vote_count: 9, credits: { cast: [{ name: 'A' }, { name: 'B' }] } },
    '/3/movie/3': { id: 3, imdb_id: 'tt3', title: 'Up', original_title: 'Up', original_language: 'en', overview: '', genres: [{ id: 3, name: 'Science Fiction' }], runtime: 96, release_date: '2009-05-28', poster_path: null, backdrop_path: null, vote_average: 0, vote_count: 0 },
    '/3/tv/2/images': { posters: [{ file_path: '/1.jpg' }], backdrops: [] },
  };
  const fetchUrl = async (url, options) => {
    asked.push([url, options.headers.Authorization]);
    const path = new URL(url).pathname;
    if (path === '/3/movie/401') return new Response('{}', { status: 401 });
    return answers[path] ? Response.json(answers[path]) : new Response('{}', { status: 404 });
  };
  const real = createTmdb({ token: 'abc', fetchUrl });
  const found = await real.search('love game');
  assert.deepEqual(found.map((r) => [r.tmdbId, r.kind, r.title, r.originalTitle, r.year, r.poster]), [[2, KIND.SHOW, 'Love Game', '永夜星河', 2024, 'https://image.tmdb.org/t/p/w185/p.jpg'], [3, KIND.MOVIE, 'Up', null, 2009, null]]);
  assert.deepEqual(asked[0], ['https://api.themoviedb.org/3/search/multi?query=love+game&include_adult=false', 'Bearer abc']);
  const show = await real.details(2, KIND.SHOW);
  assert.deepEqual([show.language, show.genres, show.actors, show.runtime, show.seasonCount, show.episodeCount, show.originalTitle, show.score, show.releaseYear], ['Chinese', ['Sci-Fi', 'Fantasy', 'Reality TV'], ['A', 'B'], 45, 1, 32, '永夜星河', 8.3, 2024]);
  assert.deepEqual([show.posterUrl, show.backdropUrl], ['https://image.tmdb.org/t/p/w500/p.jpg', 'https://image.tmdb.org/t/p/w1280/b.jpg']);
  assert.match(asked.at(-1)[0], /\/3\/tv\/2\?append_to_response=credits%2Cexternal_ids$/);
  assert.equal(show.imdbId, 'tt2');
  const movie = await real.details(3, KIND.MOVIE);
  assert.deepEqual([movie.language, movie.genres, movie.actors, movie.runtime, movie.seasonCount, movie.originalTitle, movie.score, movie.description, movie.posterUrl], ['English', ['Sci-Fi'], [], 96, null, null, null, null, null]);
  assert.equal(movie.imdbId, 'tt3');
  assert.equal(await real.details(99, KIND.MOVIE), null);
  assert.deepEqual(await real.pictures(2, KIND.SHOW), { posters: ['https://image.tmdb.org/t/p/w500/1.jpg'], backdrops: [] });
  await assert.rejects(real.details(401, KIND.MOVIE), (err) => err instanceof TmdbError && /TMDB_API_TOKEN/.test(err.message));
  await assert.rejects(createTmdb({ token: 'abc', fetchUrl: async () => { throw new Error('no network'); } }).search('x'), /did not answer/);

  const list = [{ title: 'The Host', year: 2006, originalTitle: '괴물' }, { title: 'Hosts', year: 2013 }, { title: 'The Host', year: 2013 }];
  assert.equal(bestMatch(list, 'the host', 2013), list[2]);
  assert.equal(bestMatch(list, 'The Host', null), list[0]);
  assert.equal(bestMatch(list, '괴물', null), list[0]);
  assert.equal(bestMatch(list, 'Something else', 2013), list[1]);
  assert.equal(bestMatch([], 'x', null), null);
});
