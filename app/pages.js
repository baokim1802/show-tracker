// The pages. Each one returns its HTML from the tracker in memory; app.js handles the taps.
import { bars, stackedColumns } from './charts.js';
import { favoritesTitle, state, titleById, watching } from './data.js';
import { KIND, KIND_LABEL, LOOKUP, MAX_RATING, STATUS, fullTitle } from './rules.js';
import { MONTHS_IN_YEAR, average, daysBetween, finishedWatches, lastSeen, median, monthOf, ofKind, tally, today, watchesInYear, yearOf, yearsOf } from './stats.js';
import { FAVORITE_HEART, STATUSES, arrow, card, chips, empty, esc, line, link, monthName, picture, plain, plural, poster, showDay, siteScores, stars, titleLink, whenWatched } from './ui.js';

const TOP_RATING = 9; // a title with this rating or more is top rated
const TOP = 5;
const ON_THE_REEL = 20; // posters on one film strip
const YEARS_ON_CHART = 8;
const MINUTES_IN_HOUR = 60;
const ALL_YEARS = 'all';
const SORT = { NEWEST: 'newest', RATING: 'rating', TITLE: 'title' };
const SHELF = { ...STATUS, TOP_RATED: 'top-rated' };
/** The colors of movies and shows on every chart. */
const KIND_SERIES = [[`${KIND_LABEL[KIND.MOVIE]}s`, 'c1'], [`${KIND_LABEL[KIND.SHOW]}s`, 'c2']];
const KINDS = [KIND.MOVIE, KIND.SHOW];

const allMonths = Array.from({ length: MONTHS_IN_YEAR }, (_, i) => i + 1);
const meanRating = (titles) => average(titles.filter((t) => t.rating !== null).map((t) => t.rating));
const back = '<button class="link back" data-do="back">Back</button>';
/** A round button that changes one part of the address, such as the status. */
const chip = (name, value, label, on) => `<button class="chip" data-do="set" data-name="${name}" data-value="${esc(value)}" aria-pressed="${on}">${esc(label)}</button>`;
const scene = (title) => (title.backdrop_url ? `<span class="scene">${picture(title.backdrop_url)}</span>` : '');
/** How long a title is: "2h 22m" for a movie, seasons and episodes for a show. */
function lengthOf(t) {
  if (t.kind === KIND.SHOW) return [t.season_count && plural(t.season_count, 'season'), t.episode_count && plural(t.episode_count, 'episode')].filter(Boolean).join(', ');
  if (!t.runtime) return '';
  const hours = Math.floor(t.runtime / MINUTES_IN_HOUR);
  return `${hours ? `${hours}h ` : ''}${t.runtime % MINUTES_IN_HOUR}m`;
}
/** Posters next to each other on a strip of film. */
const reel = (titles, label) => `<div class="reel" aria-label="${label}"><div class="frames">${titles.map((t) => titleLink(t, `${poster(t)}${t.rating === null ? '' : `<b class="grade">${t.rating}</b>`}`, 'frame')).join('')}</div></div>`;

// ---------- home ----------

/** The title you are watching, large, with a scene from it behind. */
export function nowPanel(params) {
  const titles = watching();
  if (!titles.length) {
    const waiting = state.titles.some((t) => t.status === STATUS.WATCHLIST);
    return `<section class="now none"><div class="txt"><small class="label">Now showing</small><h2>Nothing on right now</h2>
      ${waiting ? '<button class="btn primary" data-do="shuffle">Pick from my watchlist</button>' : '<button class="btn primary" data-do="add">Add a title</button>'}</div></section>`;
  }
  const i = Math.min(Number(params.get('i')) || 0, titles.length - 1);
  const t = titles[i];
  const last = titles.length - 1;
  return `<section class="now" data-swipe data-at="${i}" data-count="${titles.length}">${scene(t)}
    <div class="slide">${titleLink(t, poster(t), 'bill')}
      <div class="txt"><small class="label">Now showing</small><h2>${titleLink(t, esc(t.title))}</h2>
        <p class="meta">${line(KIND_LABEL[t.kind], t.watched_part, t.service, whenWatched(t))}</p>
        <button class="btn primary" data-do="finish" data-id="${t.id}">Mark as watched</button></div></div>
    ${last ? `<div class="turn">${arrow('i', i - 1, 'Title before', i > 0)}<small>${i + 1} of ${titles.length}</small>${arrow('i', i + 1, 'Next title', i < last, true)}</div>` : ''}</section>`;
}

