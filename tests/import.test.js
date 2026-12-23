import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { readNotionExport } from '../app/notion-import.js';
import { daysBetween, finishedWatches, lastFinished, lastSeen, median, ofKind, tally, timesWatched, watchesInYear, yearsOf } from '../app/stats.js';
import { createClient } from '../app/supa.js';
import { KIND, STATUS } from '../supabase/functions/_shared/rules.js';
import { PEOPLE, PUBLISHABLE_KEY, memoryStorage, startSupabase } from './local-supabase.js';

const nothing = () => ({ lists: new Map(), titles: new Map() });
const id = (n) => String(n).padStart(32, '0');
const ROOT = 'Movies & Shows Tracker';
const page = (path, n, text) => ({ name: `${ROOT}/${path} ${id(n)}.md`, bytes: async () => new TextEncoder().encode(text) });
const link = (folder, name, n) => `${name} (../${folder}/${encodeURIComponent(name)}%20${id(n)}.md)`;

const SAMPLE = [
  page('Movies TV Series/The Umbrella Academy (S1-4)', 1, `# The Umbrella Academy (S1-4)\n\nType: TV Shows\nStatus: Watched\nDate Watched: September 9, 2024 → September 26, 2024\nGenres: ${link('Genres', 'Action', 60)}, ${link('Genres', 'Sci-Fi', 61)}\nIMDB Rating: 7.8\nRating: 9\nLanguage: English\nStreaming on: ${link('Streaming Service', 'Netflix', 70)}\nNumber of Seasons/Movies: 4\nCollections: ${link('Collections', 'All Time Greats', 20)}\nStars: ⭐⭐⭐⭐✩\n\nLoved it: so good\n![a.jpg](Anh%20Trai/a.jpg)\n![gone.jpg](Anh%20Trai/gone.jpg)`),
  page('Movies TV Series/The Host', 2, '# The Host \n\nType: Movie\nStatus: Watched\nDate Watched: September 29, 2024\nRating: 6.5\nRelease Year: 2013'),
  page('Movies TV Series/Sherlock', 3, `# Sherlock\n\nType: TV Shows\nStatus: Watching\nDate Watched: February 3, 2026\nCollections: ${link('Collections', 'All Time Greats', 20)}`),
  page('Movies TV Series/Love Island (S3)', 4, "# Love Island (S3)\n\nType: TV Shows\nStatus: Didn't finish\nDate Watched: October 20, 2024 → October 22, 2024\nRating: 1"),
  page('Movies TV Series/Captain', 5, "# Captain\n\nType: Movie\nStatus: Didn't finish\nDate Watched: May 31, 2025"),
  page('Movies TV Series/Haha', 6, '# Gia Đình Haha [Chặng Đặc Biệt]\n\nType: TV Shows\nStatus: Watching'),
  page('Movies TV Series/Undated', 7, '# Undated\n\nType: Movie\nStatus: Watched'),
  { name: `${ROOT}/Movies TV Series/Anh Trai/a.jpg`, bytes: async () => new Uint8Array(1) },
  page('Collections/All Time Greats', 20, '# All Time Greats\n\nMovies Count: 2'),
  page('Collections/❤️', 21, '# ❤️'),
  page('Genres/Action', 60, '# Action'),
  page('Streaming Service/Netflix', 70, '# Netflix'),
];

test('reads every part of an export', async () => {
  const { data, photos, skipped, warnings } = await readNotionExport(SAMPLE, nothing());
  const row = (title) => data.titles.find((t) => t.title === title);
  const watch = (title) => { const w = data.watches.find((x) => x.title_id === row(title).id); return w && [w.started_on, w.finished_on, w.dropped]; };
  assert.equal(skipped, 0);
  assert.deepEqual(data.lists.map((l) => l.name), ['All Time Greats', '❤️']);
  const umbrella = row('The Umbrella Academy');
  assert.deepEqual([umbrella.watched_part, umbrella.kind, umbrella.status, umbrella.rating, umbrella.language, umbrella.service, umbrella.genres, umbrella.notes],
    ['S1-4', KIND.SHOW, STATUS.WATCHED, 9, 'English', 'Netflix', ['Action', 'Sci-Fi'], 'Loved it: so good']);
  assert.deepEqual(watch('The Umbrella Academy'), ['2024-09-09', '2024-09-26', false]);
  assert.deepEqual([row('The Host').kind, row('The Host').release_year, row('The Host').watched_part], [KIND.MOVIE, 2013, null]);
  assert.deepEqual(watch('The Host'), [null, '2024-09-29', false]);
  assert.deepEqual(watch('Sherlock'), ['2026-02-03', null, false]);
  assert.deepEqual([row('Love Island').status, watch('Love Island')], [STATUS.STOPPED, ['2024-10-20', '2024-10-22', true]]);
  assert.deepEqual(watch('Captain'), ['2025-05-31', '2025-05-31', true]);
  assert.equal(watch('Gia Đình Haha [Chặng Đặc Biệt]'), undefined);
  assert.deepEqual(data.list_titles.map((x) => [data.lists.find((l) => l.id === x.list_id).name, data.titles.find((t) => t.id === x.title_id).title]).sort(), [['All Time Greats', 'Sherlock'], ['All Time Greats', 'The Umbrella Academy']]);
  assert.deepEqual(photos.map((p) => [p.title, p.file.name]), [[umbrella.id, `${ROOT}/Movies TV Series/Anh Trai/a.jpg`]]);
  assert.deepEqual(warnings.map((w) => w.slice(0, 24)), ['A picture in "The Umbrel', '"Undated" is watched but']);
});

