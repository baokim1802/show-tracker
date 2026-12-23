// The little friends of each look. One or two of them cross the bottom of the screen now and then, and stop on the way to look around.
// The drawings are in friends-art.js, and how they move is in friends.css.
import { FRIENDS } from './friends-art.js';
import { HEART } from './ui.js';

const FIRST_VISIT_MS = 1500; // after the page opens or the look changes
const REST_MS = 25000; // between two visits
const STOP_MS = 3200;
const TOGETHER_CHANCE = .5;
const FOUND_GAP = 110; // pixels between the things along the way, such as coins and paw prints
const SECOND = 1000;
const WAITS = 'friend-waits', GONE = 'friend-out'; // the animations in friends.css that stop the friends, and that end a visit

const $way = document.getElementById('friend');
let look, timer;

const pick = (list) => list[Math.floor(Math.random() * list.length)];

/** One or two friends of this look. */
function choose() {
  const first = pick(FRIENDS[look]);
  const others = FRIENDS[look].filter((friend) => friend !== first && !friend.alone);
  const together = !first.alone && others.length > 0 && Math.random() < TOGETHER_CHANCE;
  return together ? [first, pick(others)] : [first];
}

/** One trip from side to side. It comes from the left or the right, and stops at another place each time. Two friends go as fast as the slower one. */
function visit() {
  const friends = choose();
  const speed = Math.min(...friends.map((friend) => friend.speed));
  $way.innerHTML = `<div class="friend">${friends.map(({ art, step }) => `<div class="one" style="--step:${step}s">${art}</div>`).join('')}</div>`;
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

/** Lets the friends of this look come by, again and again. */
export function inviteFriend(theme) {
  if (theme === look) return; // they are already on their way
  look = theme;
  clearTimeout(timer);
  $way.innerHTML = '';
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
