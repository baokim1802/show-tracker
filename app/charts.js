// Charts drawn with plain HTML. Every chart has a table with the same numbers under it.
import { esc } from './ui.js';

const PERCENT = 100;

const table = (head, rows) => `<details class="numbers"><summary>Show as a table</summary><table>
  <thead><tr>${head.map((h) => `<th>${esc(h)}</th>`).join('')}</tr></thead>
  <tbody>${rows.map((r) => `<tr>${r.map((v) => `<td>${esc(v)}</td>`).join('')}</tr>`).join('')}</tbody></table></details>`;

const figure = (title, body) => `<figure class="chart"><figcaption>${esc(title)}</figcaption>${body}</figure>`;

/**
 * Columns made of parts on top of each other. `groups` is [{ label, name, counts }]: a short label for the axis,
 * the full name, and one number for each entry of `series`, which is [[name, color class]].
 */
export function stackedColumns(title, groups, series) {
  const total = (g) => g.counts.reduce((a, b) => a + b, 0);
  const most = Math.max(1, ...groups.map(total));
  const used = series.map((s, i) => [...s, i]).filter(([, , i]) => groups.some((g) => g.counts[i]));
  const legend = used.length > 1 ? `<div class="legend">${used.map(([name, color]) => `<span><i class="${color}"></i>${esc(name)}</span>`).join('')}</div>` : '';
  const column = (g) => {
    const tip = [g.name, ...used.filter(([, , i]) => g.counts[i]).map(([name, , i]) => `${name}: ${g.counts[i]}`)].join('\n');
    return `<div class="col" tabindex="0" data-tip="${esc(tip)}"><b>${total(g) || ''}</b><div class="stack" style="height:${(total(g) / most) * PERCENT}%">${used.map(([, color, i]) => (g.counts[i] ? `<i class="${color}" style="flex-grow:${g.counts[i]}"></i>` : '')).reverse().join('')}</div></div>`;
  };
  return figure(title, `${legend}<div class="cols">${groups.map(column).join('')}</div>
    <div class="axis">${groups.map((g) => `<span>${esc(g.label)}</span>`).join('')}</div>
    ${table(['', ...used.map(([name]) => name), 'Total'], groups.map((g) => [g.name, ...used.map(([, , i]) => g.counts[i]), total(g)]))}`);
}

/** Horizontal bars, longest first. `rows` is [[name, count]]; `href` makes the names links. */
export function bars(title, rows, href) {
  if (!rows.length) return '';
  const top = Math.max(...rows.map(([, n]) => n));
  return figure(title, `<div class="bars">${rows.map(([name, n]) => `
    <div class="bar"><span>${href ? `<a href="${esc(href(name))}">${esc(name)}</a>` : esc(name)}</span><b>${n}</b>
      <i class="c1" style="width:${(n / top) * PERCENT}%"></i></div>`).join('')}</div>`);
}

/** Shows a small box with the numbers when you point at, tap or focus a mark. */
export function watchTips() {
  const tip = document.getElementById('tip');
  const show = (e) => {
    const mark = e.target.closest?.('[data-tip]');
    tip.hidden = !mark;
    if (!mark) return;
    tip.textContent = mark.dataset.tip;
    const box = mark.getBoundingClientRect();
    const left = box.left + box.width / 2 - tip.offsetWidth / 2;
    tip.style.left = `${Math.max(8, Math.min(left, innerWidth - tip.offsetWidth - 8))}px`;
    tip.style.top = `${Math.max(8, box.top - tip.offsetHeight - 6)}px`;
  };
  document.addEventListener('pointerover', show);
  document.addEventListener('focusin', show);
  document.addEventListener('scroll', () => { tip.hidden = true; }, { passive: true, capture: true });
}