test('a second import only adds what is new, and a strange page stops it', async () => {
  const first = await readNotionExport(SAMPLE, nothing());
  const known = { lists: new Map(first.data.lists.map((l) => [l.notion_id, l.id])), titles: new Map(first.data.titles.slice(1).map((t) => [t.notion_id, t.id])) };
  const second = await readNotionExport(SAMPLE, known);
  assert.deepEqual([second.data.titles.length, second.data.lists.length, second.skipped], [1, 0, 8]);
  assert.deepEqual(second.data.list_titles.map((x) => x.list_id), [first.data.lists[0].id], 'a new title joins the list that was imported before');
  await assert.rejects(readNotionExport([page('Movies TV Series/Odd', 9, '# Odd\n\nType: Movie\nStatus: Paused')], nothing()), /status I don't know: Paused/);
  await assert.rejects(readNotionExport([page('Movies TV Series/Odd', 9, '# Odd\n\nType: Play\nStatus: Watched')], nothing()), /type I don't know: Play/);
  await assert.rejects(readNotionExport([page('Movies TV Series/Odd', 9, '# Odd\n\nType: Movie\nStatus: Watched\nDate Watched: someday')], nothing()), /can't read the date/);
  await assert.rejects(readNotionExport([page('Other/Thing', 9, '# Thing')], nothing()), /no movies or shows/);
});

test('counts are worked out from the watches', () => {
  const w = (started_on, finished_on, dropped = false) => ({ started_on, finished_on, dropped });
  const newestFirst = (list) => list.toSorted((x, y) => (y.finished_on ?? '9999').localeCompare(x.finished_on ?? '9999'));
  const titles = [
    { title: 'Twice', kind: KIND.MOVIE, watches: newestFirst([w(null, '2025-01-05'), w('2026-03-01', '2026-03-01')]) },
    { title: 'Show', kind: KIND.SHOW, watches: newestFirst([w('2026-02-01', '2026-02-10')]) },
    { title: 'Stopped', kind: KIND.SHOW, watches: newestFirst([w('2026-04-01', '2026-04-03', true)]) },
    { title: 'Open', kind: KIND.SHOW, watches: newestFirst([w('2026-05-01', null), w('2024-01-01', '2024-01-02')]) },
  ];
  const finished = finishedWatches(titles);
  assert.deepEqual(finished.map(({ title, watch }) => [title.title, watch.finished_on]), [['Twice', '2026-03-01'], ['Show', '2026-02-10'], ['Twice', '2025-01-05'], ['Open', '2024-01-02']]);
  assert.deepEqual(yearsOf(finished), [2026, 2025, 2024]);
  assert.equal(watchesInYear(finished, 2026).length, 2);
  assert.equal(ofKind(finished, KIND.MOVIE).length, 2);
  assert.deepEqual(titles.map(timesWatched), [2, 1, 0, 1]);
  assert.deepEqual(titles.map(lastFinished), ['2026-03-01', '2026-02-10', '', '2024-01-02']);
  assert.deepEqual(titles.map(lastSeen), ['2026-03-01', '2026-02-10', '2026-04-03', '2026-05-01']);
  assert.equal(daysBetween('2026-02-01', '2026-02-10'), 10);
  assert.deepEqual([median([5, 1, 100]), median([1, 3]), median([])], [5, 2, null]);
  assert.deepEqual(tally(['a', 'b', 'a']), [['a', 2], ['b', 1]]);
});

let supa, me;
before(async () => {
  supa = await startSupabase();
  me = createClient({ url: supa.url, publishableKey: PUBLISHABLE_KEY, storage: memoryStorage() });
  await me.signIn(PEOPLE[0].email, PEOPLE[0].password);
});
after(() => supa?.stop());

test('an import is saved whole, or not at all', async () => {
  const { data } = await readNotionExport(SAMPLE, nothing());
  await me.rpc('show_import', { p_data: data });
  const titles = await me.select('show_titles', 'select=title,user_id,lookup_status&order=id');
  assert.equal(titles.length, 7);
  assert.ok(titles.every((t) => t.user_id === me.user.id));
  assert.equal((await me.select('show_watches', 'select=id&order=id')).length, 5);
  assert.equal((await me.select('show_list_titles', 'select=list_id&order=list_id,title_id')).length, 2);
  await assert.rejects(me.rpc('show_import', { p_data: data }), 'the same pages twice break the rule of one row per Notion page');
  const broken = await readNotionExport([page('Movies TV Series/New', 30, '# New\n\nType: Movie\nStatus: Watched\nRating: 99')], nothing());
  await assert.rejects(me.rpc('show_import', { p_data: broken.data }));
  assert.equal((await me.select('show_titles', 'select=id&order=id')).length, 7);
});
