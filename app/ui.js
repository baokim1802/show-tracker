// Small building blocks shared by all pages.
import { KIND_LABEL, MAX_RATING, STATUS, STATUS_LABEL, fullTitle } from './rules.js';
import { daysBetween, lastFinished, timesWatched, today } from './stats.js';

const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ESCAPES[c]);

/** Text to search in: no capitals and no accents, so "vinh da" finds "Vĩnh Dạ". */
export const plain = (s) => String(s ?? '').normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/gi, 'd').toLowerCase();

export const showDay = (day, options = { day: 'numeric', month: 'short', year: 'numeric' }) =>
  new Intl.DateTimeFormat('en-US', { ...options, timeZone: 'UTC' }).format(new Date(`${day}T00:00:00Z`));
export const monthName = (month, style = 'long') => showDay(`2000-${String(month).padStart(2, '0')}-01`, { month: style });
export const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
export const link = (path, params) => `#/${path}?${new URLSearchParams(params)}`;
/** Words with a dot between them. Empty ones are left out. */
export const line = (...words) => words.filter(Boolean).map(esc).join(' · ');

const TOAST_MS = 4000;
let toastTimer;
export function toast(message, isError = false) {
  const el = document.getElementById('toast');
  el.textContent = message;
  el.className = isError ? 'show err' : 'show';
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.className = ''; }, TOAST_MS);
}

const sheet = () => document.getElementById('sheet');
export function openSheet(title, body) {
  sheet().innerHTML = `<header><h2>${esc(title)}</h2><button class="icon" data-do="close" aria-label="Close">✕</button></header>${body}`;
  if (!sheet().open) sheet().showModal();
  sheet().scrollTop = 0;
}
export const closeSheet = () => sheet().close();

/** Asks before something is deleted. Resolves to true or false. */
export function ask(question, yes) {
  const box = document.getElementById('ask');
  box.innerHTML = `<form method="dialog"><p>${esc(question)}</p><footer><button class="btn" value="">Keep it</button><button class="btn primary" value="yes">${esc(yes)}</button></footer></form>`;
  box.returnValue = '';
  box.showModal();
  return new Promise((resolve) => box.addEventListener('close', () => resolve(box.returnValue === 'yes'), { once: true }));
}

const loaded = new Set(); // addresses of the pictures that were on the screen before
/** A picture that fades in when it arrives. One you have seen already is there at once. */
export const picture = (url) => `<img src="${esc(url)}" alt="" referrerpolicy="no-referrer" ${loaded.has(url) ? 'class="here" decoding="sync"' : 'loading="lazy"'}>`;
export function watchPictures() {
  document.addEventListener('load', ({ target }) => { // pictures do not pass this event on, so it is caught on the way down
    if (target.tagName !== 'IMG') return;
    loaded.add(target.getAttribute('src'));
    target.classList.add('here');
  }, true);
  document.addEventListener('error', ({ target }) => target.classList?.add('missing'), true);
}

const SHADES = 6;
/** One of the drawn poster colors, always the same one for the same text. */
const shadeOf = (text) => `shade${[...text].reduce((n, c) => n + c.codePointAt(0), 0) % SHADES}`;
/** A poster, or a drawn one with the name while there is no picture. `corner` is drawn on top of it. */
export const poster = (title, corner = '') => (title.poster_url
  ? `<span class="poster">${picture(title.poster_url)}${corner}</span>`
  : `<span class="poster drawn ${shadeOf(title.title)}"><i>${esc(KIND_LABEL[title.kind])}</i><b>${esc(title.title)}</b>${corner}</span>`);

const PERCENT = 100;
/** Five stars filled as far as the rating goes: 8.5 out of 10 fills four and a quarter. */
export const stars = (rating) => (rating === null ? '' : `<span class="stars" role="img" aria-label="${rating} out of ${MAX_RATING}" style="--fill:${(rating / MAX_RATING) * PERCENT}%">★★★★★</span>`);