function yearPanel(params, finished) {
  const thisYear = yearOf(today());
  const year = Number(params.get('y')) || thisYear;
  const watches = watchesInYear(finished, year);
  const months = allMonths.map((m) => watches.filter(({ watch }) => monthOf(watch.finished_on) === m).length);
  const top = Math.max(1, ...months);
  const mean = meanRating([...new Set(watches.map((w) => w.title))]);
  const stub = (value, label) => `<span class="stub"><b class="n">${value}</b><small>${label}</small></span>`;
  return `<section class="year-row"><div class="yr">${arrow('y', year - 1, 'Year before', year > (yearsOf(finished).at(-1) ?? thisYear))}<div><b class="n">${watches.length}</b><small>watched in ${year}</small></div>${arrow('y', year + 1, 'Year after', year < thisYear, true)}</div>
    <a class="all" href="${link('stats', { year })}" aria-label="More stats for ${year}">
      ${stub(ofKind(watches, KIND.MOVIE).length, 'movies')}${stub(ofKind(watches, KIND.SHOW).length, 'shows')}
      <span class="months"><span class="mini">${months.map((n, m) => `<i style="height:${(n / top) * 100}%" data-tip="${monthName(m + 1)}: ${n}"></i>`).join('')}</span><span class="letters">${allMonths.map((m) => `<small>${monthName(m, 'narrow')}</small>`).join('')}</span></span>
      ${stub(mean === null ? '–' : mean.toFixed(1), 'average rating')}${stub(state.titles.filter((t) => t.status === STATUS.WATCHLIST).length, 'on the watchlist')}
      <span class="stub more">More stats</span></a></section>`;
}

export function home(params) {
  if (!state.titles.length) {
    return `<div class="page">${empty('Your tracker is empty.')}<p class="center"><button class="btn primary" data-do="import-sheet">Import from Notion</button> <button class="btn" data-do="add">Add a title</button></p></div>`;
  }
  const finished = finishedWatches(state.titles);
  const latest = [...new Set(finished.map((w) => w.title))].slice(0, ON_THE_REEL);
  const next = state.titles.filter((t) => t.status === STATUS.WATCHLIST).slice(0, ON_THE_REEL);
  const row = (name, shelf, titles) => (titles.length ? `<section class="strip"><div class="top"><h2>${name}</h2><a class="under" href="${link('library', { shelf })}">Show all</a></div>${reel(titles, name)}</section>` : '');
  return `<div class="home">${nowPanel(params)}<div class="strips">${row('Just watched', STATUS.WATCHED, latest)}${row('Coming soon', STATUS.WATCHLIST, next)}</div>${yearPanel(params, finished)}</div>`;
}

// ---------- library ----------

