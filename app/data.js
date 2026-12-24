// Your tracker in memory, and every change to it. A copy stays on this device so the app opens offline.
import { API_FUNCTION, IMAGE_BUCKET, LOOKUP, MAX_IMAGE_BYTES, SCORES, STATUS, splitPart, titleCase } from './rules.js';
import { NEW_LOOK } from './own-look.js';
import { lastSeen, today } from './stats.js';

const COPY = 'show:data';
const SESSION = 'show:session';

export const TABLE = { TITLES: 'show_titles', WATCHES: 'show_watches', LISTS: 'show_lists', LIST_TITLES: 'show_list_titles', KEYS: 'show_api_keys' };
const NO_DATA = { titles: [], watches: [], lists: [], listTitles: [] };

export const sessionStorage = {
  load() { try { return JSON.parse(localStorage.getItem(SESSION)); } catch { return null; } },
  save(s) { if (s) localStorage.setItem(SESSION, JSON.stringify(s)); else localStorage.removeItem(SESSION); },
};

let db;
let raw = NO_DATA;
export const state = { titles: [], lists: [], offline: false };

export function connect(client) {
  db = client;
  try { raw = { ...NO_DATA, ...JSON.parse(localStorage.getItem(COPY)) }; } catch { raw = NO_DATA; }
  link();
}

/** Connects the rows: every title gets its watches and its lists, every list its titles. */
function link() {
  const lists = new Map(raw.lists.map((l) => [l.id, { ...l, titles: [] }]));
  const titles = new Map(raw.titles.map((t) => [t.id, { ...t, watches: [], lists: [] }]));
  for (const w of raw.watches) titles.get(w.title_id)?.watches.push(w);
  for (const t of titles.values()) t.watches.sort((x, y) => (y.finished_on ?? '9999').localeCompare(x.finished_on ?? '9999')); // an open watch first, then the newest
  for (const { list_id, title_id } of raw.listTitles) {
    const list = lists.get(list_id), title = titles.get(title_id);
    if (!list || !title) continue;
    list.titles.push(title);
    title.lists.push(list);
  }
  state.titles = [...titles.values()].sort((a, b) => b.created_at.localeCompare(a.created_at) || a.title.localeCompare(b.title));
  state.lists = [...lists.values()].sort((a, b) => a.created_at.localeCompare(b.created_at) || a.name.localeCompare(b.name));
}

const keepCopy = () => { try { localStorage.setItem(COPY, JSON.stringify(raw)); } catch { /* storage is full: the app still works online */ } };

/** Loads everything from the account. Offline, the copy on this device stays in use. */
export async function refresh() {
  try {
    const all = (table, order = 'id') => db.select(table, `select=*&order=${order}`);
    const [titles, watches, lists, listTitles] = await Promise.all([all(TABLE.TITLES), all(TABLE.WATCHES), all(TABLE.LISTS), all(TABLE.LIST_TITLES, 'list_id,title_id')]);
    raw = { titles, watches, lists, listTitles };
    state.offline = false;
    keepCopy();
    link();
  } catch (err) {
    if (err.status) throw err;
    state.offline = true;
  }
}

export const titleById = (id) => state.titles.find((t) => t.id === id);
/** Titles the automatic lookup has not tried yet. Ones it could not find are left out: choose those yourself with "Find details". */
export const missingDetails = () => state.titles.filter((t) => t.lookup_status === LOOKUP.NONE);
/** Titles with details whose scores on IMDb, Rotten Tomatoes and Metacritic were not asked for yet. */
export const missingScores = () => state.titles.filter((t) => t.lookup_status === LOOKUP.DONE && t.scores_status === SCORES.NONE);
/** What you are watching, the one you started last first. */
export const watching = () => state.titles.filter((t) => t.status === STATUS.WATCHING).sort((a, b) => lastSeen(b).localeCompare(lastSeen(a)));

// ---------- changes ----------

export async function signOut() {
  await db.signOut();
  localStorage.removeItem(COPY);
}

/** Adds a title. "Squid Game (S1-2)" is saved as Squid Game with S1-2 as what you watched. */
export function addTitle({ title, kind, status, day, service }) {
  const name = splitPart(titleCase(title));
  return db.rpc('show_add', { p_user: db.user.id, p_title: name.title, p_kind: kind, p_status: status, p_day: day, p_part: name.part, p_service: service });
}

