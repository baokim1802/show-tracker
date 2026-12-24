// Starts the app: sign-in, the menu, which page to show, and what every button does.
import { watchTips } from './charts.js';
import * as data from './data.js';
import { inviteFriend } from './friends.js';
import { ensureSignedIn } from './login.js';
import { readNotionExport } from './notion-import.js';
import { lookValues } from './own-look.js';
import * as pages from './pages.js';
import { ADD_RESULT, KEY_HEADER, KEY_PREFIX, KIND, KIND_LABEL, LOOKUP, MAX_RATING, RATING_STEP, STATUS, STATUS_LABEL, fullTitle, sha256Hex } from './rules.js';
import { tally, today } from './stats.js';
import { createClient } from './supa.js';
import { HEART, arrow, ask, choice, closeSheet, empty, esc, field, line, openSheet, picture, plain, plural, poster, showDay, splitList, stars, suggestions, toast, watchPictures } from './ui.js';
import { readZip } from './zip.js';

const { TABLE, state, titleById } = data;
const config = window.SHOW_SUPABASE; // written into index.html by scripts/build.js
const SHOWN_THEME = 'show:theme';
const SHOWN_OWN_LOOK = 'show:own-look';
const LOOKUPS_AT_ONCE = 3;
const FAILURES_BEFORE_STOP = 3;
const UNAUTHORIZED = 401;
const KEY_BYTES = 24;
const NOT_RATED = -RATING_STEP; // the place on the rating slider before 0
const ON_LIST = 'on-'; // names of the checkboxes for lists and for titles, with the id behind it
const TURN_MS = 10000; // how long one title stays on Home
const SEARCH_WAIT_MS = 350; // after the last letter, before The Movie Database is asked
const MIN_SEARCH = 2; // letters
const NO_MATCH = ''; // the choice "none of these" in a list of matches
const CAN_HOVER = matchMedia('(hover: hover)');
const STILL = matchMedia('(prefers-reduced-motion: reduce)');
const SWIPE = 50; // pixels
// The opening of your favorites. What it looks like is in opening.css.
const COUNTDOWN_MS = 1500; // 3, 2, 1 in front of the closed curtain
const HEART_MS = 900; // the heart beats, then it bursts
const CURTAIN_MS = 1700; // the curtain opens and the pieces of the heart fly away
const ENTRANCE_MS = 800; // one poster comes in
const FIRST_ENTRANCE_MS = COUNTDOWN_MS + HEART_MS + 350; // the curtain is open far enough to see the first poster
const LAST_ENTRANCE_MS = FIRST_ENTRANCE_MS + 900; // posters far down a long page wait no longer than this
const WAVE_MS = 1.3; // for each pixel between the middle of the stage and a poster
const OPENING_MS = LAST_ENTRANCE_MS + ENTRANCE_MS;
const CURTAIN_GONE = 'curtain-gone'; // the animation in opening.css that ends with the opening
const CLOTH_PIECES = 12; // opening.css counts on this number
const SPARKS = 30;
const SPREAD = 0.7549; // multiples of it, without the whole part, are spread evenly between 0 and 1
const PHONE = matchMedia('(max-width: 700px)');
const CELL_GAP = 16; // pixels between the entries of a list, the same as in style.css
const CARD_TEXT = 84; // pixels under a poster for the title, the stars and the date
const POSTER_SHAPE = 2 / 3; // width of a poster for each pixel of height

const $main = document.getElementById('main');
const $sheet = document.getElementById('sheet');
let db;

// ---------- menu and pages ----------

const MENU = [['', 'Home'], ['library', 'Library'], ['lists', 'Lists'], ['stats', 'Stats']];
const PAGES = {
  '': ({ params }) => pages.home(params),
  library: ({ params }) => pages.library(params),
  lists: () => pages.lists(),
  list: ({ id }) => pages.list(id),
  favorites: () => pages.favoritesPage(),
  stats: ({ params }) => pages.stats(params),
  title: ({ id }) => pages.title(id),
};
const MENU_OF = { title: 'library', list: 'lists', favorites: 'lists' };