export const newestFirst = (a, b) => lastSeen(b).localeCompare(lastSeen(a)) || b.created_at.localeCompare(a.created_at);
const SORTERS = {
  [SORT.NEWEST]: newestFirst,
  [SORT.RATING]: (a, b) => (b.rating ?? -1) - (a.rating ?? -1) || newestFirst(a, b),
  [SORT.TITLE]: (a, b) => a.title.localeCompare(b.title, 'vi'),
};
const onShelf = (t, shelf) => (shelf === SHELF.TOP_RATED ? t.rating >= TOP_RATING : t.status === shelf);
const matches = (t, q) => plain([t.title, t.original_title, t.service, ...t.actors, ...t.genres].join(' ')).includes(plain(q));
/** What each filter in the address checks. */
const FILTERS = {
  shelf: onShelf,
  q: matches,
  kind: (t, v) => t.kind === v,
  service: (t, v) => t.service === v,
  language: (t, v) => t.language === v,
  genre: (t, v) => t.genres.includes(v),
  lookup: (t, v) => t.lookup_status === v,
  year: (t, v) => t.watches.some((w) => w.finished_on && yearOf(w.finished_on) === Number(v)),
};
const SORT_LABEL = { [SORT.NEWEST]: 'Newest first', [SORT.RATING]: 'Best rated', [SORT.TITLE]: 'By title' };
/** The order when you did not choose one: Top rated starts with the best rated. */
const usualSort = (params) => (params.get('shelf') === SHELF.TOP_RATED ? SORT.RATING : SORT.NEWEST);
const libraryTitles = (params) => state.titles
  .filter((t) => Object.entries(FILTERS).every(([name, test]) => !params.get(name) || test(t, params.get(name))))
  .sort(SORTERS[params.get('sort')] ?? SORTERS[usualSort(params)]);

/** The least room one poster with its text needs in a list, in pixels. */
const CARD = { minWidth: 118, rowHeight: 240, posters: true };
/** The least room one list with its strip of film needs. */
const MARQUEE = { minWidth: 420, rowHeight: 210 };
const listPage = (top, tools = '') => `<div class="page"><div class="top">${top}<span id="pager"></span></div>${tools}<div id="results"></div></div>`;

export function library(params) {
  const shelf = params.get('shelf') ?? '';
  const shelves = [['', 'All'], ...STATUSES, [SHELF.TOP_RATED, 'Top rated']].filter(([id]) => id !== SHELF.STOPPED || state.titles.some((t) => t.status === STATUS.STOPPED));
  const filter = (name, label, values) => `<select data-filter="${name}" aria-label="${label}"><option value="">${label}</option>${values.map(([v, text]) => `<option value="${esc(v)}" ${params.get(name) === String(v) ? 'selected' : ''}>${esc(text)}</option>`).join('')}</select>`;
  const names = (key) => tally(state.titles.flatMap((t) => t[key] ?? [])).map(([v]) => [v, v]);
  return listPage(`<h1>Library</h1><input type="search" data-filter="q" placeholder="Title, actor or genre" aria-label="Search" value="${esc(params.get('q') ?? '')}">`,
    `<div class="tools">${shelves.map(([id, label]) => chip('shelf', id, label, id === shelf)).join('')}
      ${filter('kind', 'Movies and shows', KINDS.map((k) => [k, `${KIND_LABEL[k]}s`]))}${filter('service', 'Service', names('service'))}${filter('language', 'Language', names('language'))}
      ${filter('year', 'Year watched', yearsOf(finishedWatches(state.titles)).map((y) => [y, y]))}${filter('genre', 'Genre', names('genres'))}
      ${filter('sort', SORT_LABEL[usualSort(params)], Object.entries(SORT_LABEL).filter(([id]) => id !== usualSort(params)))}
      ${shelf === SHELF.WATCHLIST ? '<button class="chip" data-do="shuffle">Pick one for me</button>' : ''}</div>`);
}

// ---------- lists ----------

const score = (titles) => { const mean = meanRating(titles); return mean === null ? '' : `★ ${mean.toFixed(1)}`; };

const favorites = () => state.titles.filter((t) => t.favorite).sort(newestFirst);
const marquee = ({ name, href, titles, none, heart }) => `<section class="strip"><div class="top"><h2><a href="${href}">${heart ? FAVORITE_HEART : ''}${esc(name)}</a></h2><small>${line(plural(titles.length, 'title'), score(titles))}</small><a class="under" href="${href}">Open</a></div>
  ${titles.length ? reel(titles.slice(0, ON_THE_REEL), esc(name)) : empty(none)}</section>`;