export const setStatus = (id, status, day = today()) => db.rpc('show_set_status', { p_title: id, p_status: status, p_day: day });
export const saveWatch = (title, watch, started, finished, dropped) => db.rpc('show_save_watch', { p_watch: watch, p_title: title, p_started: started, p_finished: finished, p_dropped: dropped });
export const setListTitles = (list, titles) => db.rpc('show_set_list', { p_list: list, p_titles: titles });
/** Puts titles on your favorites list and takes titles off it. Both are lists of title ids. */
export const setFavorites = (marked, unmarked) => db.rpc('show_set_favorites', { p_with: marked, p_without: unmarked });
export const setTitleLists = (title, lists) => db.rpc('show_set_title_lists', { p_title: title, p_lists: lists });

/** Moves a title back to Watching. Its last watch goes on: the first day stays and the last day is removed. Returns true when there was one. */
export async function backToWatching(title) {
  const [last] = title.watches; // an open watch comes first
  const wasClosed = Boolean(last?.finished_on);
  if (wasClosed) await saveWatch(title.id, last.id, last.started_on ?? today(), null, false);
  else await setStatus(title.id, STATUS.WATCHING);
  return wasClosed;
}

/** Adds a row, or changes the one with this id. */
export const saveRow = (table, id, values) => (id ? db.update(table, `id=eq.${id}`, values) : db.insert(table, values));
export const removeRow = (table, id) => db.remove(table, `id=eq.${id}`);

/** Titles in The Movie Database that match the text. `kind` limits them to movies or to shows. */
export const searchCatalog = async (search, kind) => (await db.invoke(API_FUNCTION, { search, kind })).results;
/** Fills in a title's details and pictures: from the catalog entry you chose, or from the best match for its name. */
export const lookUp = (titleId, tmdbId) => db.invoke(API_FUNCTION, { titleId, tmdbId });
/** Asks for a title's scores on IMDb, Rotten Tomatoes and Metacritic. */
export const lookUpScores = (titleId) => db.invoke(API_FUNCTION, { titleId, scores: true });
/** Other posters and scene pictures of a title: { posters, backdrops }. */
export const otherPictures = (titleId) => db.invoke(API_FUNCTION, { titleId, pictures: true });

const GIF = { type: 'image/gif', ext: 'gif' };
const WEBP = { type: 'image/webp', ext: 'webp' };
const HEADER_BYTES = 21;
const WEBP_FLAGS_AT = 20; // the place in a WebP file that says whether it moves
const WEBP_MOVES = 0x02;
const BYTES_PER_MB = 1024 * 1024;

/** The kind of a moving picture, or null for a still one. Read from the file itself, because its name can be wrong. */
async function movingKind(file) {
  const bytes = new Uint8Array(await file.slice(0, HEADER_BYTES).arrayBuffer());
  const text = String.fromCharCode(...bytes);
  if (text.startsWith('GIF8')) return GIF;
  return text.startsWith('RIFF') && text.slice(8, 16) === 'WEBPVP8X' && bytes[WEBP_FLAGS_AT] & WEBP_MOVES ? WEBP : null;
}

const JPEG = { type: 'image/jpeg', ext: 'jpg' };
const PNG = { type: 'image/png', ext: 'png' };
/** How large a still picture is kept, and as what kind of file. A friend is a PNG, so the clear parts around it stay clear. */
export const SHAPE = { PHOTO: { ...JPEG, maxSide: 1200 }, FRIEND: { ...PNG, maxSide: 400 }, BACKGROUND: { ...JPEG, maxSide: 2000 } };

/** Saves a picture in your account. Still pictures are made smaller; moving pictures are saved as they are, because making them smaller would stop them. */
export async function uploadImage(file, shape = SHAPE.PHOTO) {
  const moving = await movingKind(file);
  if (moving && file.size > MAX_IMAGE_BYTES) throw new Error(`This moving picture is ${(file.size / BYTES_PER_MB).toFixed(1)} MB. Choose one of ${MAX_IMAGE_BYTES / BYTES_PER_MB} MB or less.`);
  const picture = moving ? new Blob([file], { type: moving.type }) : await smallerPicture(file, shape);
  return db.upload(IMAGE_BUCKET, `${db.user.id}/${crypto.randomUUID()}.${(moving ?? shape).ext}`, picture);
}

