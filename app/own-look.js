// The look you make yourself: its colors, worked out from the two you choose. Words stay readable on every color.

export const NEW_LOOK = { name: '', page: '#14213d', button: '#ffb703', friends: [], background: null };

const LIGHT_INK = '#ffffff', DARK_INK = '#000000'; // one of the two can be read on any color
const READABLE = 4.5; // the least contrast for words, from the web accessibility rules (WCAG)
const MIX_STEP = 0.1;
const MAX_CHANNEL = 255;

const channels = (color) => [1, 3, 5].map((at) => parseInt(color.slice(at, at + 2), 16));
const toHex = (values) => `#${values.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`;
const mix = (from, to, share) => { const goal = channels(to); return toHex(channels(from).map((v, i) => v + (goal[i] - v) * share)); };

/** How bright a color looks, from 0 (black) to 1 (white), by the formula of WCAG. */
function brightness(color) {
  const [r, g, b] = channels(color).map((v) => v / MAX_CHANNEL).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(one, other) {
  const [low, high] = [brightness(one), brightness(other)].sort((a, b) => a - b);
  return (high + 0.05) / (low + 0.05);
}

/** White or dark words, whichever is easier to read on this color. */
const inkOn = (color) => (contrast(LIGHT_INK, color) >= contrast(DARK_INK, color) ? LIGHT_INK : DARK_INK);

/** The color itself when words in it can be read on the page, or else the nearest one that can. */
function readableOn(page, color) {
  const ink = inkOn(page);
  for (let share = 0; share < 1; share += MIX_STEP) {
    const tried = mix(color, ink, share);
    if (contrast(tried, page) >= READABLE) return tried;
  }
  return ink;
}

/** The values that themes.css uses for this look. */
export function lookValues({ page, button, background }) {
  const ink = inkOn(page), link = readableOn(page, button);
  return {
    '--own-scheme': ink === LIGHT_INK ? 'dark' : 'light',
    '--own-page': page, '--own-ink': ink,
    '--own-link': link, '--own-link-ink': inkOn(link),
    '--own-button': button, '--own-button-ink': inkOn(button),
    '--own-picture': background ? `url(${JSON.stringify(background)})` : 'none',
  };
}