/** Everything you rated high, then your favorites and your own lists. */
const marquees = () => [
  { name: 'Top rated', href: link('library', { shelf: SHELF.TOP_RATED }), titles: state.titles.filter((t) => t.rating >= TOP_RATING).sort(SORTERS[SORT.RATING]), none: `Titles you rate ${TOP_RATING} or more show up here.` },
  { name: favoritesTitle(), href: '#/favorites', titles: favorites(), none: 'Nothing here yet. Open it to choose titles.', heart: true },
  ...state.lists.map((l) => ({ name: l.name, href: `#/list/${l.id}`, titles: l.titles.toSorted(newestFirst), none: 'Nothing on this list yet. Open it to choose titles.' })),
];

export const favoritesPage = () => listPage(`${back}<h1>${FAVORITE_HEART}${esc(favoritesTitle())}</h1><button class="btn primary" data-do="favorites-sheet">Choose titles</button>`);
export const lists = () => listPage('<h1>Lists</h1><button class="btn primary" data-do="edit-list">New list</button>');

export function list(id) {
  const l = state.lists.find((x) => x.id === id);
  if (!l) return `<div class="page">${empty('This list is not in your tracker.')}</div>`;
  return listPage(`${back}<h1>${esc(l.name)}</h1><button class="btn primary" data-do="choose-titles" data-id="${l.id}">Choose titles</button><button class="btn" data-do="edit-list" data-id="${l.id}">Rename</button>`);
}

/** The long list on a page: its entries, how to draw one, and the least room one needs. With `firstWide` the first entry gets a row of its own on a computer. Null for pages without one. */
export function listOf({ page, id, params }) {
  if (page === 'library') return { ...CARD, look: 'cards', items: libraryTitles(params), cell: (t) => card(t), none: 'No title found.' };
  if (page === 'favorites') return { ...CARD, look: 'cards', premiere: true, items: favorites(), cell: (t) => card(t), none: 'Nothing here yet. Press "Choose titles".' };
  if (page === 'lists') return { ...MARQUEE, look: 'marquees', firstWide: true, items: marquees(), cell: marquee };
  const l = page === 'list' && state.lists.find((x) => x.id === id);
  return l ? { ...CARD, look: 'cards', items: l.titles.toSorted(newestFirst), cell: (t) => card(t), none: 'Nothing on this list yet. Press "Choose titles".' } : null;
}

// ---------- one title ----------

const dates = (w) => {
  if (!w.finished_on) return `Since ${showDay(w.started_on)}`;
  if (!w.started_on || w.started_on === w.finished_on) return showDay(w.finished_on);
  return `${showDay(w.started_on)} to ${showDay(w.finished_on)}`;
};
const daysOf = (w) => (w.started_on ? plural(daysBetween(w.started_on, w.finished_on ?? today()), 'day') : '');
const stateOf = (w) => {
  if (!w.finished_on) return 'Watching';
  return w.dropped ? 'Stopped' : 'Watched';
};
/** One watch as a cinema ticket. A tap opens its dates. */
const ticket = (t, w) => `<button class="ticket" data-do="edit-watch" data-id="${t.id}" data-watch="${w.id}"><span class="admit">${stateOf(w)}</span><span class="when"><strong>${dates(w)}</strong><small>${line(daysOf(w), t.service)}</small></span></button>`;

function lookupPanel(t) {
  const ask = (words, button) => `<p class="notice"><span>${words}</span> <button class="btn" data-do="find" data-id="${t.id}">${button}</button></p>`;
  if (t.lookup_status === LOOKUP.NOT_FOUND) return ask('The automatic lookup did not find this title. Search for it under another name:', 'Find details');
  if (t.lookup_status === LOOKUP.NONE) return ask('Find the poster, the cast and other details.', 'Find details');
  return '';
}

