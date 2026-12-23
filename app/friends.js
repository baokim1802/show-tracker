// The little friend of each look. It crosses the bottom of the screen now and then, and stops halfway to look around. How it moves is in friends.css.
import { THEME } from './data.js';
import { HEART } from './ui.js';

const SIZE = 130; // pixels a friend takes from left to right, the same as in friends.css
const FIRST_VISIT_MS = 1500; // after the page opens or the look changes
const REST_MS = 25000; // between two visits
const STOP_MS = 2600;
const FOUND_GAP = 110; // pixels between the things along the way, such as coins and paw prints
const SECOND = 1000;
const GONE = 'friend-out'; // the animation in friends.css that ends a visit

/** Draws a picture from rows of letters: every letter is one square in the color `colors` gives it, and a dot is empty. */
const pixels = (rows, colors, top = 0) => Object.entries(colors).map(([letter, color]) => {
  const squares = rows.flatMap((row, y) => [...row].map((c, x) => (c === letter ? `M${x} ${y + top}h1v1h-1z` : ''))).join('');
  return squares && `<path fill="${color}" d="${squares}"/>`;
}).join('');

// ---------- Premiere: a mouse that shows people to their seats ----------

const MOUSE = `<svg viewBox="0 0 130 100">
  <defs><linearGradient id="beam"><stop stop-color="#ffe9a8" stop-opacity=".75"/><stop offset="1" stop-color="#ffe9a8" stop-opacity="0"/></linearGradient></defs>
  <path class="tail" d="M42 84C24 92 10 82 17 70c5-8 14-3 10 4" fill="none" stroke="#e8a79b" stroke-width="4" stroke-linecap="round"/>
  <g class="leg"><path d="M50 84v8" stroke="#2b1a3d" stroke-width="9"/><ellipse cx="53" cy="95" rx="10" ry="5" fill="#e8a79b"/></g>
  <g class="leg other"><path d="M68 84v8" stroke="#2b1a3d" stroke-width="9"/><ellipse cx="71" cy="95" rx="10" ry="5" fill="#e8a79b"/></g>
  <g class="body">
    <path d="M39 87c-2-22 6-33 20-33s22 11 20 33q-20 5-40 0z" fill="#c62a3a"/><path d="M39.2 84q20 5 39.8 0" fill="none" stroke="#e9b949" stroke-width="3"/>
    <path d="M62 58v26" stroke="#8f1626" stroke-width="1.5"/><g fill="#ffd977"><circle cx="57" cy="66" r="2"/><circle cx="57" cy="75" r="2"/><circle cx="67" cy="66" r="2"/><circle cx="67" cy="75" r="2"/></g>
    <g class="head">
      <g fill="#cdb5a2"><circle cx="37" cy="24" r="14"/><circle cx="82" cy="22" r="14"/><ellipse cx="61" cy="39" rx="25" ry="21"/></g>
      <g fill="#f0a9a3"><circle cx="37" cy="24" r="8.5"/><circle cx="82" cy="22" r="8.5"/></g>
      <ellipse cx="66" cy="47" rx="14" ry="10" fill="#efe0d2"/>
      <g class="eyes"><circle cx="56" cy="37" r="4" fill="#23130f"/><circle cx="75" cy="37" r="4" fill="#23130f"/><circle cx="57.5" cy="35.5" r="1.4" fill="#fff"/><circle cx="76.5" cy="35.5" r="1.4" fill="#fff"/></g>
      <ellipse cx="67" cy="43.5" rx="3.6" ry="2.7" fill="#d9626b"/><path d="M61 48q3 3.5 6 0 3 3.5 6 0" fill="none" stroke="#23130f" stroke-width="1.6" stroke-linecap="round"/>
      <g fill="#f0a9a3" opacity=".8"><circle cx="47" cy="45" r="4"/><circle cx="83" cy="45" r="3"/></g>
      <path d="M46 19 48 5q12-4 24 0l2 14q-14-4-28 0z" fill="#b3202f"/><path d="M46 19q14-4 28 0" fill="none" stroke="#e9b949" stroke-width="3.5" stroke-linecap="round"/><circle cx="60" cy="10" r="2.4" fill="#ffd977"/>
    </g>
    <g class="torch"><path class="beam" d="M106 62 215 36v66L106 72z" fill="url(#beam)"/><path d="M88 64h12l6-4v14l-6-4H88z" fill="#e9b949"/><path d="M71 64q8 9 18 4" fill="none" stroke="#a81f2e" stroke-width="8" stroke-linecap="round"/><circle cx="90" cy="67.5" r="5" fill="#cdb5a2"/></g>
  </g></svg>`;

