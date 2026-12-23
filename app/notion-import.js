// Turns a Notion "Markdown & CSV" export of the Movies & Shows Tracker into rows for the database.
// Every Notion page is one .md file: its name ends with the page's id, the first line is the title,
// then come the properties ("Type: Movie"), then the text of the page.
import { KIND, STATUS, splitPart } from './rules.js';

const FOLDER = { TITLES: 'Movies TV Series', LISTS: 'Collections' };
const STATUS_FROM_NOTION = { Watched: STATUS.WATCHED, Watching: STATUS.WATCHING, "Didn't finish": STATUS.STOPPED };
const KIND_FROM_NOTION = { Movie: KIND.MOVIE, 'TV Shows': KIND.SHOW };
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const PAGE_FILE = /([^/]+)\/[^/]*\b([0-9a-f]{32})\.md$/;
const LINK_TO_PAGE = /\s*\([^()]*[0-9a-f]{32}\.md\),?\s*/; // what Notion writes after the name of a linked page

const numberOf = (v) => (v ? Number(v) : null);
const textOf = (v) => v?.trim() || null;
/** Ids of the pages a relation points to: "Netflix (../Streaming%20Service/Netflix%2025df….md), …". */
const linksOf = (v) => [...(v || '').matchAll(/([0-9a-f]{32})\.md\)/g)].map((m) => m[1]);
/** Names of the pages a relation points to. */
const namesOf = (v) => [...new Set((v || '').split(LINK_TO_PAGE).map((x) => x.trim()).filter(Boolean))];

function dayOf(value) {
  const [, month, day, year] = value.match(/^(\w+) (\d+), (\d{4})$/) || [];
  const index = MONTHS.indexOf(month);
  if (index < 0) throw new Error(`I can't read the date "${value}".`);
  return `${year}-${String(index + 1).padStart(2, '0')}-${day.padStart(2, '0')}`;
}

function parsePage(text) {
  const lines = text.replace(/\r/g, '').split('\n');
  const title = lines[0].replace(/^# /, '').trim();
  const props = {};
  let i = 1;
  while (i < lines.length && !lines[i].trim()) i++;
  // The properties end at the first empty line. After that a line like "My thoughts: good" is your own text.
  for (; i < lines.length; i++) {
    const m = lines[i].match(/^([A-Z][\w /-]*): (.*)$/);
    if (!m) break;
    props[m[1]] = m[2];
  }
  return { title, props, body: lines.slice(i).join('\n').trim() };
}

/** Splits a page's text into its pictures (paths inside the zip) and the rest. */
function splitBody(body, folder) {
  const photos = [];
  const notes = body.replace(/!\[[^\]]*\]\(([^)]+)\)/g, (all, link) => {
    if (/^https?:/.test(link)) return all;
    photos.push(`${folder}/${decodeURIComponent(link)}`);
    return '';
  });
  return { photos, notes: notes.trim() };
}

async function readPages(files) {
  const pages = Object.fromEntries(Object.values(FOLDER).map((f) => [f, []]));
  for (const file of files) {
    const [, folder, id] = file.name.match(PAGE_FILE) || [];
    if (!pages[folder]) continue;
    const page = parsePage(new TextDecoder().decode(await file.bytes()));
    pages[folder].push({ id, folder: file.name.slice(0, file.name.lastIndexOf('/')), ...page });
  }
  for (const list of Object.values(pages)) list.sort((a, b) => (a.id < b.id ? -1 : 1)); // the same order every time
  return pages;
}

/** The dates of one page as a watch, or null when the page has none. */
function watchOf(dates, status) {
  if (!dates) return null;
  const [first, last] = dates.split(' → ').map(dayOf);
  if (status === STATUS.WATCHING) return { started_on: first, finished_on: null, dropped: false };
  if (status === STATUS.STOPPED) return { started_on: first, finished_on: last ?? first, dropped: true };
  return { started_on: last ? first : null, finished_on: last ?? first, dropped: false };
}

/**
 * Reads the export and compares it with what is already in the tracker.
 * `known` has the Notion ids of rows imported before: { lists, titles }, each a Map of notion id -> row id.
 * Returns { data, photos, skipped, warnings }. `photos` lists the pictures to upload first: [{ title, file }].
 */
export async function readNotionExport(files, known) {
  const pages = await readPages(files);
  if (!pages[FOLDER.TITLES].length) throw new Error('I found no movies or shows in this file. Export the "Movies & Shows Tracker" page as Markdown & CSV, with subpages.');
  const warnings = [];
  const data = { lists: [], titles: [], watches: [], list_titles: [] };
  const photos = [];
  let skipped = 0;

  // Gives every page a row id. Pages imported before keep theirs and are not imported again.
  const rowIds = {};
  const take = (kind, list) => {
    rowIds[kind] = new Map(known[kind]);
    return list.filter((p) => {
      if (known[kind].has(p.id)) { skipped++; return false; }
      rowIds[kind].set(p.id, crypto.randomUUID());
      return true;
    });
  };

  for (const p of take('lists', pages[FOLDER.LISTS])) data.lists.push({ id: rowIds.lists.get(p.id), notion_id: p.id, name: p.title });

  for (const p of take('titles', pages[FOLDER.TITLES])) {
    const id = rowIds.titles.get(p.id);
    const status = STATUS_FROM_NOTION[p.props.Status];
    const kind = KIND_FROM_NOTION[p.props.Type];
    if (!status) throw new Error(`"${p.title}" has a status I don't know: ${p.props.Status}`);
    if (!kind) throw new Error(`"${p.title}" has a type I don't know: ${p.props.Type}`);
    const body = splitBody(p.body, p.folder);
    for (const path of body.photos) {
      const file = files.find((f) => f.name.normalize('NFC') === path.normalize('NFC'));
      if (file) photos.push({ title: id, file });
      else warnings.push(`A picture in "${p.title}" is missing from the export.`);
    }
    const name = splitPart(p.title);
    data.titles.push({
      id, notion_id: p.id, title: name.title, kind, status, watched_part: name.part,
      rating: numberOf(p.props.Rating), language: textOf(p.props.Language), service: namesOf(p.props['Streaming on'])[0] ?? null,
      genres: namesOf(p.props.Genres), release_year: numberOf(p.props['Release Year']), notes: body.notes, photos: [],
    });

    const watch = watchOf(p.props['Date Watched'], status);
    if (watch) data.watches.push({ title_id: id, ...watch });
    else if (status === STATUS.WATCHED) warnings.push(`"${p.title}" is watched but has no date, so it is not counted in any year.`);
    for (const list of linksOf(p.props.Collections)) {
      if (rowIds.lists.has(list)) data.list_titles.push({ list_id: rowIds.lists.get(list), title_id: id });
    }
  }
  return { data, photos, skipped, warnings };
}