export const titleLink = (title, inner, cls = '') => `<a class="${cls}" href="#/title/${title.id}">${inner}</a>`;

/** When you watched it: the last day, the day you are on, or its status. */
export function whenWatched(title) {
  const open = title.watches.find((w) => !w.finished_on);
  if (title.status === STATUS.WATCHING && open) return `Day ${daysBetween(open.started_on, today())}`;
  if (title.status !== STATUS.WATCHED || !lastFinished(title)) return STATUS_LABEL[title.status];
  const times = timesWatched(title);
  return showDay(lastFinished(title)) + (times > 1 ? `, ${times} times` : '');
}

/** A full, round heart in the color of the text around it. */
export const HEART = '<svg class="heart-shape" viewBox="0 0 24 24"><path d="M12 21c-.6 0-1.1-.2-1.6-.6C5.6 16.4 1.3 13 1.3 8.5 1.3 5.3 3.8 2.9 6.9 2.9c2.1 0 4 1.1 5.1 2.8 1.1-1.7 3-2.8 5.1-2.8 3.1 0 5.6 2.4 5.6 5.6 0 4.5-4.3 7.9-9.1 11.9-.5.4-1 .6-1.6.6z"/></svg>';
/** The heart of a title on your favorites list. */
export const FAVORITE_HEART = `<i class="fav-heart" aria-hidden="true">${HEART}</i> `;
const SITE = { TMDB: 'TMDB', IMDB: 'IMDb', ROTTEN: 'Rotten Tomatoes', METACRITIC: 'Metacritic' };
const TOMATO = '<svg class="tomato" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="9.6" r="6"/><path d="M8 5.4 4.4 3.2l.9 2.4-2.7.7L8 7.7l5.4-1.4-2.7-.7.9-2.4z"/></svg>';
/** What stands in front of a site's score: a yellow label for IMDb, a tomato for Rotten Tomatoes, a round M for Metacritic, the name for TMDB. */
const MARK = {
  [SITE.TMDB]: SITE.TMDB,
  [SITE.IMDB]: `<span class="mark imdb">${SITE.IMDB}</span>`,
  [SITE.ROTTEN]: TOMATO,
  [SITE.METACRITIC]: '<span class="mark metacritic">M</span>',
};
/** A site's score with its mark. Pointing at it shows the name of the site. */
export const siteScore = (site, score, cls = '') => `<small class="${cls}" data-tip="${site}">${MARK[site]} <span class="num">${score}</span></small>`;
const PERCENT_SIGN = '%';
const hasScore = (score) => score !== null && score !== undefined;
/** The scores a title has on other sites, as [site, score] with the ones it does not have left out. */
export const siteScores = (title) => [
  [SITE.IMDB, title.imdb_score],
  [SITE.ROTTEN, title.rotten_score, PERCENT_SIGN],
  [SITE.METACRITIC, title.metacritic_score],
  [SITE.TMDB, title.tmdb_score],
].filter(([, score]) => hasScore(score)).map(([site, score, unit = '']) => [site, `${score}${unit}`]);
/** The scores on IMDb and Rotten Tomatoes, in the bottom corners of a poster. A title that has neither shows its score on TMDB. */
function posterScores(title) {
  const corner = (side, site, score, unit = '') => (hasScore(score) ? siteScore(site, `${score}${unit}`, `grade site ${side}`) : '');
  const known = corner('left', SITE.ROTTEN, title.rotten_score, PERCENT_SIGN) + corner('right', SITE.IMDB, title.imdb_score);
  return known || corner('right', SITE.TMDB, title.tmdb_score);
}
/** A poster with its scores on other sites. */
export const scoredPoster = (title) => poster(title, posterScores(title));
/** A poster with your own rating in the top corner and its scores on other sites. */
export const ratedPoster = (title) => poster(title, `${title.rating === null ? '' : `<span class="grade">${title.rating}</span>`}${posterScores(title)}`);
/** A poster with the name, your rating and the date under it. `note` replaces the date. */
export const card = (title, note = whenWatched(title)) => titleLink(title, `${ratedPoster(title)}${title.status === STATUS.WATCHING ? '<em class="on-air">Watching</em>' : ''}
  <span class="info"><strong>${title.favorite ? FAVORITE_HEART : ''}${esc(fullTitle(title))}</strong>${stars(title.rating)}<small>${esc(note)}</small></span>`, 'card');