// ---------- Film noir: a cat on a case ----------

const CAT = `<svg viewBox="0 0 130 100">
  <g stroke="#ece8df" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" fill="#1b1b1b">
    <path class="tail" d="M26 62C8 58 4 40 14 28c4-5 11-1 8 5-6 10 0 17 12 19z"/>
    <path class="leg other" d="M36 66v26q0 4 5 4h5q0-5-3-6l3-22z"/><path class="leg" d="M78 66v26q0 4 5 4h5q0-5-3-6l3-22z"/>
    <path class="leg" d="M26 66v26q0 4 5 4h6q0-5-4-6l4-24z"/><path class="leg other" d="M88 66v26q0 4 5 4h6q0-5-4-6l3-24z"/>
    <path d="M22 66c0-13 10-18 24-18h34c12 0 16 8 16 16 0 10-8 14-18 14H38c-10 0-16-4-16-12z"/>
  </g>
  <g class="head">
    <path d="M72 62q14 10 32 2l-2 9q-14 7-29-1z" fill="#ece8df"/>
    <path d="M66 42 61 13l18 12q9-3 20 0l18-12-5 29c0 15-10 23-23 23s-23-8-23-23z" fill="#1b1b1b" stroke="#ece8df" stroke-width="2" stroke-linejoin="round"/>
    <g class="eyes"><ellipse cx="80" cy="44" rx="6" ry="6.5" fill="#ece8df"/><ellipse cx="99" cy="44" rx="6" ry="6.5" fill="#ece8df"/><g class="pupils" fill="#0c0c0c"><ellipse cx="82" cy="44" rx="2.4" ry="5"/><ellipse cx="101" cy="44" rx="2.4" ry="5"/></g></g>
    <path d="M87.5 52h5l-2.5 3z" fill="#ece8df"/><path d="M85 57q2.5 2.5 5 0 2.5 2.5 5 0M72 53l-11-2M72 56l-10 3M107 53l11-2M107 56l10 3" fill="none" stroke="#ece8df" stroke-width="1.3" stroke-linecap="round"/>
    <g class="hat"><path d="M74 25Q72 3 82 4q6 1 7 4 2-3 7-3 10 0 8 20z" fill="#77736b"/><path d="M73.7 18q15 5 30.6 0l.2 9H73.7z" fill="#ece8df"/><path d="M63 29q26-9 52-1-2 6-10 5-16-4-33 1-7 0-9-5z" fill="#8f8a80"/></g>
  </g></svg>`;

// ---------- Neon: a bunny from an old video game ----------

const BUNNY_COLORS = { w: '#f6efff', s: '#c3b0ee', p: '#ff3ea5', c: '#2de2e6', k: '#1a0b33', y: '#ffe45e' };
const BUNNY_BODY = [
  '.........www..www.....',
  '.........wpw..wpw.....',
  '.........wpw..wpw.....',
  '.........wpw..wpw.....',
  '.........wpw..wpw.....',
  '.........wwwwwwwwww...',
  '........wwwwwwwwwwww..',
  '........wwwwkwwwwkww..',
  '........wwwwkwwwwkww..',
  '........wwppwwkkwwpp..',
  '........swwwwwwwwwww..',
  '..ww.....cccccccccc...',
  '.wwwwwwwwwwccywccw....',
  '.wwwwwwwwwwwwwwwww....',
  '..wwwwwwwwwwwwwww.....',
  '..swwwwwwwwwwwwss.....',
];
const BUNNY_LEGS = {
  together: ['...swww....www........', '.....www..www.........'],
  apart: ['.www..........www.....', 'www.............www...'],
  still: ['..swww......www.......', '..swwww.....wwww......'],
};
const legs = (name) => `<g class="legs ${name}">${pixels(BUNNY_LEGS[name], BUNNY_COLORS, BUNNY_BODY.length)}</g>`;
const BUNNY = `<svg viewBox="0 0 22 18" shape-rendering="crispEdges"><g class="body">${pixels(BUNNY_BODY, BUNNY_COLORS)}${Object.keys(BUNNY_LEGS).map(legs).join('')}</g></svg>`;

// ---------- Matinee: a bucket of popcorn on a walk ----------