export function title(id) {
  const t = titleById(id);
  if (!t) return `<div class="page">${empty('This title is not in your tracker.')}</div>`;
  const facts = [
    ['Genre', chips(t.genres, (genre) => link('library', { genre }))],
    ['Cast', chips(t.actors)],
    ['Service', t.service && `<a href="${esc(link('library', { service: t.service }))}">${esc(t.service)}</a>`],
    ['Language', esc(t.language)],
    ['Original title', esc(t.original_title)],
    ['Lists', t.lists.map((l) => `<a class="chip" href="#/list/${l.id}">${esc(l.name)}</a>`).join('')],
  ].filter(([, v]) => v);
  const yours = t.rating === null ? '' : `<b class="n">${t.rating}</b>${stars(t.rating)}`;
  const elsewhere = siteScores(t).map(([site, score]) => `<small>${site} <b>${score}</b></small>`).join('');
  const others = state.titles.filter((x) => x.id !== t.id && x.kind === t.kind && plain(x.title) === plain(t.title));
  return `<article class="title">${scene(t)}
    <div class="head">${back}<div class="side">${poster(t)}<button class="btn" data-do="poster" data-id="${t.id}">Change poster</button></div>
      <div class="main"><small class="label">${line(KIND_LABEL[t.kind], t.release_year, lengthOf(t))}</small>
        <h1>${esc(t.title)}${t.watched_part ? ` <em class="part">${esc(t.watched_part)}</em>` : ''}</h1>
        <div class="row"><select data-do-change="status" data-id="${t.id}" aria-label="Status">${STATUSES.map(([v, l]) => `<option value="${v}" ${v === t.status ? 'selected' : ''}>${l}</option>`).join('')}</select>
          ${t.status === STATUS.WATCHING ? `<button class="btn primary" data-do="finish" data-id="${t.id}">Mark as watched</button>` : ''}
          <button class="btn fav" data-do="favorite" data-id="${t.id}" aria-pressed="${t.favorite}">${FAVORITE_HEART}${esc(favoritesTitle())}</button>
          <button class="btn" data-do="edit" data-id="${t.id}">Edit</button>${t.lookup_status === LOOKUP.DONE ? `<button class="btn" data-do="find" data-id="${t.id}">Wrong title?</button>` : ''}</div>
        ${lookupPanel(t)}
        ${yours || elsewhere ? `<p class="score">${yours}${elsewhere}</p>` : ''}
        ${t.description ? `<p class="about">${esc(t.description)}</p>` : ''}
        <dl>${facts.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl></div></div>
    <div class="extras">
      <section><h2>Tickets</h2><div class="tickets">${t.watches.map((w) => ticket(t, w)).join('')}</div><button class="link" data-do="edit-watch" data-id="${t.id}">Add dates</button></section>
      ${t.notes ? `<section><h2>Notes</h2><p class="notes">${esc(t.notes)}</p></section>` : ''}
      ${others.length ? `<section><h2>More of ${esc(t.title)}</h2><div class="cards few">${others.map((x) => card(x)).join('')}</div></section>` : ''}
      <section><h2>Photos</h2><div class="photos">${t.photos.map((url) => `<figure><a href="${esc(url)}" target="_blank" rel="noopener">${picture(url)}</a><button class="icon" data-do="remove-photo" data-id="${t.id}" data-url="${esc(url)}" aria-label="Remove photo">✕</button></figure>`).join('')}</div>
        <label class="link">Add a photo<input type="file" accept="image/*" hidden data-do-change="photo" data-id="${t.id}"></label></section>
    </div></article>`;
}

// ---------- stats ----------

const tile = (value, label) => `<div class="tile"><b class="n">${value}</b><small>${label}</small></div>`;
const kindCounts = (watches) => KINDS.map((kind) => ofKind(watches, kind).length);

