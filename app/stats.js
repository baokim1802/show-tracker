// Counts for the pages. Everything is worked out from the titles and their watches.
const DAY_MS = 86400000;
export const MONTHS_IN_YEAR = 12;

/** Today as YYYY-MM-DD in this device's time zone. */
export const today = () => new Intl.DateTimeFormat('en-CA').format(new Date());
export const yearOf = (day) => Number(day.slice(0, 4));
export const monthOf = (day) => Number(day.slice(5, 7)); // 1 to 12
const time = (day) => Date.parse(`${day}T00:00:00Z`);
/** How many days a watch took, counting the first and the last day. */
export const daysBetween = (from, to) => Math.round((time(to) - time(from)) / DAY_MS) + 1;

/** Every watch you finished, newest first: [{ title, watch }]. A title watched twice is there twice. One you stopped is not there. */
export function finishedWatches(titles) {
  return titles
    .flatMap((title) => title.watches.filter((w) => w.finished_on && !w.dropped).map((watch) => ({ title, watch })))
    .sort((a, b) => b.watch.finished_on.localeCompare(a.watch.finished_on));
}

export const watchesInYear = (finished, year) => finished.filter(({ watch }) => yearOf(watch.finished_on) === year);
export const yearsOf = (finished) => [...new Set(finished.map(({ watch }) => yearOf(watch.finished_on)))].sort((a, b) => b - a);
export const ofKind = (finished, kind) => finished.filter(({ title }) => title.kind === kind);

/** Counts names: [[name, count]], most first. */
export function tally(names) {
  const counts = new Map();
  for (const n of names) counts.set(n, (counts.get(n) || 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1] || String(a[0]).localeCompare(String(b[0])));
}

export const average = (numbers) => (numbers.length ? numbers.reduce((a, b) => a + b, 0) / numbers.length : null);

/** The middle number when they are sorted, so a few very large ones do not change it much. Null for an empty list. */
export function median(numbers) {
  const sorted = numbers.toSorted((a, b) => a - b);
  const half = Math.floor(sorted.length / 2);
  return average(sorted.length % 2 ? [sorted[half]] : sorted.slice(half - 1, half + 1));
}

/** The newest day you finished a title, or '' when you never did. */
export const lastFinished = (title) => title.watches.find((w) => w.finished_on && !w.dropped)?.finished_on ?? '';
/** The newest day you did anything with a title: finished it, stopped it or started it. */
export const lastSeen = (title) => title.watches[0]?.finished_on ?? title.watches[0]?.started_on ?? '';
/** How many times you watched a title to the end. */
export const timesWatched = (title) => title.watches.filter((w) => w.finished_on && !w.dropped).length;