const PUFF = 'M0-7c4-4 10 0 8 5 4 3 0 10-5 7-3 4-10 1-8-4-5-2-2-10 5-8z';
const puffs = (places) => places.map(([x, y, turn, color]) => `<path d="${PUFF}" fill="${color}" stroke="#d99a1c" stroke-width="1" transform="translate(${x} ${y}) rotate(${turn})"/>`).join('');
const CORN = { LIGHT: '#fffaf0', BUTTER: '#ffe08a' };
const POPCORN = `<svg viewBox="0 0 130 100">
  <g class="leg"><path d="M55 80v11" stroke="#3b1d16" stroke-width="4.5"/><path d="M50 97v-4q1-4 7-4 9 1 11 8z" fill="#e9a820" stroke="#3b1d16" stroke-width="1.5"/></g>
  <g class="leg other"><path d="M73 80v11" stroke="#3b1d16" stroke-width="4.5"/><path d="M68 97v-4q1-4 7-4 9 1 11 8z" fill="#e9a820" stroke="#3b1d16" stroke-width="1.5"/></g>
  <g class="body">
    <path class="arm back" d="M39 56q-13 3-14 13" fill="none" stroke="#3b1d16" stroke-width="4" stroke-linecap="round"/>
    <g class="pop">${puffs([[52, 24, 0, CORN.LIGHT], [66, 18, 50, CORN.BUTTER], [79, 24, 100, CORN.LIGHT]])}</g>
    ${puffs([[44, 31, 20, CORN.BUTTER], [56, 27, 70, CORN.LIGHT], [70, 26, 140, CORN.LIGHT], [84, 31, 10, CORN.BUTTER], [50, 35, 0, CORN.LIGHT], [64, 33, 90, CORN.BUTTER], [78, 35, 40, CORN.LIGHT]])}
    <path d="M37 37h54l-6 46H43z" fill="#fffaf0"/><path d="M37 37h9l3 46h-6zM55 37h7l.5 46H57zM71 37h7l-3 46h-5zM86 37h5l-6 46h-3z" fill="#c8102e"/>
    <path d="M37 37h54l-6 46H43z" fill="none" stroke="#3b1d16" stroke-width="2" stroke-linejoin="round"/>
    <ellipse cx="67" cy="59" rx="18" ry="13.5" fill="#fffaf0"/>
    <g class="eyes"><circle cx="60" cy="56" r="3.8" fill="#3b1d16"/><circle cx="76" cy="56" r="3.8" fill="#3b1d16"/><circle cx="61.4" cy="54.6" r="1.3" fill="#fff"/><circle cx="77.4" cy="54.6" r="1.3" fill="#fff"/></g>
    <path d="M63 61q5 7 10 0z" fill="#c8102e" stroke="#3b1d16" stroke-width="1.5" stroke-linejoin="round"/><g fill="#ff9d8a"><circle cx="54.5" cy="62" r="2.8"/><circle cx="81" cy="62" r="2.8"/></g>
    <path class="arm" d="M88 56q13 1 16-10" fill="none" stroke="#3b1d16" stroke-width="4" stroke-linecap="round"/>
  </g></svg>`;

// ---------- Drive-in: a puppy in an open car ----------

