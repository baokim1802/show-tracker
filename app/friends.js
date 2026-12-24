// The little friends of each look. One or two of them cross the bottom of the screen now and then, and stop on the way to look around.
// The drawings are in friends-art.js, and how they move is in friends.css.
import { FRIENDS } from './friends-art.js';
import { HEART, esc } from './ui.js';

const FIRST_VISIT_MS = 1500; // after the page opens or the look changes
const REST_MS = 25000; // between two visits
const STOP_MS = 3200;
const TOGETHER_CHANCE = .5;
const FOUND_GAP = 110; // pixels between the things along the way, such as coins and paw prints
const TALLEST = 92, WIDEST = 130; // pixels, for a friend made from your own picture
const PICTURE_WALK = { step: .42, speed: 85 };
const SECOND = 1000;
const WAITS = 'friend-waits', GONE = 'friend-out'; // the animations in friends.css that stop the friends, and that end a visit

const $way = document.getElementById('friend');
let look, timer;
let friends = []; // the ones of this look

const pick = (list) => list[Math.floor(Math.random() * list.length)];

/** A friend made from one of your own pictures, or null when the picture can't be loaded. Its size is written down, so the visit can be timed. */
async function fromPicture({ url, turned }) {
  const image = new Image();
  image.src = url;
  try { await image.decode(); } catch { return null; }
  const scale = Math.min(TALLEST / image.naturalHeight, WIDEST / image.naturalWidth);
  const size = `width="${Math.round(image.naturalWidth * scale)}" height="${Math.round(image.naturalHeight * scale)}"`;
  return { art: `<img class="sticker${turned ? ' turned' : ''}" src="${esc(url)}" ${size} alt="">`, ...PICTURE_WALK };
}

/** One or two friends of this look. */
function choose() {
  const first = pick(friends);
  const others = friends.filter((friend) => friend !== first && !friend.alone);
  const together = !first.alone && others.length > 0 && Math.random() < TOGETHER_CHANCE;
  return together ? [first, pick(others)] : [first];
}

/** One trip from side to side. It comes from the left or the right, and stops at another place each time. Two friends go as fast as the slower one. */
function visit() {
  const coming = choose();
  const speed = Math.min(...coming.map((friend) => friend.speed));
  $way.innerHTML = `<div class="friend">${coming.map(({ art, step }) => `<div class="one" style="--step:${step}s">${art}</div>`).join('')}</div>`;
  const $friend = $way.firstElementChild, $first = $friend.lastElementChild;
  const width = $way.clientWidth, size = $friend.offsetWidth;
  const stop = (width - size) * (.25 + Math.random() * .5);
  const time = (distance) => Math.round((distance / speed) * SECOND);
  // When the middle of the friend in front gets to this place.
  const middle = $first.offsetLeft + $first.offsetWidth / 2;
  const reached = (x) => time(x - middle + size) + (x - middle > stop ? STOP_MS : 0);
  const found = [];
  for (let x = FOUND_GAP; x < width - FOUND_GAP; x += FOUND_GAP) found.push(`<i class="found" style="left:${x}px;--at:${reached(x)}ms"></i>`);
  $friend.insertAdjacentHTML('beforebegin', found.join(''));
  $way.classList.toggle('back', Math.random() < .5);
  $way.style.cssText = `--stop:${stop}px;--in:${time(stop + size)}ms;--wait:${STOP_MS}ms;--out:${time(width - stop)}ms`;
}

/** Lets the friends of this look come by, again and again. The look you make yourself has your own pictures. */
export async function inviteFriend(theme, pictures) {
  const asked = JSON.stringify([theme, pictures]);
  if (asked === look) return; // they are already on their way
  look = asked;
  clearTimeout(timer);
  $way.innerHTML = '';
  const found = FRIENDS[theme] ?? (await Promise.all(pictures.map(fromPicture))).filter(Boolean);
  if (asked !== look) return; // the look changed while the pictures were loading
  friends = found;
  if (!friends.length) return;
  timer = setTimeout(visit, FIRST_VISIT_MS);
}

$way.addEventListener('animationstart', ({ animationName, target }) => {
  if (animationName === WAITS) target.classList.add('waits');
  if (animationName === GONE) target.classList.remove('waits');
});
$way.addEventListener('animationend', ({ animationName, target }) => {
  if (target.matches('.love')) target.remove();
  if (animationName !== GONE) return;
  $way.innerHTML = '';
  timer = setTimeout(visit, REST_MS);
});
// A click on a friend: everybody stops, and the friend jumps and gives you a heart.
$way.addEventListener('click', ({ target }) => {
  const friend = target.closest('.one');
  if (friend && !$way.querySelector('.love')) friend.insertAdjacentHTML('beforeend', `<span class="love">${HEART}</span>`);
});