const ARROW = { BACK: 'M10 2 4 8l6 6', ON: 'm6 2 6 6-6 6' };
const arrowIcon = (shape) => `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="${shape}"/></svg>`;
/** A round < or > button that sets `name` in the address to `value`. */
export const arrow = (name, value, label, enabled = true, next = false) => `<button class="arrow" data-do="set" data-way="${next ? 'next' : 'back'}" data-name="${name}" data-value="${value}" aria-label="${label}" title="${label}" ${enabled ? '' : 'disabled'}>${arrowIcon(next ? ARROW.ON : ARROW.BACK)}</button>`;
/** A round < button that goes to the page you came from. */
export const BACK_BUTTON = `<button class="arrow back" data-do="back" aria-label="Back" title="Back">${arrowIcon(ARROW.BACK)}</button>`;

/** A link with two arrows that point outward. It opens the whole list. */
export const expandLink = (href, label) => `<a class="icon" href="${href}" aria-label="${label}" title="${label}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 4h6v6M20 4l-7 7M10 20H4v-6M4 20l7-7"/></svg></a>`;

export const empty = (text) => `<p class="empty">${text}</p>`;

export const chips = (items, href) => items.map((x) => (href ? `<a class="chip" href="${esc(href(x))}">${esc(x)}</a>` : `<span class="chip">${esc(x)}</span>`)).join('');

// ---------- form fields ----------

const STAR = ' <span class="star" aria-hidden="true">*</span>';

/** A labelled field. Required ones get a red star after the title. */
export function field(label, name, { value = '', type = 'text', required = false, attrs = '', hint = '' } = {}) {
  const shared = `id="f-${name}" name="${name}" ${required ? 'required' : ''} ${attrs}`;
  const input = type === 'textarea' ? `<textarea ${shared} rows="4">${esc(value)}</textarea>` : `<input type="${type}" ${shared} value="${esc(value)}">`;
  return `<div class="field"><label for="f-${name}">${esc(label)}${required ? STAR : ''}</label>${input}${hint ? `<small>${hint}</small>` : ''}</div>`;
}

export function select(label, name, options, value = '') {
  const items = options.map(([v, text]) => `<option value="${esc(v)}" ${String(v) === String(value ?? '') ? 'selected' : ''}>${esc(text)}</option>`).join('');
  return `<div class="field"><label for="f-${name}">${esc(label)}</label><select id="f-${name}" name="${name}">${items}</select></div>`;
}

/** Round buttons to choose one of a few values. */
export const choice = (label, name, options, value = '', { required = false, attrs = '' } = {}) => `<fieldset class="field"><legend>${esc(label)}${required ? STAR : ''}</legend><div class="row">${options.map(([v, text]) => `<label class="chip"><input type="radio" name="${name}" value="${esc(v)}" ${v === value ? 'checked' : ''} ${required ? 'required' : ''} ${attrs}>${esc(text)}</label>`).join('')}</div></fieldset>`;

export const suggestions = (id, items) => `<datalist id="${id}">${items.map((x) => `<option value="${esc(x)}">`).join('')}</datalist>`;

export const STATUSES = [STATUS.WATCHING, STATUS.WATCHLIST, STATUS.WATCHED, STATUS.STOPPED].map((s) => [s, STATUS_LABEL[s]]);

/** "a, b" -> ['a', 'b'] */
export const splitList = (text) => [...new Set(text.split(',').map((x) => x.trim()).filter(Boolean))];