/** Deletes pictures that are stored in your account. Links to other websites are left alone. */
export async function removeImages(urls) {
  for (const url of urls) {
    const path = url?.split(`/${IMAGE_BUCKET}/`)[1];
    if (path) await db.removeFile(IMAGE_BUCKET, path).catch(() => {}); // an orphaned picture does no harm
  }
}

const JPEG_QUALITY = 0.85;
/** Makes a picture as small as its shape asks for. Throws when this browser can't open the file. */
async function smallerPicture(file, { maxSide, type }) {
  let bitmap;
  try { bitmap = await createImageBitmap(file); } catch { throw new Error(`This browser can't open "${file.name ?? 'the picture'}". Use a JPG or PNG.`); }
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const canvas = Object.assign(document.createElement('canvas'), { width: Math.round(bitmap.width * scale), height: Math.round(bitmap.height * scale) });
  canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return new Promise((resolve) => canvas.toBlob(resolve, type, JPEG_QUALITY));
}

// ---------- settings ----------

export const DEFAULT_NAME = 'Now Showing';
export const MAX_NAME = 30;
const NAME_KEY = 'show_tracker_name'; // the account is shared with other apps, so the name says which one it is for
export const trackerName = () => db.user?.data?.[NAME_KEY] || DEFAULT_NAME;
export const DEFAULT_FAVORITES_TITLE = 'Favorites';
const FAVORITES_TITLE_KEY = 'show_tracker_favorites_title';
/** The name of the list of titles you choose yourself. */
export const favoritesTitle = () => db.user?.data?.[FAVORITES_TITLE_KEY] || DEFAULT_FAVORITES_TITLE;
/** An empty name goes back to the usual one. */
export const saveNames = (tracker, favorites) => db.setUserData({ [NAME_KEY]: tracker, [FAVORITES_TITLE_KEY]: favorites });

// The look of the whole app. The names are also used in themes.css.
export const THEME = { PREMIERE: 'premiere', NOIR: 'noir', NEON: 'neon', MATINEE: 'matinee', DRIVE_IN: 'drive-in', OWN: 'own' };
const THEME_KEY = 'show_tracker_theme';
export const theme = () => {
  const saved = db.user?.data?.[THEME_KEY];
  return Object.values(THEME).includes(saved) ? saved : THEME.PREMIERE;
};
export const chooseTheme = (name) => db.setUserData({ [THEME_KEY]: name });

// The look you make yourself.
export const DEFAULT_LOOK_NAME = 'My own';
export const MAX_FRIENDS = 6; // these settings travel with every request, so the list stays short
const OWN_LOOK_KEY = 'show_tracker_own_look';
/** Its name, its two colors, the pictures that walk by ({ url, turned }) and the picture behind the page. */
export const ownLook = () => ({ ...NEW_LOOK, ...db.user?.data?.[OWN_LOOK_KEY] });
export const saveOwnLook = (changes) => db.setUserData({ [OWN_LOOK_KEY]: { ...ownLook(), ...changes } });
/** Saves its name and colors, and puts it on. */
export const wearOwnLook = (changes) => db.setUserData({ [OWN_LOOK_KEY]: { ...ownLook(), ...changes }, [THEME_KEY]: THEME.OWN });

export const apiKeys = () => db.select(TABLE.KEYS, 'select=id,name,created_at,last_used_at&order=created_at,id');
export const functionUrl = (baseUrl) => `${baseUrl.replace(/\/+$/, '')}/functions/v1/${API_FUNCTION}`;

/** Notion ids already in the tracker, so a second import only adds what is new. */
export const importedBefore = () => Object.fromEntries(['lists', 'titles'].map((k) =>
  [k, new Map(raw[k].filter((r) => r.notion_id).map((r) => [r.notion_id, r.id]))]));
export const importRows = (data) => db.rpc('show_import', { p_data: data });
export const backup = () => JSON.stringify({ savedAt: new Date().toISOString(), ...raw }, null, 2);
