import assert from 'node:assert/strict';
import { test } from 'node:test';
import { NEW_LOOK, contrast, lookValues } from '../app/own-look.js';

const READABLE = 4.5;
const STEPS = ['00', '40', '80', 'c0', 'ff'];
const COLORS = STEPS.flatMap((r) => STEPS.flatMap((g) => STEPS.map((b) => `#${r}${g}${b}`)));

test('words can be read on every pair of colors', () => {
  for (const page of COLORS) {
    for (const button of COLORS) {
      const look = lookValues({ ...NEW_LOOK, page, button });
      for (const [words, under] of [['--own-ink', '--own-page'], ['--own-link', '--own-page'], ['--own-link-ink', '--own-link'], ['--own-button-ink', '--own-button']]) {
        assert.ok(contrast(look[words], look[under]) >= READABLE, `${words} on ${under}: page ${page}, button ${button}`);
      }
    }
  }
});

test('a color that can be read is kept as it is', () => {
  const look = lookValues({ ...NEW_LOOK, page: '#000000', button: '#ffb703' });
  assert.equal(look['--own-link'], '#ffb703');
  assert.equal(look['--own-scheme'], 'dark');
  assert.equal(lookValues({ ...NEW_LOOK, page: '#ffffff' })['--own-scheme'], 'light');
});

test('the background picture is there only when you chose one', () => {
  assert.equal(lookValues(NEW_LOOK)['--own-picture'], 'none');
  assert.equal(lookValues({ ...NEW_LOOK, background: 'https://x.test/a.jpg' })['--own-picture'], 'url("https://x.test/a.jpg")');
});