export function stats(params) {
  const finished = finishedWatches(state.titles);
  const years = yearsOf(finished);
  if (!years.length) return `<div class="page"><h1>Stats</h1>${empty('Watch something to the end to see your stats.')}</div>`;
  const year = params.get('year') === ALL_YEARS ? null : Number(params.get('year')) || years[0];
  const watches = year ? watchesInYear(finished, year) : finished;
  const titles = [...new Set(watches.map((w) => w.title))];
  const rated = titles.filter((t) => t.rating !== null);
  const mean = meanRating(rated);
  const showDays = median(ofKind(watches, KIND.SHOW).filter(({ watch }) => watch.started_on).map(({ watch }) => daysBetween(watch.started_on, watch.finished_on)));
  const ratings = tally(rated.map((t) => Math.floor(t.rating)));
  const perYear = years.slice(0, YEARS_ON_CHART).toReversed().map((y) => ({ label: String(y), name: String(y), counts: kindCounts(watchesInYear(finished, y)) }));
  const perMonth = allMonths.map((m) => ({ label: monthName(m, 'narrow'), name: monthName(m), counts: kindCounts(watches.filter(({ watch }) => monthOf(watch.finished_on) === m)) }));
  const perRating = Array.from({ length: MAX_RATING }, (_, i) => ({ label: String(i + 1), name: `Rated ${i + 1}`, counts: [ratings.find(([r]) => r === i + 1)?.[1] ?? 0] }));
  const best = rated.toSorted(SORTERS[SORT.RATING]).slice(0, TOP);
  const names = (key) => tally(titles.flatMap((t) => t[key] ?? []));
  const at = years.indexOf(year);
  return `<div class="page stats"><div class="top"><h1>${year ?? 'All years'}</h1>
      ${year ? arrow('year', years[at + 1] ?? '', 'Year before', at < years.length - 1) + arrow('year', years[at - 1] ?? '', 'Next year', at > 0, true) : ''}${chip('year', year ? ALL_YEARS : years[0], 'All years', !year)}</div>
    <div class="facts">${tile(watches.length, 'watched')}${tile(ofKind(watches, KIND.MOVIE).length, 'movies')}${tile(ofKind(watches, KIND.SHOW).length, 'shows')}
      ${tile(mean === null ? '–' : mean.toFixed(1), 'average rating')}${tile(showDays === null ? '–' : Math.round(showDays), 'days for a typical show')}</div>
    <div class="charts">${best.length ? `<figure class="chart"><figcaption>Your top ${best.length}</figcaption><ol class="best">${best.map((t, i) => `<li>${titleLink(t, `${poster(t)}<b class="n">${i + 1}</b><span><strong>${esc(fullTitle(t))}</strong><small>★ ${t.rating}</small></span>`)}</li>`).join('')}</ol></figure>` : ''}
      ${year ? stackedColumns(`Watched each month of ${year}`, perMonth, KIND_SERIES) : stackedColumns('Watched each year', perYear, KIND_SERIES)}
      ${rated.length ? stackedColumns('Your ratings, rounded down', perRating, [['Titles', 'c1']]) : ''}
      ${bars('Top genres', names('genres').slice(0, TOP), (genre) => link('library', { genre }))}
      ${bars('Where you watched', names('service').slice(0, TOP), (service) => link('library', { service }))}
      ${bars('Languages', names('language').slice(0, TOP), (language) => link('library', { language }))}</div></div>`;
}

/** A title from the watchlist to watch next, with its poster. */
export const pick = (t) => `<div class="center">${poster(t)}<h3>${esc(fullTitle(t))}</h3><p>${line(KIND_LABEL[t.kind], t.release_year, lengthOf(t))}</p>
  <div class="row"><button class="btn primary" data-do="start-pick" data-id="${t.id}">Start watching</button><button class="btn" data-do="shuffle">Another</button></div></div>`;