const wheel = (x) => `<g class="wheel"><circle cx="${x}" cy="86" r="12" fill="#171029"/><circle cx="${x}" cy="86" r="7" fill="#f4efe6"/><path d="M${x - 6} 86h12M${x} 80v12" stroke="#8b7fa8" stroke-width="2"/><circle cx="${x}" cy="86" r="2.5" fill="#ff8c61"/></g>`;
const CAR = `<svg viewBox="0 0 130 100">
  <defs><linearGradient id="beam"><stop stop-color="#ffe9a8" stop-opacity=".7"/><stop offset="1" stop-color="#ffe9a8" stop-opacity="0"/></linearGradient></defs>
  <path class="beam" d="M125 66 235 48v50L125 74z" fill="url(#beam)"/>
  <g class="body">
    <g class="head">
      <path d="M46 62q-2-16 12-18h8q12 4 10 18z" fill="#e2a45f"/><path d="M48 50q14 7 27-1l2 7q-15 8-31 1z" fill="#ff5d73"/><path class="scarf" d="M49 51q-10-5-19 1 3 3 2 7 9-5 18-1z" fill="#ff5d73"/>
      <ellipse cx="63" cy="33" rx="19" ry="17" fill="#f0bd7c"/><ellipse cx="75" cy="40" rx="11" ry="8" fill="#fff3e0"/><path d="M60 17q12 0 14 14-6 5-12 1-5-6-2-15z" fill="#fff3e0"/>
      <g class="eyes"><circle cx="60" cy="32" r="3.6" fill="#2a1508"/><circle cx="76" cy="31" r="3.6" fill="#2a1508"/><circle cx="61.3" cy="30.7" r="1.2" fill="#fff"/><circle cx="77.3" cy="29.7" r="1.2" fill="#fff"/></g>
      <ellipse cx="80" cy="36.5" rx="4" ry="3" fill="#2a1508"/><path d="M71 43q5 4 10-1" fill="none" stroke="#2a1508" stroke-width="1.7" stroke-linecap="round"/><path d="M74 44.5q3 7 6-1z" fill="#ff7d8c"/>
      <path class="ear" d="M50 20Q32 18 28 34q-1 9 7 8 10-3 17-14z" fill="#b8723a"/>
    </g>
    <path d="M88 60 98 38l4 1-6 21z" fill="#bdefff" opacity=".75"/><path d="M98 38l4 1-6 21" fill="none" stroke="#f4efe6" stroke-width="2"/>
    <path d="M2 53 20 58h68q30 0 37 9 4 6 2 17-1 3-5 3H10q-6 0-7-6z" fill="#2fb8ac"/><path d="M4 71h123l-.5 6H4z" fill="#f4efe6"/><path d="M2 53 20 58l-1 5-15 1z" fill="#ff8c61"/>
    <rect x="1" y="83" width="127" height="5" rx="2.5" fill="#d8d0e6"/><circle cx="122" cy="69" r="5" fill="#fff6cf" stroke="#d8d0e6" stroke-width="2"/><path d="M50 63v21M84 63v21" stroke="#238e86" stroke-width="1.5"/><path d="M74 67h6" stroke="#f4efe6" stroke-width="2.5" stroke-linecap="round"/>
  </g>${wheel(27)}${wheel(101)}</svg>`;

// ---------- the visits ----------

/** For each look: its drawing, and how many pixels it goes in a second. */
const FRIENDS = {
  [THEME.PREMIERE]: { art: MOUSE, speed: 95 },
  [THEME.NOIR]: { art: CAT, speed: 75 },
  [THEME.NEON]: { art: BUNNY, speed: 230 },
  [THEME.MATINEE]: { art: POPCORN, speed: 85 },
  [THEME.DRIVE_IN]: { art: CAR, speed: 200 },
};
const $way = document.getElementById('friend');
let look, timer;

/** One trip from side to side. It comes from the left or the right, and stops at another place each time. */
function visit() {
  const { art, speed } = FRIENDS[look];
  const width = $way.clientWidth;
  const stop = width * (.25 + Math.random() * .5) - SIZE / 2;
  const time = (distance) => Math.round((distance / speed) * SECOND);
  // When the middle of the friend gets to this place.
  const reached = (x) => time(x + SIZE / 2) + (x - SIZE / 2 > stop ? STOP_MS : 0);
  const found = [];
  for (let x = FOUND_GAP; x < width - SIZE; x += FOUND_GAP) found.push(`<i class="found" style="left:${x}px;--at:${reached(x)}ms"></i>`);
  $way.classList.toggle('back', Math.random() < .5);
  $way.style.cssText = `--stop:${stop}px;--in:${time(stop + SIZE)}ms;--wait:${STOP_MS}ms;--out:${time(width - stop)}ms`;
  $way.innerHTML = `${found.join('')}<div class="friend">${art}</div>`;
}

/** Lets the friend of this look come by, again and again. */
export function inviteFriend(theme) {
  if (theme === look) return; // it is already on its way
  look = theme;
  clearTimeout(timer);
  $way.innerHTML = '';
  timer = setTimeout(visit, FIRST_VISIT_MS);
}

$way.addEventListener('animationend', ({ animationName, target }) => {
  if (target.matches('.love')) target.remove();
  if (animationName !== GONE) return;
  $way.innerHTML = '';
  timer = setTimeout(visit, REST_MS);
});
// A click on the friend: it stops, jumps and gives you a heart.
$way.addEventListener('click', ({ target }) => {
  const friend = target.closest('.friend');
  if (friend && !friend.querySelector('.love')) friend.insertAdjacentHTML('beforeend', `<span class="love">${HEART}</span>`);
});