function where() {
  const [path, query] = location.hash.replace(/^#\/?/, '').split('?');
  const [page, id] = path.split('/');
  return { page, id, params: new URLSearchParams(query) };
}

/** Puts your look on the page. It is kept on this device too, because index.html puts it on before the tracker is open. */
function putOnLook() {
  const { dataset, style } = document.documentElement;
  dataset.theme = data.theme();
  for (const [name, value] of Object.entries(lookValues(data.ownLook()))) style.setProperty(name, value);
  localStorage.setItem(SHOWN_THEME, data.theme());
  localStorage.setItem(SHOWN_OWN_LOOK, style.cssText);
}

function draw() {
  const place = where();
  const current = MENU_OF[place.page] ?? place.page;
  const name = data.trackerName();
  document.title = name;
  putOnLook();
  document.getElementById('header').hidden = false;
  document.getElementById('name').textContent = name;
  document.getElementById('nav').innerHTML = MENU.map(([page, label]) => `<a href="#/${page}" ${page === current ? 'aria-current="page"' : ''}>${label}</a>`).join('');
  document.getElementById('offline').hidden = !state.offline;
  if (!pages.listOf(place)?.premiere) openingAt = null;
  $main.innerHTML = (PAGES[place.page] ?? PAGES[''])(place);
  $main.querySelector('.tools [aria-pressed="true"]')?.scrollIntoView({ block: 'nearest', inline: 'center' }); // the row slides sideways on a phone
  fillList();
  turnByItself();
  if (!STILL.matches) inviteFriend(data.theme(), data.ownLook().friends);
}

let openingAt = null; // when the opening of your favorites started; it plays once each time you come there
const pieces = (count) => Array.from({ length: count }, (_, i) => `<i style="--i:${i};--r:${((i * SPREAD) % 1).toFixed(3)}"></i>`).join('');
/** Counts 3, 2, 1, lets a heart beat and burst, opens the curtain and brings the posters in, those in the middle first. When the page is drawn again halfway, it goes on from the same moment. */
function playOpening(box) {
  openingAt ??= performance.now();
  const elapsed = performance.now() - openingAt;
  if (elapsed >= OPENING_MS) return;
  for (const [name, ms] of [['--countdown', COUNTDOWN_MS], ['--beat', HEART_MS], ['--curtain', CURTAIN_MS], ['--enter-time', ENTRANCE_MS], ['--opening', OPENING_MS]]) box.style.setProperty(name, `${ms}ms`);
  const middle = { x: box.clientWidth / 2, y: Math.min(box.clientHeight, innerHeight) / 2 };
  const waits = [...box.querySelectorAll('.card')].map((el) => [el, Math.hypot(el.offsetLeft + el.offsetWidth / 2 - middle.x, el.offsetTop + el.offsetHeight / 2 - middle.y) * WAVE_MS]);
  for (const [el, wait] of waits) {
    el.style.setProperty('--entrance', `${Math.min(FIRST_ENTRANCE_MS + wait, LAST_ENTRANCE_MS)}ms`);
    el.classList.add('entering');
  }
  box.insertAdjacentHTML('beforeend', `<div class="curtain" aria-hidden="true"><div class="cloth" data-do="skip-opening">${pieces(CLOTH_PIECES)}</div><span class="countdown"><b>3</b><b>2</b><b>1</b></span><span class="heart">${HEART}</span><div class="sparks">${pieces(SPARKS)}</div></div>`);
  box.lastElementChild.addEventListener('animationend', ({ animationName, target }) => { if (animationName === CURTAIN_GONE) target.remove(); });
  for (const animation of box.getAnimations({ subtree: true })) animation.currentTime = elapsed;
}

/** Fills each strip of film up to its right end: one more poster than fits comes in, and all of them get a little smaller. A strip without more titles stays as it is. */
function fillStrips(box) {
  for (const strip of box.querySelectorAll('.frames')) {
    const frames = [...strip.children];
    const next = frames.findIndex((el) => el.offsetTop > frames[0].offsetTop); // the first one that went to a next row
    if (next < 0) continue;
    for (const el of frames.slice(next + 1)) el.remove();
    strip.classList.add('full');
  }
}

/** Puts a page's long list on the screen. A computer shows as many entries as fit, with arrows to the rest; a phone shows all of them. */
function fillList() {
  const box = document.getElementById('results');
  const place = where();
  const list = box && pages.listOf(place);
  if (!list) return;
  const { look, items, cell, minWidth, rowHeight, posters, none, firstWide } = list;
  const share = (space, size) => (space + CELL_GAP) / (size + CELL_GAP);
  const fits = (space, least) => Math.max(1, Math.floor(share(space, least)));
  let rows = fits(box.clientHeight, rowHeight);
  // A tall row has a wide poster, so fewer of them fit next to each other. One more than fits comes in, and all of them get a little smaller to fill the row.
  const rowTall = (box.clientHeight - CELL_GAP * (rows - 1)) / rows;
  const columns = posters ? Math.ceil(share(box.clientWidth, Math.max(minWidth, (rowTall - CARD_TEXT) * POSTER_SHAPE))) : fits(box.clientWidth, minWidth);
  // The first entry takes the whole first row when there is room for a row under it.
  const wide = Boolean(firstWide) && rows > 1 && !PHONE.matches;
  const before = wide ? columns - 1 : 0; // places the wide entry takes besides its own
  // A few lists share the whole height.
  if (!posters) rows = Math.min(rows, Math.max(1, Math.ceil((items.length + before) / columns)));
  const perPage = PHONE.matches ? Math.max(1, items.length) : columns * rows;
  const last = Math.max(0, Math.ceil((items.length + before) / perPage) - 1);
  const page = Math.min(Number(place.params.get('p')) || 0, last);
  const from = Math.max(0, page * perPage - before);
  const to = (page + 1) * perPage - before;
  box.style.setProperty('--columns', columns);
  box.style.setProperty('--rows', rows);
  box.innerHTML = items.length ? `<div class="cells ${look}${wide && page === 0 ? ' first-wide' : ''}">${items.slice(from, to).map(cell).join('')}</div>` : empty(none);
  if (!PHONE.matches) fillStrips(box); // on a phone the strips slide sideways
  if (list.premiere && items.length && !STILL.matches) playOpening(box);
  document.getElementById('pager').innerHTML = `<small>${last ? `${from + 1} to ${Math.min(items.length, to)} of ${items.length}` : items.length}</small>${last ? arrow('p', page - 1, 'Page before', page > 0) + arrow('p', page + 1, 'Next page', page < last, true) : ''}`;
}

/** Shows another title in the large panel on Home. */
function showOnHome(index) {
  setParam('i', index);
  $main.querySelector('.now').outerHTML = pages.nowPanel(where().params);
}

let turnTimer;
/** Goes slowly through what you are watching on Home. It waits while you use the keyboard there, point at the panel, or have a pop-up open. */
function turnByItself() {
  clearTimeout(turnTimer);
  const panel = $main.querySelector('.now');
  if (STILL.matches || !(panel?.dataset.count > 1)) return;
  turnTimer = setTimeout(() => {
    const busy = panel.querySelector(':focus-visible') || (CAN_HOVER.matches && panel.matches(':hover'));
    if (!busy && canRedraw()) showOnHome((Number(panel.dataset.at) + 1) % panel.dataset.count);
    turnByItself();
  }, TURN_MS);
}

const scrolled = () => $main.scrollTop;
const scrollBack = (top) => { $main.scrollTop = top; };

/** Reloads from the account and redraws, keeping your place on the page. */
async function reload() {
  await data.refresh();
  const place = scrolled();
  draw();
  scrollBack(place);
}

/** Changes one part of the address, such as the status or the year. An empty value removes it. */
function setParam(name, value) {
  const { page, id, params } = where();
  if (value === '') params.delete(name); else params.set(name, value);
  history.replaceState(null, '', `#/${[page, id].filter(Boolean).join('/')}?${params}`);
  shownHash = location.hash;
}

/** Redrawing while you type would take the text away. */
const canRedraw = () => !$sheet.open && !document.hidden && !document.activeElement.matches('input, textarea, select, option');

/** Runs an action and shows the reason when it fails. Returns false then. */
async function run(work) {
  try {
    await work();
    return true;
  } catch (err) {
    if (err.status === UNAUTHORIZED && !db.user) { location.reload(); return false; }
    toast(err.status ? err.message : navigator.onLine ? err.message : 'You are offline. Try again when you have internet.', true);
    return false;
  }
}

// ---------- forms ----------

const known = (key) => tally(state.titles.flatMap((t) => t[key] ?? [])).map(([v]) => v);
const serviceList = () => suggestions('services', known('service'));
const languageList = () => suggestions('languages', known('language'));
const kinds = Object.values(KIND).map((k) => [k, KIND_LABEL[k]]);
const buttons = (remove = '') => `<footer>${remove}<button class="btn primary">Save</button></footer>`;
const deleteButton = (table, id, what) => (id ? `<button type="button" class="btn danger" data-do="delete" data-table="${table}" data-id="${id}" data-what="${esc(what)}">Delete</button>` : '');
const ratingOrNull = (v) => (Number(v) === NOT_RATED ? null : Number(v));
const ratingWords = (value) => (ratingOrNull(value) === null ? 'not rated' : `${Number(value)} out of ${MAX_RATING} ${stars(Number(value))}`);
const ratingField = (value) => `<div class="field"><label for="f-rating">Rating: <output id="rating-words">${ratingWords(value ?? NOT_RATED)}</output></label>
  <input type="range" id="f-rating" name="rating" min="${NOT_RATED}" max="${MAX_RATING}" step="${RATING_STEP}" value="${value ?? NOT_RATED}"></div>`;
const form = (name, id, body) => `<form data-form="${name}" data-id="${id ?? ''}">${body}</form>`;
const orNull = (v) => v.trim() || null;
const numberOrNull = (v) => (v === '' ? null : Number(v));
/** The ids behind the checkboxes that are ticked in a form. */
const ticked = (f) => Object.keys(f).filter((k) => k.startsWith(ON_LIST)).map((k) => k.slice(ON_LIST.length));

/** Titles from The Movie Database to choose from. `action` makes each one a button; without it they are choices in a form. */
function matchList(results, action) {
  const words = (r) => `${r.poster ? `<span class="poster">${picture(r.poster)}</span>` : '<span class="poster drawn shade0"></span>'}<span><strong>${esc(r.title)}</strong><small>${line(KIND_LABEL[r.kind], r.year, r.originalTitle)}</small><small class="plot">${esc(r.overview)}</small></span>`;
  if (!results.length) return '<p class="hint">The Movie Database has no title with this name. Try its original or English name.</p>';
  if (action) return `<div class="matches">${results.map((r) => `<button type="button" class="match" data-do="${action}" data-tmdb="${r.tmdbId}">${words(r)}</button>`).join('')}</div>`;
  return `<div class="matches">${results.map((r) => `<label class="match"><input type="radio" name="match" value="${r.tmdbId}" data-kind="${r.kind}">${words(r)}</label>`).join('')}
    <label class="match none"><input type="radio" name="match" value="${NO_MATCH}" checked><span><strong>None of these</strong><small>Add it without details.</small></span></label></div>`;
}

let searchTimer;
let searchNumber = 0;
/** Searches The Movie Database a moment after you stop typing and shows the matches in `box`. */
function searchSoon(text, kind, box, action) {
  clearTimeout(searchTimer);
  const mine = ++searchNumber;
  if (text.trim().length < MIN_SEARCH) { box.innerHTML = ''; return; }
  searchTimer = setTimeout(async () => {
    try {
      const results = await data.searchCatalog(text.trim(), kind);
      if (mine === searchNumber) box.innerHTML = matchList(results, action); // a newer search wins
    } catch (err) {
      if (mine === searchNumber) box.innerHTML = `<p class="hint">${esc(err.message)}</p>`;
    }
  }, SEARCH_WAIT_MS);
}

const ADD_STATUSES = [[STATUS.WATCHING, 'Watching now'], [STATUS.WATCHED, 'Watched'], [STATUS.WATCHLIST, 'For later']];
const DAY_LABEL = { [STATUS.WATCHING]: 'Started on', [STATUS.WATCHED]: 'Watched on' };

function addSheet() {
  openSheet('Add a title', form('add', '', `
    ${field('Title', 'title', { required: true, attrs: 'autocomplete="off" data-search="add"', hint: 'For some seasons only, write them after the name: Squid Game (S1-2).' })}
    <div id="matches"></div>
    ${choice('Type', 'kind', kinds, '', { required: true })}
    ${choice('Status', 'status', ADD_STATUSES, STATUS.WATCHING, { attrs: 'data-do-change="add-status"' })}
    <div id="when">${field(DAY_LABEL[STATUS.WATCHING], 'day', { type: 'date', value: today(), required: true, attrs: `max="${today()}"` })}</div>
    <div id="rate" hidden>${ratingField(null)}</div>
    ${field('Service', 'service', { attrs: 'list="services" autocomplete="off" placeholder="Netflix"' })}${serviceList()}
    <footer><button class="btn primary">Add</button></footer>`));
  document.getElementById('f-title').focus();
}

function finishSheet(t) {
  const open = t.watches.find((w) => !w.finished_on);
  openSheet('Watched!', form('finish', t.id, `
    <div class="which">${poster(t)}<h3>${esc(fullTitle(t))}</h3></div>
    ${field('Watched on', 'day', { type: 'date', value: today(), required: true, attrs: `max="${today()}" ${open?.started_on ? `min="${open.started_on}"` : ''}` })}
    ${ratingField(t.rating)}
    ${field('My notes', 'notes', { value: t.notes, type: 'textarea' })}${buttons()}`));
}

function editSheet(t) {
  const onList = (l) => `<label class="chip"><input type="checkbox" name="${ON_LIST}${l.id}" ${t.lists.includes(l) ? 'checked' : ''}>${esc(l.name)}</label>`;
  openSheet('Edit', form('edit', t.id, `<div class="grid">
    ${field('Title', 'title', { value: t.title, required: true })}
    ${field('Seasons or movies watched', 'watched_part', { value: t.watched_part, attrs: 'placeholder="S1-4"' })}
    ${field('Original title', 'original_title', { value: t.original_title })}
    ${choice('Type', 'kind', kinds, t.kind, { required: true })}
    ${ratingField(t.rating)}
    <div class="pair">${field('Service', 'service', { value: t.service, attrs: 'list="services"' })}${serviceList()}${field('Language', 'language', { value: t.language, attrs: 'list="languages"' })}${languageList()}</div>
    ${field('Genres (comma between them)', 'genres', { value: t.genres.join(', ') })}
    ${field('Cast (comma between names)', 'actors', { value: t.actors.join(', ') })}
    <div class="pair">${field('Year it came out', 'release_year', { value: t.release_year, type: 'number', attrs: 'step="1"' })}${field('Minutes (movie or one episode)', 'runtime', { value: t.runtime, type: 'number', attrs: 'min="1" step="1"' })}</div>
    <div class="pair">${field('Seasons', 'season_count', { value: t.season_count, type: 'number', attrs: 'min="1" step="1"' })}${field('Episodes', 'episode_count', { value: t.episode_count, type: 'number', attrs: 'min="1" step="1"' })}</div>
    ${field('About', 'description', { value: t.description, type: 'textarea' })}
    ${field('My notes', 'notes', { value: t.notes, type: 'textarea' })}
    ${state.lists.length ? `<fieldset class="field"><legend>Lists</legend><div class="row">${state.lists.map(onList).join('')}</div></fieldset>` : ''}</div>
    ${buttons(deleteButton(TABLE.TITLES, t.id, `"${fullTitle(t)}" with its dates`))}`));
}

function watchSheet(t, watch) {
  openSheet('Dates', form('watch', t.id, `<input type="hidden" name="watch" value="${watch?.id ?? ''}">
    ${field('First day', 'started', { type: 'date', value: watch?.started_on, attrs: `max="${today()}"` })}
    ${field('Last day', 'finished', { type: 'date', value: watch?.finished_on, attrs: `max="${today()}"`, hint: 'Clear it if you are still watching.' })}
    <label class="check"><input type="checkbox" name="dropped" ${watch?.dropped ? 'checked' : ''}> I stopped without finishing it</label>
    ${buttons(deleteButton(TABLE.WATCHES, watch?.id, 'these dates'))}`));
}

function listSheet(l) {
  openSheet(l ? 'Rename the list' : 'New list', form('list', l?.id, `
    ${field('Name', 'name', { value: l?.name, required: true, attrs: `maxlength="${data.MAX_NAME}"` })}
    ${buttons(deleteButton(TABLE.LISTS, l?.id, `the list "${l?.name}". Its titles stay in your tracker`))}`));
}

/** All titles with a checkbox each. The ones already chosen come first. `chosen` says whether a title is one of them. */
function chooseSheet(heading, formName, id, chosen) {
  const titles = state.titles.toSorted((a, b) => chosen(b) - chosen(a) || pages.newestFirst(a, b));
  const row = (t) => `<label class="check" data-words="${esc(plain(fullTitle(t)))}"><input type="checkbox" name="${ON_LIST}${t.id}" ${chosen(t) ? 'checked' : ''}>${poster(t)}<span>${esc(fullTitle(t))}<small>${line(KIND_LABEL[t.kind], t.rating !== null && `★ ${t.rating}`)}</small></span></label>`;
  openSheet(heading, `<input type="search" id="find-title" placeholder="Title" aria-label="Find a title">
    ${form(formName, id, `<div class="choose">${titles.map(row).join('')}</div>${buttons()}`)}`);
}

/** Search The Movie Database for the right entry of a title that is in the tracker already. */
function findSheet(t) {
  openSheet('Find details', `<p>Choose the right ${KIND_LABEL[t.kind].toLowerCase()}. ${t.tmdb_id ? 'Its poster and details replace the ones here; your rating, dates and notes stay.' : 'Its poster and details fill in what is empty here.'}</p>
    ${field('Search for', 'find', { value: t.title, attrs: `autocomplete="off" data-search="find" data-id="${t.id}"` })}<div id="matches"></div>`);
  searchSoon(t.title, t.kind, document.getElementById('matches'), 'use-match');
  $sheet.dataset.title = t.id;
}

async function posterSheet(t) {
  const upload = (label, change) => `<label class="btn">${label}<input type="file" accept="image/*" hidden data-do-change="${change}" data-id="${t.id}"></label>`;
  const body = (more) => `${more}<div class="row">${upload('Upload a poster', 'poster-file')}${t.poster_url ? `<button class="btn danger" data-do="remove-poster" data-id="${t.id}">Remove the poster</button>` : ''}</div>`;
  openSheet('Poster', body(t.tmdb_id ? '<p class="hint">Looking for other posters…</p>' : ''));
  if (!t.tmdb_id) return;
  const { posters, backdrops } = await data.otherPictures(t.id);
  if (!document.querySelector('#sheet [data-do-change="poster-file"]')) return; // another sheet was opened in the meantime
  const options = (name, urls, column) => (urls.length ? `<h3>${name}</h3><div class="options ${column}">${urls.map((url) => `<button data-do="use-picture" data-id="${t.id}" data-column="${column}" data-url="${esc(url)}" aria-label="Use this picture">${picture(url)}</button>`).join('')}</div>` : '');
  openSheet('Poster', body(options('Posters', posters, 'poster_url') + options('Scenes behind the title', backdrops, 'backdrop_url')));
}

const FORMS = {
  'own-look': ({ name, page, button }) => data.wearOwnLook({ name: name.trim(), page, button }),
  async add(f) {
    const tmdbId = Number(f.match) || null;
    const added = await data.addTitle({ title: f.title, kind: f.kind, status: f.status, day: f.day ?? today(), service: orNull(f.service) });
    if (f.status === STATUS.WATCHED && ratingOrNull(f.rating) !== null) await data.saveRow(TABLE.TITLES, added.id, { rating: ratingOrNull(f.rating) });
    toast({ [ADD_RESULT.ADDED]: `Added to ${STATUS_LABEL[f.status]}`, [ADD_RESULT.MOVED]: `Already in your tracker. Moved to ${STATUS_LABEL[f.status]}`, [ADD_RESULT.UNCHANGED]: 'Already in your tracker' }[added.result]);
    location.hash = `#/title/${added.id}`;
    if (tmdbId && (added.result === ADD_RESULT.ADDED || titleById(added.id)?.lookup_status !== LOOKUP.DONE)) await data.lookUp(added.id, tmdbId);
  },
  async finish(f, id) {
    await data.setStatus(id, STATUS.WATCHED, f.day);
    await data.saveRow(TABLE.TITLES, id, { rating: ratingOrNull(f.rating), notes: f.notes.trim() });
    toast('Watched! It is in your library now.');
  },
  async edit(f, id) {
    await data.saveRow(TABLE.TITLES, id, {
      title: f.title.trim(), watched_part: orNull(f.watched_part), kind: f.kind, rating: ratingOrNull(f.rating), service: orNull(f.service), language: orNull(f.language),
      genres: splitList(f.genres), actors: splitList(f.actors), release_year: numberOrNull(f.release_year), runtime: numberOrNull(f.runtime),
      season_count: numberOrNull(f.season_count), episode_count: numberOrNull(f.episode_count), original_title: orNull(f.original_title),
      description: orNull(f.description), notes: f.notes.trim(),
    });
    if (state.lists.length) await data.setTitleLists(id, ticked(f));
  },
  async watch(f, id) {
    const { watches } = titleById(id);
    const before = watches.find((w) => w.id === f.watch);
    const dropped = f.dropped === 'on';
    if (!f.started && !f.finished) throw new Error(before?.finished_on ? 'Fill in the first day. A title you are still watching needs it.' : 'Fill in at least one date.');
    if (f.started && f.finished && f.finished < f.started) throw new Error('The last day is before the first day.');
    if (dropped && !f.finished) throw new Error('Fill in the last day: the day you stopped.');
    const open = !f.finished && watches.find((w) => !w.finished_on && w.id !== f.watch);
    if (open) {
      if (!before) throw new Error('You are already watching this. Finish that first.');
      // Only one watch can be open, so the other one has to go.
      if (!await ask(`This title has other open dates too, since ${showDay(open.started_on)}. Delete those and go on with these?`, 'Delete those')) return true;
      await data.removeRow(TABLE.WATCHES, open.id);
    }
    await data.saveWatch(id, orNull(f.watch), orNull(f.started), orNull(f.finished), dropped);
  },
  list: (f, id) => data.saveRow(TABLE.LISTS, id, { name: f.name.trim() }),
  choose: (f, id) => data.setListTitles(id, ticked(f)),
  async favorites(f) {
    const on = new Set(ticked(f));
    const changed = state.titles.filter((t) => t.favorite !== on.has(t.id));
    const ids = (marked) => changed.filter((t) => t.favorite === marked).map((t) => t.id);
    if (changed.length) await data.setFavorites(ids(false), ids(true));
  },
  names: (f) => data.saveNames(f.name.trim(), f.favorites.trim()),
  async key(f) {
    const secret = KEY_PREFIX + [...crypto.getRandomValues(new Uint8Array(KEY_BYTES))].map((b) => b.toString(16).padStart(2, '0')).join('');
    await data.saveRow(TABLE.KEYS, null, { name: f.name.trim(), key_hash: await sha256Hex(secret), timezone: Intl.DateTimeFormat().resolvedOptions().timeZone });
    showKey(secret);
    return true; // keep the sheet open: the key is shown only once
  },
};

/** Changes a poster or scene picture, then deletes the old one when it was an upload. */
async function changePicture(id, column, url) {
  const before = titleById(id)[column];
  await data.saveRow(TABLE.TITLES, id, { [column]: url });
  await data.removeImages([before]);
}

// ---------- looking up many titles ----------

let bulk = null;
/** Looks up a list of titles, a few at a time, and shows how far it is. `ask` looks one title up by its id. */
async function lookUpAll(queue, ask) {
  const total = queue.length;
  let done = 0, found = 0, inARow = 0, reason = '';
  bulk = { stop: false };
  const show = () => {
    bulk.html = `<p>${done} of ${total} done. Keep this page open.</p><div class="meter"><i style="width:${(done / total) * 100}%"></i></div><button class="btn" data-do="stop-bulk">Stop</button>`;
    const el = document.getElementById('bulk');
    if (el) el.innerHTML = bulk.html;
  };
  show();
  const worker = async () => {
    while (queue.length && !bulk.stop) {
      const t = queue.shift();
      try {
        if ((await ask(t.id)).status === LOOKUP.DONE) found++;
        inARow = 0;
      } catch (err) {
        reason = err.message;
        if (++inARow >= FAILURES_BEFORE_STOP) bulk.stop = true;
      }
      done++;
      show();
    }
  };
  await Promise.all(Array.from({ length: LOOKUPS_AT_ONCE }, worker));
  bulk = null;
  await run(reload);
  toast(reason ? `Stopped: ${reason}` : `${plural(found, 'title')} filled in${done > found ? `, ${done - found} not found` : ''}`, Boolean(reason));
  if (document.getElementById('bulk')) fillSheet();
}

// ---------- settings ----------

const THEMES = [[data.THEME.PREMIERE, 'Premiere'], [data.THEME.NOIR, 'Film noir'], [data.THEME.NEON, 'Neon'], [data.THEME.MATINEE, 'Matinee'], [data.THEME.DRIVE_IN, 'Drive-in']];
const themeChoice = () => `<fieldset class="field"><legend>Look</legend><div class="looks">${[...THEMES, [data.THEME.OWN, esc(data.ownLook().name || data.DEFAULT_LOOK_NAME)]].map(([id, label]) => `<label><input type="radio" name="theme" value="${id}" ${id === data.theme() ? 'checked' : ''} data-do-change="theme"><span class="look" data-theme="${id}"><i></i><i></i><i></i></span>${label}</label>`).join('')}</div></fieldset>`;
const row = (action, label, note = '') => `<li><button data-do="${action}">${label}<small>${note}</small></button></li>`;

function settingsSheet() {
  const left = data.missingDetails().length;
  openSheet('Settings', `${form('names', '', `<div class="names">${field('Name of your tracker', 'name', { value: data.trackerName(), required: true, attrs: `maxlength="${data.MAX_NAME}"` })}
      ${field('Name of your favorites list', 'favorites', { value: data.favoritesTitle(), attrs: `maxlength="${data.MAX_NAME}"`, hint: `The titles with a heart, in Lists. Leave it empty for "${data.DEFAULT_FAVORITES_TITLE}".` })}</div>${buttons()}`)}
    ${themeChoice()}
    <ul class="list">${row('own-sheet', 'Make your own look', 'Your colors and pictures')}${row('fill-sheet', 'Fill in missing details', bulk ? 'Working…' : left || '')}${row('import-sheet', 'Import from Notion')}${row('keys-sheet', 'iPhone Shortcuts')}${row('backup', 'Download a backup', 'Everything except pictures')}${row('sign-out', 'Sign out', esc(db.user.email))}</ul>
    <p class="credit"><img src="tmdb.svg" alt="TMDB" width="64"> This product uses the TMDB API but is not endorsed or certified by TMDB. Posters and details come from The Movie Database. Scores from IMDb, Rotten Tomatoes and Metacritic come from the OMDb API.</p>`);
}

const filePicker = (label, change, attrs = '') => `<label class="btn">${label}<input type="file" accept="image/*" ${attrs} hidden data-do-change="${change}"></label>`;
/** The part of the sheet with your pictures. It is drawn again by itself, so a name you are typing stays. */
function ownPictures() {
  const { friends, background } = data.ownLook();
  return `<div id="own-pictures"><h3>Friends</h3><p class="hint">Up to ${data.MAX_FRIENDS} pictures that walk along the bottom of the screen. A GIF, or a PNG with a clear background, looks best. A friend should look to the right; turn it around when it looks to the left.</p>
    <div class="stickers">${friends.map(({ url, turned }) => `<figure class="${turned ? 'turned' : ''}">${picture(url)}<button class="link" data-do="turn-friend" data-url="${esc(url)}">Turn around</button><button class="link" data-do="remove-friend" data-url="${esc(url)}">Remove</button></figure>`).join('')}</div>
    ${friends.length < data.MAX_FRIENDS ? filePicker('Add friends', 'friend-files', 'multiple') : ''}
    <h3>Background</h3>${background ? `<div class="stickers"><figure>${picture(background)}<button class="link" data-do="remove-background">Remove</button></figure></div>` : ''}
    ${filePicker(background ? 'Change the background' : 'Add a background', 'background-file')}</div>`;
}

function ownSheet() {
  const { name, page, button } = data.ownLook();
  openSheet('Your own look', `${ownPictures()}
    ${form('own-look', '', `${field('Name', 'name', { value: name, attrs: `maxlength="${data.MAX_NAME}"`, hint: `Leave it empty for "${data.DEFAULT_LOOK_NAME}".` })}
      <div class="pair">${field('Page color', 'page', { type: 'color', value: page })}${field('Button color', 'button', { type: 'color', value: button })}</div>
      <footer><button class="btn primary">Save and use this look</button></footer>`)}`);
}

/** Saves a change to the pictures of your own look and shows it. */
async function changeOwnLook(changes) {
  await data.saveOwnLook(changes);
  draw();
  const box = document.getElementById('own-pictures');
  if (box) box.outerHTML = ownPictures();
}

function fillSheet() {
  const left = data.missingDetails().length;
  const lost = state.titles.filter((t) => t.lookup_status === LOOKUP.NOT_FOUND).length;
  const unscored = data.missingScores().length;
  const idle = `<p>${left ? `${plural(left, 'title')} ${left === 1 ? 'has' : 'have'} not been looked up yet. The lookup finds posters, the cast and more in The Movie Database. It never changes what you typed.` : 'Every title has been looked up.'}</p>
    ${left ? `<button class="btn primary" data-do="bulk">Fill in all ${left}</button>` : ''}
    ${unscored ? `<p>${plural(unscored, 'title')} ${unscored === 1 ? 'has' : 'have'} not been asked for ${unscored === 1 ? 'its' : 'their'} scores on IMDb, Rotten Tomatoes and Metacritic yet.</p><button class="btn" data-do="bulk-scores">Get the scores for all ${unscored}</button>` : ''}
    ${lost ? `<p>${plural(lost, 'title')} could not be found by name. <a href="#/library?lookup=${LOOKUP.NOT_FOUND}" data-do="close">Show ${lost === 1 ? 'it' : 'them'}</a>, open one and press "Find details" to search under another name.</p>` : ''}`;
  openSheet('Fill in missing details', `<div id="bulk">${bulk?.html ?? idle}</div>`);
}

const importSheet = () => openSheet('Import from Notion', `<p>In Notion, open Movies & Shows Tracker → ••• → Export → Markdown & CSV, with subpages. Then choose the zip file. You see what will be added before anything is saved, and importing again only adds what is new.</p>
  <label class="btn primary">Choose the zip file<input type="file" accept=".zip,application/zip" hidden data-do-change="import"></label><div id="import"></div>`);

function keysSheet() {
  openSheet('iPhone Shortcuts', '<p>A key lets a Shortcut add movies and shows for you.</p><div id="keys"></div><button class="btn primary" data-do="new-key">New key</button>');
  drawKeys();
}

// ---------- import ----------

let pendingImport;
async function previewImport(file) {
  const box = document.getElementById('import');
  box.textContent = 'Reading the file…';
  try {
    const found = await readNotionExport(await readZip(await file.arrayBuffer()), data.importedBefore());
    const { data: rows, photos, skipped, warnings } = found;
    pendingImport = found;
    box.innerHTML = `<ul>${[['titles', rows.titles], ['lists', rows.lists], ['photos', photos]].map(([name, list]) => `<li><b>${list.length}</b> new ${name}</li>`).join('')}</ul>
      ${skipped ? `<p>${skipped} entries are already in your tracker and stay as they are.</p>` : ''}
      ${warnings.length ? `<p>Please check:</p><ul>${warnings.map((w) => `<li>${esc(w)}</li>`).join('')}</ul>` : ''}
      ${rows.titles.length + rows.lists.length ? '<button class="btn primary" data-do="import-now">Import</button>' : '<p>Nothing new to import.</p>'}`;
  } catch (err) {
    box.textContent = err.message;
  }
}

async function importNow() {
  const { data: rows, photos } = pendingImport;
  const problems = [];
  for (const { title: id, file } of photos) {
    const title = rows.titles.find((t) => t.id === id);
    try {
      title.photos.push(await data.uploadImage(new File([await file.bytes()], file.name.split('/').pop())));
    } catch (err) { problems.push(`A photo of "${title.title}" was left out. ${err.message}`); }
  }
  await data.importRows(rows);
  pendingImport = null;
  await reload();
  document.getElementById('import').innerHTML = `<p>Imported ${plural(rows.titles.length, 'title')}. Next: Settings → Fill in missing details finds their posters.</p>${problems.map((p) => `<p>${esc(p)}</p>`).join('')}`;
}

// ---------- keys for Shortcuts ----------

async function drawKeys() {
  await run(async () => {
    const keys = await data.apiKeys();
    const el = document.getElementById('keys');
    if (el) el.innerHTML = keys.length ? `<ul class="list">${keys.map((k) => `<li><span><strong>${esc(k.name)}</strong><small>${k.last_used_at ? `Last used ${showDay(k.last_used_at.slice(0, 10))}` : 'Never used'}</small></span><button class="btn danger" data-do="delete" data-table="${TABLE.KEYS}" data-id="${k.id}" data-what="this key. Shortcuts that use it stop working">Delete</button></li>`).join('')}</ul>` : '';
  });
}

function showKey(secret) {
  const copy = (label, value) => `<div class="field"><label>${label}</label><div class="row"><code>${esc(value)}</code><button class="btn" data-do="copy" data-text="${esc(value)}">Copy</button></div></div>`;
  openSheet('Your new key', `<p>Copy it now: it is shown only this once.</p>${copy('Key', secret)}${copy('Header name', KEY_HEADER)}${copy('Address (URL)', data.functionUrl(config.url))}
    <h3>The Shortcut</h3><ol><li>Add <b>Ask for Input</b>: "Which movie or show?"</li><li>Add <b>Get Contents of URL</b> and paste the address.</li><li>Method: <b>POST</b>. Under Headers add the header name above, with the key as its value.</li>
    <li>Request Body: <b>JSON</b>. Add the text fields <b>title</b> = Provided Input and <b>status</b> = watching (or: watched, to watch).</li><li>Add <b>Get Dictionary Value</b> for <b>message</b>, then <b>Show Notification</b>.</li></ol>
    <h3>Finish what you are watching</h3><ol><li>Add <b>Get Contents of URL</b> as above, with one JSON text field: <b>list</b> = watching.</li><li>Add <b>Get Dictionary Value</b> for <b>titles</b>, then <b>Choose from List</b>.</li>
    <li>Add <b>Get Contents of URL</b> again, with <b>title</b> = Chosen Item and <b>status</b> = watched.</li><li>Add <b>Get Dictionary Value</b> for <b>message</b>, then <b>Show Notification</b>.</li></ol>
    <p>You can also send type (movie or show), rating, service, language and date (2026-12-18).</p>`);
}

// ---------- buttons ----------

const theTitle = (el) => titleById(el.dataset.id);
const saving = async (work) => { await work(); await reload(); };

/** What buttons do, by their data-do name. */
const ACTIONS = {
  close: closeSheet,
  back: () => (cameFrom ? history.back() : location.replace('#/library')),
  set(el) {
    const { name, value, way } = el.dataset;
    if (el.closest('.now')) {
      showOnHome(Number(value));
      turnByItself();
    } else {
      setParam(name, value);
      if (name !== 'p') setParam('p', ''); // another filter starts at its first page
      draw();
    }
    const same = `[data-name="${name}"]`;
    (way ? $main.querySelector(`${same}[data-way="${way}"]`) : $main.querySelector(`${same}[aria-pressed="true"]`) ?? $main.querySelector(same))?.focus(); // so the keyboard stays where it was
  },
  settings: settingsSheet,
  'fill-sheet': fillSheet,
  'import-sheet': importSheet,
  'keys-sheet': keysSheet,
  add: addSheet,
  finish: (el) => finishSheet(theTitle(el)),
  edit: (el) => editSheet(theTitle(el)),
  find: (el) => findSheet(theTitle(el)),
  poster: (el) => posterSheet(theTitle(el)),
  'edit-watch': (el) => watchSheet(theTitle(el), theTitle(el).watches.find((w) => w.id === el.dataset.watch)),
  'edit-list': (el) => listSheet(state.lists.find((l) => l.id === el.dataset.id)),
  'choose-titles'(el) {
    const l = state.lists.find((x) => x.id === el.dataset.id);
    chooseSheet(l.name, 'choose', l.id, (t) => l.titles.includes(t));
  },
  'skip-opening'() {
    openingAt = -Infinity; // long over
    fillList();
  },
  'favorites-sheet': () => chooseSheet(data.favoritesTitle(), 'favorites', '', (t) => t.favorite),
  favorite(el) {
    const t = theTitle(el);
    return saving(() => (t.favorite ? data.setFavorites([], [t.id]) : data.setFavorites([t.id], [])));
  },
  shuffle() {
    const waiting = state.titles.filter((t) => t.status === STATUS.WATCHLIST);
    openSheet('How about…', pages.pick(waiting[Math.floor(Math.random() * waiting.length)]));
  },
  async 'start-pick'(el) { await saving(() => data.setStatus(el.dataset.id, STATUS.WATCHING)); closeSheet(); },
  async 'use-match'(el) {
    const { status } = await data.lookUp($sheet.dataset.title, Number(el.dataset.tmdb));
    closeSheet();
    await reload();
    if (status !== LOOKUP.DONE) toast('The Movie Database no longer has this entry. Choose another one.', true);
  },
  async 'use-picture'(el) { await saving(() => changePicture(el.dataset.id, el.dataset.column, el.dataset.url)); closeSheet(); },
  async 'remove-poster'(el) { await saving(() => changePicture(el.dataset.id, 'poster_url', null)); closeSheet(); },
  async 'remove-photo'(el) {
    if (!await ask('Delete this photo?', 'Delete')) return;
    await saving(() => data.saveRow(TABLE.TITLES, el.dataset.id, { photos: theTitle(el).photos.filter((p) => p !== el.dataset.url) }));
    await data.removeImages([el.dataset.url]);
  },
  async delete(el) {
    const { table, id, what } = el.dataset;
    if (!await ask(`Delete ${what}?`, 'Delete')) return;
    const gone = table === TABLE.TITLES ? titleById(id) : null;
    await data.removeRow(table, id);
    await data.removeImages([gone?.poster_url, gone?.backdrop_url, ...(gone?.photos ?? [])]);
    closeSheet();
    if (gone) location.hash = '#/library';
    if (table === TABLE.LISTS) location.hash = '#/lists';
    await reload();
  },
  bulk: () => lookUpAll(data.missingDetails(), data.lookUp),
  'bulk-scores': () => lookUpAll(data.missingScores(), data.lookUpScores),
  'stop-bulk': () => { bulk.stop = true; toast('Stopping after the titles that are being looked up now.'); },
  'import-now': importNow,
  'new-key': () => openSheet('New key', form('key', '', `${field('Name', 'name', { value: 'iPhone', required: true })}${buttons()}`)),
  async copy(el) { await navigator.clipboard.writeText(el.dataset.text); toast('Copied'); },
  backup() {
    const url = URL.createObjectURL(new Blob([data.backup()], { type: 'application/json' }));
    Object.assign(document.createElement('a'), { href: url, download: `show-tracker-${today()}.json` }).click();
    URL.revokeObjectURL(url);
  },
  'own-sheet': ownSheet,
  'turn-friend': (el) => changeOwnLook({ friends: data.ownLook().friends.map((f) => (f.url === el.dataset.url ? { ...f, turned: !f.turned } : f)) }),
  async 'remove-friend'(el) {
    await changeOwnLook({ friends: data.ownLook().friends.filter((f) => f.url !== el.dataset.url) });
    await data.removeImages([el.dataset.url]);
  },
  async 'remove-background'() {
    const { background } = data.ownLook();
    await changeOwnLook({ background: null });
    await data.removeImages([background]);
  },
  async 'sign-out'() { await data.signOut(); location.reload(); },
};

/** What selects, choices and file pickers do, by their data-do-change name. */
const CHANGES = {
  /** In the Add form: the day is asked for a title you started or watched, the rating for one you watched. */
  'add-status'(el) {
    const day = document.getElementById('f-day');
    document.getElementById('when').hidden = el.value === STATUS.WATCHLIST;
    day.disabled = el.value === STATUS.WATCHLIST; // a field that is switched off is not asked for and not saved
    if (DAY_LABEL[el.value]) day.labels[0].firstChild.textContent = `${DAY_LABEL[el.value]} `;
    document.getElementById('rate').hidden = el.value !== STATUS.WATCHED;
  },
  async status(el) {
    if (el.value === STATUS.WATCHING) {
      return saving(async () => {
        if (await data.backToWatching(theTitle(el))) toast(`Moved to ${STATUS_LABEL[STATUS.WATCHING]}. The last day is removed.`);
      });
    }
    if (el.value !== STATUS.WATCHED) return saving(() => data.setStatus(el.dataset.id, el.value));
    el.value = theTitle(el).status; // the status changes when you save the date
    return finishSheet(theTitle(el));
  },
  photo: (el) => saving(async () => data.saveRow(TABLE.TITLES, el.dataset.id, { photos: [...theTitle(el).photos, await data.uploadImage(el.files[0])] })),
  async 'poster-file'(el) {
    await saving(async () => changePicture(el.dataset.id, 'poster_url', await data.uploadImage(el.files[0])));
    closeSheet();
  },
  import: (el) => previewImport(el.files[0]),
  async 'friend-files'(el) {
    const files = [...el.files];
    el.value = ''; // the same file can be chosen again when something goes wrong
    const room = data.MAX_FRIENDS - data.ownLook().friends.length;
    for (const file of files.slice(0, room)) {
      const url = await data.uploadImage(file, data.SHAPE.FRIEND);
      await changeOwnLook({ friends: [...data.ownLook().friends, { url, turned: false }] });
    }
    if (files.length > room) toast(`There is room for ${data.MAX_FRIENDS} friends, so ${plural(files.length - room, 'picture')} ${files.length - room === 1 ? 'was' : 'were'} not added.`, true);
  },
  async 'background-file'(el) {
    const [file] = el.files;
    el.value = '';
    const before = data.ownLook().background;
    await changeOwnLook({ background: await data.uploadImage(file, data.SHAPE.BACKGROUND) });
    await data.removeImages([before]);
  },
  async theme(el) {
    try {
      await data.chooseTheme(el.value);
    } catch (err) {
      settingsSheet(); // shows the one that is still saved
      throw err;
    }
    draw();
  },
};

/** What typing in a search field does, by its data-search name. */
const SEARCHES = {
  add: (el) => searchSoon(el.value, undefined, document.getElementById('matches')),
  find: (el) => searchSoon(el.value, titleById(el.dataset.id).kind, document.getElementById('matches'), 'use-match'),
};

const places = new Map(); // how far each page was scrolled, to come back to the same spot
let shownHash = location.hash;
let shownPlace = 0;
let cameFrom = false; // whether there is an earlier page in this app to go back to

async function press(el) {
  el.disabled = true; // no second tap while it is working
  await run(() => ACTIONS[el.dataset.do](el));
  el.disabled = false;
}

function listen() {
  watchPictures();
  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-do]');
    if (el) press(el);
    else if (e.target === $sheet) closeSheet(); // a tap next to the sheet
  });
  // The left and right keys, and a swipe on a phone, do the same as the < and > buttons.
  const turn = (box, way) => box.querySelector(`[data-way="${way}"]:enabled`)?.click();
  document.addEventListener('keydown', (e) => {
    const way = { ArrowLeft: 'back', ArrowRight: 'next' }[e.key];
    if (way && !$sheet.open && !e.target.matches('input, textarea, select, option')) turn($main, way);
  });
  let touch = null;
  document.addEventListener('touchstart', (e) => { touch = { box: e.target.closest('[data-swipe]'), x: e.touches[0].clientX, y: e.touches[0].clientY }; }, { passive: true });
  document.addEventListener('touchend', (e) => {
    const x = e.changedTouches[0].clientX - touch.x, y = e.changedTouches[0].clientY - touch.y;
    if (touch.box && Math.abs(x) >= SWIPE && Math.abs(x) > Math.abs(y)) turn(touch.box, x < 0 ? 'next' : 'back');
  });
  document.addEventListener('input', (e) => {
    const el = e.target;
    if (el.dataset.filter) { setParam(el.dataset.filter, el.value); setParam('p', ''); fillList(); }
    if (el.dataset.search) SEARCHES[el.dataset.search](el);
    if (el.id === 'find-title') for (const line of $sheet.querySelectorAll('[data-words]')) line.hidden = !line.dataset.words.includes(plain(el.value));
    if (el.id === 'f-rating') document.getElementById('rating-words').innerHTML = ratingWords(el.value);
  });
  document.addEventListener('change', (e) => {
    const el = e.target;
    // Choosing a match in the Add form also chooses its type.
    if (el.name === 'match' && el.dataset.kind) el.form.elements.kind.value = el.dataset.kind;
    const name = el.dataset.doChange;
    if (name && (el.type !== 'file' || el.files.length)) run(() => CHANGES[name](el));
  });
  document.addEventListener('submit', async (e) => {
    const { form: name, id } = e.target.dataset;
    if (!name) return;
    e.preventDefault();
    const values = Object.fromEntries(new FormData(e.target));
    const all = [...e.target.querySelectorAll('footer button')];
    for (const b of all) b.disabled = true;
    await run(async () => {
      const keepOpen = await FORMS[name](values, id);
      if (keepOpen !== true) closeSheet();
      await reload();
    });
    for (const b of all) b.disabled = false;
  });
  addEventListener('hashchange', () => {
    places.set(shownHash, shownPlace);
    shownHash = location.hash;
    cameFrom = true;
    draw();
    scrollBack(places.get(shownHash) ?? 0);
  });
  addEventListener('resize', fillList);
  $main.addEventListener('scroll', () => { shownPlace = scrolled(); }, { passive: true });
  // Coming back to the app shows what a Shortcut or another device added.
  document.addEventListener('visibilitychange', () => { if (canRedraw()) run(reload); });
}

async function start() {
  if (navigator.serviceWorker) navigator.serviceWorker.register('sw.js').catch(() => {}); // only needed offline
  if (!config) {
    $main.innerHTML = '<p class="notice">This site is not connected to Supabase yet. Fill in supabase.config.json and build it again.</p>';
    return;
  }
  db = createClient({ ...config, storage: data.sessionStorage });
  await ensureSignedIn(db);
  data.connect(db);
  watchTips();
  listen();
  if (state.titles.length) draw(); // the saved copy first, then the newest
  if (!await run(reload)) draw();
}

start();
