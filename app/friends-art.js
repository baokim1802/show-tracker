// The drawings of the little friends, and which ones belong to each look. How they move is in friends.css, by the class names used here.
import { THEME } from './data.js';

const svg = (name, art) => `<svg class="${name}" viewBox="0 0 100 130">${art}</svg>`;

// ---------- parts that several friends share ----------

const DARK = '#1a0b33', EDGE = `stroke="${DARK}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"`, SNOW = '#f6efff';
const roundEyes = `<g class="eyes"><ellipse cx="45" cy="54" rx="5" ry="7" fill="${DARK}"/><ellipse cx="72" cy="54" rx="5" ry="7" fill="${DARK}"/><circle cx="47" cy="51" r="2" fill="#fff"/><circle cx="74" cy="51" r="2" fill="#fff"/><circle cx="43.5" cy="57" r="1" fill="#fff"/><circle cx="70.5" cy="57" r="1" fill="#fff"/></g>`;
const roundSkull = (fur) => `<path d="M20 55c0-18 14-26 32-26s33 8 33 26c0 17-15 23-33 23S20 72 20 55z" fill="${fur}" ${EDGE}/>`;
const limb = (d, color, width = 12) => `<path d="${d}" fill="none" stroke="${DARK}" stroke-width="${width}" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${color}" stroke-width="${width - 4.2}" stroke-linecap="round"/>`;
const hand = (x, y, color) => `<circle cx="${x}" cy="${y}" r="5" fill="${color}" ${EDGE}/>`;
const plainLeg = (x, kind, color, foot) => `<g class="leg ${kind}"><path d="M${x - 6} 100v20h13v-20z" fill="${color}" ${EDGE}/><path d="M${x - 8} 127q-1-9 8-9 13 0 14 9z" fill="${foot}" ${EDGE}/></g>`;
const sneaker = (x, kind, leg, shoe) => `<g class="leg ${kind}"><path d="M${x - 6} 99v20h13V99z" fill="${leg}" ${EDGE}/><path d="M${x - 8} 124v-3q1-6 8-6 5 0 6 3 8 0 8 6z" fill="${shoe}" ${EDGE}/><path d="M${x - 8} 124h22v3.5h-22z" fill="#fff" ${EDGE}/></g>`;
const skate = (x, kind, warmer) => `<g class="leg ${kind}"><path d="M${x - 5} 98v12h11V98z" fill="${SNOW}" ${EDGE}/><path d="M${x - 7} 104h15v8h-15z" fill="${warmer}" ${EDGE}/><path d="M${x - 7} 112h14q1 4 8 5v4h-22z" fill="${SNOW}" ${EDGE}/><g fill="#ff3ea5" ${EDGE}><circle cx="${x - 3}" cy="124.5" r="3.5"/><circle cx="${x + 10}" cy="124.5" r="3.5"/></g></g>`;
const spark = (x, y, size) => `<path d="M${x} ${y - size}q1 ${size - 1} ${size} ${size}-${size - 1} 1-${size} ${size}-1-${size - 1}-${size}-${size} ${size - 1}-1 ${size}-${size}z"/>`;
const HAND = 'M67 86q10 2 16-3';

// ---------- Premiere: four mice ----------

const PINK = '#f0a9a3', GOLD = '#e9b949';
const mouseTail = `<g class="tail" fill="none" stroke-linecap="round"><path d="M34 104C16 112 2 102 7 89c3-8 14-6 11 3" stroke="${DARK}" stroke-width="8.4"/><path d="M34 104C16 112 2 102 7 89c3-8 14-6 11 3" stroke="#e8a79b" stroke-width="4"/></g>`;
const mouseHead = (fur) => `<g fill="${fur}" ${EDGE}><circle cx="20" cy="27" r="16"/><circle cx="83" cy="25" r="16"/></g><g fill="${PINK}"><circle cx="20" cy="27" r="9.5"/><circle cx="83" cy="25" r="9.5"/></g>${roundSkull(fur)}<ellipse cx="60" cy="67" rx="15" ry="9" fill="#fff3e6"/>${roundEyes}
    <ellipse cx="60" cy="61" rx="4" ry="3" fill="#d9626b"/><path d="M54 67q3 3.3 6 0 3 3.3 6 0" fill="none" stroke="${DARK}" stroke-width="1.7" stroke-linecap="round"/><g fill="${PINK}"><ellipse cx="34" cy="65" rx="5" ry="3.2"/><ellipse cx="80" cy="65" rx="3.5" ry="3"/></g><path d="M29 60l-13-3M29 69l-12 4M83 60l12-3M82 69l11 4" stroke="#fff3e6" stroke-width="1.3" stroke-linecap="round" opacity=".7"/>`;

const USHER = svg('usher', `<defs><linearGradient id="torch-beam"><stop stop-color="#ffe9a8" stop-opacity=".75"/><stop offset="1" stop-color="#ffe9a8" stop-opacity="0"/></linearGradient></defs>${plainLeg(42, 'other', '#2b1a3d', '#e8a79b')}${plainLeg(58, '', '#2b1a3d', '#e8a79b')}<g class="body">${mouseTail}
  <g class="back-arm">${limb('M39 84q-10 5-12 14', '#c62a3a')}${hand(26, 101, '#cdb5a2')}</g>
  <path d="M38 75h28q9 12 8 30-3 6-21 6t-23-6q-1-18 8-30z" fill="#c62a3a" ${EDGE}/><path d="M31 103q21 7 42 0" fill="none" stroke="${GOLD}" stroke-width="3.5"/><path d="M53 80v27" stroke="#8f1626" stroke-width="1.6"/><g fill="#ffd977"><circle cx="47" cy="86" r="2.3"/><circle cx="59" cy="86" r="2.3"/><circle cx="47" cy="95" r="2.3"/><circle cx="59" cy="95" r="2.3"/></g>
  <g class="head">${mouseHead('#cdb5a2')}<path d="M34 34 37 11q16-6 32 0l3 23q-19-7-38 0z" fill="#b3202f" ${EDGE}/><path d="M35 31q18-7 36 0" fill="none" stroke="${GOLD}" stroke-width="4" stroke-linecap="round"/><circle cx="53" cy="19" r="3.2" fill="#ffd977"/></g>
  <path d="M35 77q18 9 36 0l1 5q-19 9-38 0z" fill="${GOLD}" ${EDGE}/>
  <g class="arm"><path class="beam" d="M104 77 206 48v70L104 88z" fill="url(#torch-beam)"/><path d="M86 78h11l7-4v17l-7-4H86z" fill="${GOLD}" ${EDGE}/>${limb(HAND, '#c62a3a')}${hand(86, 82, '#cdb5a2')}</g></g>`);

const DIVA = svg('diva', `${plainLeg(43, 'other', '#f7e8da', '#d8344a')}${plainLeg(58, '', '#f7e8da', '#d8344a')}<g class="body">${mouseTail}
  <g class="back-arm">${limb('M39 84q-10 5-12 14', '#f7e8da')}</g>
  <path d="M39 75h27q5 15 14 28-13 8-28 8t-28-8q9-13 15-28z" fill="${GOLD}" ${EDGE}/><g fill="#fff6cf"><circle cx="44" cy="92" r="1.7"/><circle cx="54" cy="96" r="1.7"/><circle cx="63" cy="91" r="1.7"/><circle cx="36" cy="102" r="1.7"/><circle cx="47" cy="104" r="1.7"/><circle cx="60" cy="104" r="1.7"/><circle cx="70" cy="101" r="1.7"/></g>
  <g class="head">${mouseHead('#f7e8da')}<path d="M38 47l-5-4M41 45l-3-5M78 47l5-4M76 45l3-5" stroke="${DARK}" stroke-width="1.8" stroke-linecap="round"/><path d="M34 32l1-17 10 8 8-14 8 14 10-8 1 17q-19-7-38 0z" fill="#ffd977" ${EDGE}/><circle cx="53" cy="23" r="3.2" fill="#d8344a"/></g>
  <g fill="#d8344a" ${EDGE}><circle cx="31" cy="78" r="6"/><circle cx="74" cy="78" r="6"/><circle cx="40" cy="82" r="6.5"/><circle cx="65" cy="82" r="6.5"/><circle cx="52.5" cy="84" r="7"/></g>
  <g class="arm">${limb('M67 86q10 3 19 0', '#f7e8da')}<g transform="translate(10 3)"><path d="M80 86h15v7H80zM85 76h5v10h-5z" fill="#8a5a1a" ${EDGE}/><path d="M87.5 48l4 8.5 9.5 1.2-7 6.5 1.8 9.3-8.3-4.6-8.3 4.6 1.8-9.3-7-6.5 9.5-1.2z" fill="#ffd977" ${EDGE}/></g>${hand(88, 85, '#f7e8da')}</g></g><g class="sparks" fill="#ffe9a8">${spark(108, 40, 7)}${spark(76, 34, 5)}${spark(112, 72, 5)}</g>`);

const DIRECTOR = svg('director', `${plainLeg(42, 'other', '#3b2b4a', '#e8a79b')}${plainLeg(58, '', '#3b2b4a', '#e8a79b')}<g class="body">${mouseTail}
  <g class="back-arm">${limb('M39 84q-10 5-12 14', '#fff3e6')}${hand(26, 101, '#a89486')}</g>
  <path d="M38 75h28q9 12 8 30-3 6-21 6t-23-6q-1-18 8-30z" fill="#fff3e6" ${EDGE}/><path d="M33 92q20 6 40 0M31 101q21 6 42 0" fill="none" stroke="#b3202f" stroke-width="3.5"/>
  <g class="head">${mouseHead('#a89486')}<path d="M22 35Q14 12 48 9q36-2 38 17 0 9-32 7-20-1-32 2z" fill="#b3202f" ${EDGE}/><path d="M50 9q-1-5 3-7" fill="none" ${EDGE}/></g>
  <path d="M33 75q20 10 40 0l1 8q-20 10-42 0z" fill="${GOLD}" ${EDGE}/><path d="M42 82l-4 18 8 1 3-17z" fill="${GOLD}" ${EDGE}/>
  <g class="arm">${limb(HAND, '#fff3e6')}<path d="M80 74h31v22H80z" fill="#2b1a3d" ${EDGE}/><path d="M85 82h21M85 89h12" stroke="#fff3e6" stroke-width="2" stroke-linecap="round"/><g class="clap"><path d="M80 66h31v8H80z" fill="#fff3e6" ${EDGE}/><path d="M85 74l4-8h5l-4 8zM96 74l4-8h5l-4 8z" fill="#2b1a3d"/></g>${hand(83, 87, '#a89486')}</g></g>`);

const REPORTER = svg('reporter', `${plainLeg(42, 'other', '#5b3a26', '#e8a79b')}${plainLeg(58, '', '#5b3a26', '#e8a79b')}<g class="body">${mouseTail}
  <g class="back-arm">${limb('M39 84q-10 5-12 14', '#fff3e6')}${hand(26, 101, '#dda874')}</g>
  <path d="M38 75h28q9 12 8 30-3 6-21 6t-23-6q-1-18 8-30z" fill="#fff3e6" ${EDGE}/><path d="M38 75h8q-3 18 0 36-13-1-16-6-1-18 8-30zM66 75h-7q4 18 1 36 11-1 14-6 1-18-8-30z" fill="#a5632f" ${EDGE}/><path d="M52 80l3 4-1.5 16-2.5-3-1.5-13z" fill="#c62a3a" ${EDGE}/>
  <g class="head">${mouseHead('#dda874')}<path d="M35 29Q34 5 53 6t19 23z" fill="#a5632f" ${EDGE}/><path d="M34.5 22q19 6 37 0l.5 8H34z" fill="#c62a3a"/><path d="M60 9l13 5-4 13-12-4z" fill="#fff" ${EDGE}/><path d="M63 15l6 2.3M62 19l5 2" stroke="${DARK}" stroke-width="1.4"/><path d="M18 34q35-12 70 0-3 7-13 5-22-5-45 0-10 1-12-5z" fill="#a5632f" ${EDGE}/></g>
  <g class="arm">${limb(HAND, '#fff3e6')}<path d="M83 71h9v-7h13v7h5v21H83z" fill="#3b2b4a" ${EDGE}/><path d="M94 66h9v4h-9z" fill="#ffe9a8"/><circle cx="98" cy="82" r="7.5" fill="#fff3e6" ${EDGE}/><circle cx="98" cy="82" r="4" fill="#7fc4d8"/>${hand(84, 86, '#dda874')}</g></g><g class="flash" fill="#fffbe6">${spark(104, 62, 34)}</g>`);

// ---------- Film noir: four cats ----------

const INK = '#ece8df', BLACK = '#1b1b1b', LINE = `stroke="${INK}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"`;
const catLeg = (x, kind, fur, foot = fur) => `<g class="leg ${kind}"><path d="M${x - 6} 100v20h13v-20z" fill="${fur}" ${LINE}/><path d="M${x - 7} 127q-1-9 7-9 12 0 13 9z" fill="${foot}" ${LINE}/></g>`;
const catTail = (fur) => `<path class="tail" d="M36 106C14 110 2 94 9 79c4-7 12-3 9 4-4 10 5 14 18 11z" fill="${fur}" ${LINE}/>`;
const ears = (fur, inner) => `<path d="M21 46 18 14q1-5 6-2l22 15zM83 46l3-32q-1-5-6-2L58 27z" fill="${fur}" ${LINE}/><path d="M26 34 24 20l11 8zM78 34l2-14-11 8z" fill="${inner}"/>`;
const skull = (fur) => `<path d="M18 53C18 34 33 25 52 25s34 9 34 28c0 18-15 26-34 26S18 71 18 53z" fill="${fur}" ${LINE}/>`;
const whiskers = (color) => `<path d="M27 62l-13-2M27 67l-12 4M80 62l12-2M80 67l11 4" stroke="${color}" stroke-width="1.5" stroke-linecap="round"/>`;
const mouth = (color) => `<path d="M56 63.5h7l-3.5 3.8z" fill="${color}"/><path d="M53 69q3.3 3.6 6.5-.5 3.2 4.1 6.5 .5" fill="none" stroke="${color}" stroke-width="1.7" stroke-linecap="round"/>`;
// Dark fur has light eyes with a dark middle. Light fur has only the dark middle.
const eyes = (white) => `<g class="eyes">${white ? `<ellipse cx="44" cy="54" rx="8" ry="9" fill="${INK}"/><ellipse cx="73" cy="54" rx="8" ry="9" fill="${INK}"/>` : ''}<g class="pupils"><ellipse cx="45.5" cy="54.5" rx="5.6" ry="7.2" fill="#0c0c0c"/><ellipse cx="74.5" cy="54.5" rx="5.6" ry="7.2" fill="#0c0c0c"/><circle cx="47.5" cy="51.3" r="2.2" fill="#fff"/><circle cx="76.5" cy="51.3" r="2.2" fill="#fff"/><circle cx="43.8" cy="57.5" r="1.1" fill="#fff"/><circle cx="72.8" cy="57.5" r="1.1" fill="#fff"/></g></g>`;
const cheeks = (color) => `<g fill="${color}" opacity=".55"><ellipse cx="33" cy="66" rx="5" ry="3"/><ellipse cx="81" cy="66" rx="4" ry="3"/></g>`;
const sleeve = (x, color, paw, kind) => `<g class="${kind}"><path d="M${x - 5} 84q-3 10-1 17h11q2-8-1-17-4-5-9 0z" fill="${color}" ${LINE}/><circle cx="${x}" cy="102" r="5.5" fill="${paw}" ${LINE}/></g>`;

const DETECTIVE = svg('detective', `${catLeg(41, 'other', BLACK)}${catLeg(57, '', BLACK)}<g class="body">${catTail(BLACK)}
  ${sleeve(36, '#77736b', BLACK, 'back-arm')}
  <path d="M38 76h29q8 16 9 36-24 6-48 0 2-20 10-36z" fill="#8f8a80" ${LINE}/><path d="M54 80v34" stroke="#4a4742" stroke-width="1.8"/><path d="M31 97q21 5 43 0l1 6q-22 5-45 0z" fill="#3a3835"/><rect x="50" y="97.5" width="9" height="7.5" rx="1" fill="none" stroke="${INK}" stroke-width="1.8"/><g fill="#3a3835"><circle cx="60" cy="90" r="1.7"/><circle cx="60" cy="110" r="1.7"/></g>
  <path d="M31 74l12 15 11-9 12 9 9-15z" fill="#a8a297" ${LINE}/>
  <g class="head">${ears(BLACK, '#77736b')}${skull(BLACK)}${eyes(true)}${mouth(INK)}${whiskers(INK)}
    <path d="M33 30Q29 3 43 4q7 1 10 5 4-5 10-4 13 1 9 25z" fill="#77736b" ${LINE}/><path d="M32 23q20 6 41 0l.5 8H32z" fill="${INK}"/><path d="M12 34q40-14 80-1-3 8-14 7-26-6-53 1-10 0-13-7z" fill="#8f8a80" ${LINE}/></g>
  <g class="arm"><path d="M81.5 95.5l7 4.2" stroke="${INK}" stroke-width="4" stroke-linecap="round"/><circle cx="97" cy="105" r="11" fill="#ece8df30" stroke="${INK}" stroke-width="3.5"/><g class="lens-eye"><circle cx="97" cy="105" r="10" fill="${INK}"/><circle cx="97" cy="105" r="7.5" fill="#0c0c0c"/><circle cx="99.5" cy="107.5" r="2.8" fill="#fff"/></g>
    <path d="M62 82q9-3 18 8 2 4-3 8-11-1-17-8z" fill="#8f8a80" ${LINE}/><circle cx="80" cy="95" r="5.5" fill="${BLACK}" ${LINE}/></g></g>`);

const FILM_STAR = svg('film-star', `${catLeg(41, 'other', BLACK, INK)}${catLeg(57, '', BLACK, INK)}<g class="body">${catTail(BLACK)}
  <path d="M38 76h29q9 14 8 30-3 9-22 9t-23-9q-1-16 8-30z" fill="${BLACK}" ${LINE}/><path d="M44 78h20q6 14 4 27-3 6-13 6t-13-6q-3-13 2-27z" fill="${INK}"/><g fill="${BLACK}"><circle cx="56" cy="95" r="1.9"/><circle cx="56" cy="103" r="1.9"/></g>
  <g class="head">${ears(BLACK, '#77736b')}${skull(BLACK)}<path d="M54.5 25q5-.5 9.5.3-1.5 18-.5 33 12 3 12.5 11-2 9-16.5 9.5T43 69.3q.5-8 12.5-11 1-15-1-33.3z" fill="${INK}"/>${eyes(true)}${mouth('#0c0c0c')}${cheeks('#a8a297')}${whiskers('#b5afa4')}
    <g class="hat"><path d="M36 25Q35 3 53 3t18 22z" fill="#3a3835" ${LINE}/><path d="M35.5 18q17 6 35 0l.3 7q-18 5-35.5 0z" fill="#8f8a80"/><path d="M27 26q-1-5 6-4 20 6 40 0 7-1 6 4-3 6-26 6t-26-6z" fill="#3a3835" ${LINE}/></g></g>
  <path d="M55 82l-12-6q-2 7 0 13zM55 82l12-6q2 7 0 13z" fill="#77736b" ${LINE}/><circle cx="55" cy="82" r="3" fill="#77736b" ${LINE}/>
  ${sleeve(36, BLACK, INK, 'back-arm')}
  <g class="arm"><path d="M85 97 92 126M85 97q-3-10 4-12 7-1 7 5" fill="none" stroke="#b5afa4" stroke-width="3.2" stroke-linecap="round"/><path d="M63 82q9-2 19 8 2 5-3 8-12-1-18-8z" fill="${BLACK}" ${LINE}/><circle cx="84" cy="96" r="5.5" fill="${INK}" stroke="${BLACK}" stroke-width="1.5"/></g></g>`);

const KITTEN = svg('kitten', `<g stroke="#b5afa4" stroke-width="1.8" stroke-linecap="round"><path class="drop" d="M-14 20v7"/><path class="drop" d="M-7 62v7"/><path class="drop" d="M114 34v7"/><path class="drop" d="M106 76v7"/><path class="drop" d="M118 88v7"/><path class="drop" d="M-16 92v7"/></g>
  ${catLeg(41, 'other', INK, '#3a3835')}${catLeg(57, '', INK, '#3a3835')}<g class="body">${catTail(INK)}
  <path d="M60-26 82 92" stroke="#b5afa4" stroke-width="3.5"/>
  <path d="M-4 22Q0-22 52-25q52 3 56 47-9.5-9-19 0-9-9-18 0-9.5-9-19 0-9.5-9-19 0-9-9-18 0-9.5-9-19 0z" fill="#3a3835" ${LINE}/><g class="ribs"><path d="M52-25Q30-14 33 20M52-25q-2 20 0 45M52-25Q74-14 71 20" fill="none" stroke="#8f8a80" stroke-width="1.8"/></g><path d="M52-25v-6" ${LINE}/>
  <path d="M38 76h29q10 16 11 35-25 6-50 0 1-19 10-35z" fill="#5d5a54" ${LINE}/><path d="M53 80v33" stroke="${INK}" stroke-width="1.6"/><g fill="${INK}"><circle cx="58" cy="90" r="2.2"/><circle cx="58" cy="99" r="2.2"/><circle cx="58" cy="108" r="2.2"/></g>
  <path d="M33 73q20 12 40 0l1 8q-20 11-42 0z" fill="#8f8a80" ${LINE}/>${sleeve(36, '#5d5a54', INK, 'back-arm')}
  <g class="head">${ears(INK, '#a8a297')}${skull(INK)}<path d="M44 26q8 8 16 0-2 13-8 14-6-1-8-14z" fill="#a8a297"/>${eyes(false)}${mouth('#0c0c0c')}${cheeks('#8f8a80')}${whiskers('#77736b')}</g>
  <path d="M82 92l3 14q1 7-5 7-5 0-5-5" fill="none" stroke="#b5afa4" stroke-width="3.5" stroke-linecap="round"/><path d="M62 82q9-2 18 5 3 5-1 9-12 1-19-6z" fill="#5d5a54" ${LINE}/><circle cx="82" cy="93" r="5.5" fill="${INK}" stroke="#0c0c0c" stroke-width="1.2"/></g>`);

const THIEF = svg('thief', `<defs><clipPath id="shirt"><path d="M38 76h29q9 14 8 30-3 9-22 9t-23-9q-1-16 8-30z"/></clipPath></defs>${catLeg(41, 'other', '#a8a297')}${catLeg(57, '', '#a8a297')}<g class="body">${catTail('#a8a297')}
  <path d="M30 78Q18 70 4 74-16 82-14 101q2 15 20 15 22-1 24-22 0-8-4-16z" fill="#5d5a54" ${LINE}/><g transform="translate(4 97)"><circle r="10" fill="${INK}"/><g fill="#3a3835"><circle r="2"/><circle cy="-6" r="2.4"/><circle cy="6" r="2.4"/><circle cx="-6" r="2.4"/><circle cx="6" r="2.4"/></g></g>
  <path d="M38 76h29q9 14 8 30-3 9-22 9t-23-9q-1-16 8-30z" fill="${INK}"/><g clip-path="url(#shirt)" stroke="#1b1b1b" stroke-width="5"><path d="M24 84h56M24 94h56M24 104h56M24 114h56"/></g><path d="M38 76h29q9 14 8 30-3 9-22 9t-23-9q-1-16 8-30z" fill="none" ${LINE}/>
  <g class="head">${ears('#a8a297', '#5d5a54')}${skull('#a8a297')}<path d="M18.5 49Q34 40 52 46q18-5 33.5 2 2 12-9 16-11 3-18-6-8 10-20 7-17-3-20-16z" fill="#161616"/><g class="eyes"><ellipse cx="43" cy="54" rx="7" ry="7.5" fill="#fff"/><ellipse cx="72" cy="54" rx="7" ry="7.5" fill="#fff"/><g class="pupils"><circle cx="46" cy="54.5" r="4" fill="#0c0c0c"/><circle cx="75" cy="54.5" r="4" fill="#0c0c0c"/><circle cx="47.2" cy="53" r="1.4" fill="#fff"/><circle cx="76.2" cy="53" r="1.4" fill="#fff"/></g></g><g transform="translate(0 2)">${mouth('#0c0c0c')}${whiskers('#5d5a54')}</g>
    <path d="M27 35Q30 8 53 8t25 27q-25-8-51 0z" fill="#2b2a28" ${LINE}/><path d="M25 38q27-11 55 0l1-7q-28-11-57 0z" fill="#5d5a54" ${LINE}/></g>
  <path d="M62 84Q46 78 30 84" fill="none" stroke="${INK}" stroke-width="12" stroke-linecap="round"/><path d="M62 84Q46 78 30 84" fill="none" stroke="#5d5a54" stroke-width="8" stroke-linecap="round"/><circle cx="30" cy="84" r="5.5" fill="#a8a297" ${LINE}/>
  <g class="arm"><path d="M63 82q9-3 19 1 4 5 0 9-12 3-20-2z" fill="#5d5a54" ${LINE}/><circle cx="85" cy="86" r="5.5" fill="#a8a297" ${LINE}/></g></g>`);

// ---------- Neon: four bunnies ----------

const bunnyFace = `${roundEyes}<ellipse cx="59" cy="61.5" rx="3.4" ry="2.5" fill="#ff3ea5"/><path d="M53.5 66q3 3.2 5.5 0 2.5 3.2 5.5 0" fill="none" stroke="${DARK}" stroke-width="1.7" stroke-linecap="round"/><path d="M56.7 68.5h4.6v3.7h-4.6z" fill="#fff" stroke="${DARK}" stroke-width="1"/><g fill="#ff9fd0"><ellipse cx="35" cy="64" rx="5" ry="3.2"/><ellipse cx="80" cy="64" rx="4" ry="3.2"/></g>`;
const bunnyEars = `<path class="ear" d="M36 34C24 18 20-6 30-9c11-1 16 20 17 40z" fill="${SNOW}" ${EDGE}/><path class="ear" d="M37 28C30 14 27 0 31-2c5 0 9 14 10 29z" fill="#ff9fd0"/><path class="ear" d="M58 31C56 12 60-9 70-8c10 3 6 26-1 42z" fill="${SNOW}" ${EDGE}/><path class="ear" d="M63 28C62 13 65-1 69-1c5 2 2 17-2 30z" fill="#ff9fd0"/>`;
const boot = (x, kind) => `<g class="leg ${kind}"><path d="M${x - 7} 100v17h15v-17z" fill="#e4d8ff" ${EDGE}/><path d="M${x - 7} 108h15" stroke="#2de2e6" stroke-width="3"/><path d="M${x - 8} 127v-5q1-6 9-6 12 1 13 11z" fill="#ff3ea5" ${EDGE}/></g>`;

const HERO = svg('hero', `<g class="all">${sneaker(42, 'other', SNOW, '#2de2e6')}${sneaker(58, '', SNOW, '#2de2e6')}<g class="body"><circle cx="26" cy="102" r="8" fill="${SNOW}" ${EDGE}/>
  <path class="tails" d="M37 82Q22 74 8 82q3 4 1 8 8-3 14-1-5 4-5 9 12-6 22-8z" fill="#d62a88" ${EDGE}/>
  <g class="back-arm">${limb('M39 86q-9 5-11 14', SNOW)}</g>
  <path d="M38 75h28q8 12 7 26-3 8-20 8t-22-8q-1-14 7-26z" fill="${SNOW}" ${EDGE}/><path d="M31 98q21 6 42 0v5q-3 8-20 8t-22-8z" fill="#8f6be0" ${EDGE}/><path d="M31 94q21 6 42 0v5q-21 6-42 0z" fill="#ffe45e" ${EDGE}/><rect x="50" y="94" width="10" height="9" rx="2" fill="#2de2e6" ${EDGE}/>
  <g class="head">${bunnyEars}${roundSkull(SNOW)}${bunnyFace}</g>
  <path d="M30 75q22 11 46 0l1 8q-24 11-48 0z" fill="#ff3ea5" ${EDGE}/>
  <g class="arm">${limb('M67 88q10 2 17-4', SNOW)}</g></g></g>`);

const MUSIC_FAN = svg('music-fan', `<g class="all">${sneaker(42, 'other', '#8f6be0', '#ffe45e')}${sneaker(58, '', '#8f6be0', '#ffe45e')}<g class="body"><circle cx="26" cy="102" r="8" fill="${SNOW}" ${EDGE}/>
  <g class="back-arm">${limb('M39 84q-10 5-12 14', '#ff3ea5')}<circle cx="26.5" cy="101" r="5" fill="${SNOW}" ${EDGE}/></g>
  <path d="M38 75h28q9 12 8 30-3 6-21 6t-23-6q-1-18 8-30z" fill="#ff3ea5" ${EDGE}/><path d="M42 97h21l4 10H38z" fill="#d62a88" ${EDGE}/>
  <g class="head">${bunnyEars}${roundSkull(SNOW)}${bunnyFace}<path d="M18 52Q20 24 52 24t35 28" fill="none" stroke="${DARK}" stroke-width="9" stroke-linecap="round"/><path d="M18 52Q20 24 52 24t35 28" fill="none" stroke="#ffe45e" stroke-width="4.8" stroke-linecap="round"/><rect x="10" y="44" width="14" height="23" rx="7" fill="#2de2e6" ${EDGE}/><rect x="80" y="44" width="14" height="23" rx="7" fill="#2de2e6" ${EDGE}/></g>
  <path d="M29 77q24 13 48 0l1 6q-25 13-50 0z" fill="#ff74bf" ${EDGE}/><path d="M48 88v8M59 88v7" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/>
  <g class="arm">${limb('M67 86q10 2 16-3', '#ff3ea5')}<circle cx="85.5" cy="82" r="5" fill="${SNOW}" ${EDGE}/></g></g>
  <g class="notes" fill="#2de2e6"><path d="M99 30v-15l10-3v14a4 3.2 0 1 1-2.5-3v-7.5l-5 1.5v12.5a4 3.2 0 1 1-2.5-3z"/><path d="M-6 34v-13h2.5q5 2 4 8-1.5-3-4-3v9a4 3.2 0 1 1-2.5-3z" fill="#ffe45e"/></g></g>`);

const SKATER = svg('skater', `<g class="all">${skate(42, 'other', '#2de2e6')}${skate(58, '', '#ffe45e')}<g class="body"><circle cx="26" cy="102" r="8" fill="${SNOW}" ${EDGE}/>
  <g class="back-arm">${limb('M39 82q-12 4-17 14', SNOW)}</g>
  <path d="M38 75h28q8 12 7 26-3 6-20 6t-22-6q-1-14 7-26z" fill="#ff3ea5" ${EDGE}/><path d="M31 97q21 7 42 0v5q-3 6-20 6t-22-6z" fill="#2de2e6" ${EDGE}/><path d="M55 80l2.3 4.7 5.2.7-3.8 3.6.9 5.2-4.6-2.5-4.6 2.5.9-5.2-3.8-3.6 5.2-.7z" fill="#ffe45e"/>
  <g class="head">${bunnyEars}
    ${roundSkull(SNOW)}${bunnyFace}<path d="M22 45Q50 27 83 45l-2-7Q50 21 25 38z" fill="#2de2e6" ${EDGE}/>
    <g class="shades" fill="#ffe45e" ${EDGE}><path d="M33 26h22l-1 9q-3 6-10 6t-10-6zM62 26h21l-1 9q-3 6-10 6t-9-6z"/><path d="M55 29q3-2 7 0" fill="none"/><path d="M39 30l4 6M68 30l4 6" stroke="#fff" stroke-width="2"/></g></g>
  <g class="arm">${limb('M66 83q12 1 19-7', SNOW)}</g></g></g>`);

const ASTRONAUT = svg('astronaut', `<g class="all">${boot(41, 'other')}${boot(58, '')}<g class="body"><rect x="17" y="78" width="21" height="30" rx="6" fill="#8f6be0" ${EDGE}/><path d="M22 86h9M22 92h9" stroke="#2de2e6" stroke-width="2.5" stroke-linecap="round"/>
  <path d="M36 77h33q8 14 7 29-3 7-23 7t-24-7q-1-15 7-29z" fill="#e4d8ff" ${EDGE}/><rect x="45" y="89" width="21" height="14" rx="3" fill="${DARK}"/><circle cx="50.5" cy="96" r="2.5" fill="#ff3ea5"/><circle cx="57" cy="96" r="2.5" fill="#ffe45e"/><circle cx="62.5" cy="96" r="2" fill="#2de2e6"/>
  <g class="head"><ellipse cx="53" cy="38" rx="43" ry="45" fill="#2b1a5c"/>
    <path class="ear" d="M38 36C28 24 26 2 34 0c9 0 13 17 14 32z" fill="${SNOW}" ${EDGE}/><path class="ear" d="M39 28C34 18 32 8 35 7c4 0 7 11 8 20z" fill="#ff9fd0"/><path class="ear" d="M60 32C59 16 63-1 72 1c8 3 4 23-3 36z" fill="${SNOW}" ${EDGE}/><path class="ear" d="M64 28c0-10 3-21 6-20 4 2 1 13-2 21z" fill="#ff9fd0"/>
    ${roundSkull(SNOW)}${bunnyFace}
    <ellipse cx="53" cy="38" rx="43" ry="45" fill="#2de2e61c" stroke="#2de2e6" stroke-width="3"/><path d="M19 28Q24 9 38 2" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".85"/><circle cx="17.5" cy="38" r="2.2" fill="#fff" opacity=".85"/></g>
  <path d="M27 74q26 13 52 0l2 7q-28 14-56 0z" fill="#ff3ea5" ${EDGE}/>
  <g class="back-arm"><path d="M37 84q-3 9-1 16h10q2-7 0-16-4-5-9 0z" fill="#e4d8ff" ${EDGE}/><circle cx="41" cy="103" r="5.8" fill="#ff3ea5" ${EDGE}/></g>
  <g class="arm">${limb('M66 84q12-2 20 8', '#e4d8ff', 14)}<circle cx="88" cy="95" r="6" fill="#ff3ea5" ${EDGE}/></g></g></g>`);

// ---------- Matinee: popcorn and three other snacks ----------

const PUFF = 'M0-7c4-4 10 0 8 5 4 3 0 10-5 7-3 4-10 1-8-4-5-2-2-10 5-8z';
const puffs = (places) => places.map(([x, y, turn, color]) => `<path d="${PUFF}" fill="${color}" stroke="#d99a1c" stroke-width="1" transform="translate(${x} ${y}) rotate(${turn})"/>`).join('');
const CORN = { LIGHT: '#fffaf0', BUTTER: '#ffe08a' };
const POPCORN = `<svg class="popcorn" viewBox="0 0 130 100">
  <g class="leg"><path d="M55 80v11" stroke="#3b1d16" stroke-width="4.5"/><path d="M50 97v-4q1-4 7-4 9 1 11 8z" fill="#e9a820" stroke="#3b1d16" stroke-width="1.5"/></g>
  <g class="leg other"><path d="M73 80v11" stroke="#3b1d16" stroke-width="4.5"/><path d="M68 97v-4q1-4 7-4 9 1 11 8z" fill="#e9a820" stroke="#3b1d16" stroke-width="1.5"/></g>
  <g class="body">
    <path d="M39 56q-13 3-14 13" fill="none" stroke="#3b1d16" stroke-width="4" stroke-linecap="round"/>
    <g class="pop">${puffs([[52, 24, 0, CORN.LIGHT], [66, 18, 50, CORN.BUTTER], [79, 24, 100, CORN.LIGHT]])}</g>
    ${puffs([[44, 31, 20, CORN.BUTTER], [56, 27, 70, CORN.LIGHT], [70, 26, 140, CORN.LIGHT], [84, 31, 10, CORN.BUTTER], [50, 35, 0, CORN.LIGHT], [64, 33, 90, CORN.BUTTER], [78, 35, 40, CORN.LIGHT]])}
    <path d="M37 37h54l-6 46H43z" fill="#fffaf0"/><path d="M37 37h9l3 46h-6zM55 37h7l.5 46H57zM71 37h7l-3 46h-5zM86 37h5l-6 46h-3z" fill="#c8102e"/>
    <path d="M37 37h54l-6 46H43z" fill="none" stroke="#3b1d16" stroke-width="2" stroke-linejoin="round"/>
    <ellipse cx="67" cy="59" rx="18" ry="13.5" fill="#fffaf0"/>
    <g class="eyes"><circle cx="60" cy="56" r="3.8" fill="#3b1d16"/><circle cx="76" cy="56" r="3.8" fill="#3b1d16"/><circle cx="61.4" cy="54.6" r="1.3" fill="#fff"/><circle cx="77.4" cy="54.6" r="1.3" fill="#fff"/></g>
    <path d="M63 61q5 7 10 0z" fill="#c8102e" stroke="#3b1d16" stroke-width="1.5" stroke-linejoin="round"/><g fill="#ff9d8a"><circle cx="54.5" cy="62" r="2.8"/><circle cx="81" cy="62" r="2.8"/></g>
    <path class="hand" d="M88 56q13 1 16-10" fill="none" stroke="#3b1d16" stroke-width="4" stroke-linecap="round"/>
  </g></svg>`;

const COCOA = '#3b1d16', CRUST = `stroke="${COCOA}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"`;
const snackLeg = (x, kind) => `<g class="leg ${kind}"><path d="M${x} 102v18" stroke="${COCOA}" stroke-width="4.5"/><path d="M${x - 5} 127v-4q1-5 7-5 10 1 12 9z" fill="#c8102e" ${CRUST}/></g>`;
const snackArms = (left, right, y) => `<path d="M${left} ${y}q-13 3-14 14" fill="none" stroke="${COCOA}" stroke-width="4" stroke-linecap="round"/><path class="hand" d="M${right} ${y}q13 1 16-11" fill="none" stroke="${COCOA}" stroke-width="4" stroke-linecap="round"/>`;
const snackFace = (x, y, gap = 8) => `<g class="eyes"><circle cx="${x - gap}" cy="${y}" r="3.9" fill="${COCOA}"/><circle cx="${x + gap}" cy="${y}" r="3.9" fill="${COCOA}"/><circle cx="${x - gap + 1.4}" cy="${y - 1.4}" r="1.4" fill="#fff"/><circle cx="${x + gap + 1.4}" cy="${y - 1.4}" r="1.4" fill="#fff"/></g><path d="M${x - 5} ${y + 5}q5 7 10 0z" fill="#c8102e" ${CRUST}/><g fill="#ff9d8a"><ellipse cx="${x - gap - 5}" cy="${y + 6}" rx="3.2" ry="2.5"/><ellipse cx="${x + gap + 5}" cy="${y + 6}" rx="3.2" ry="2.5"/></g>`;

const SODA = svg('soda', `${snackLeg(43, 'other')}${snackLeg(60, '')}<g class="body">
  <g class="fizz" fill="#fff" stroke="#e9a820" stroke-width="1.6"><circle cx="82" cy="-14" r="4"/><circle cx="91" cy="-24" r="3"/><circle cx="78" cy="-30" r="5"/></g>
  <g class="lid"><path d="M56 26 60-4l17-5" fill="none" stroke="${COCOA}" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/><path d="M56 26 60-4l17-5" fill="none" stroke="#fffaf0" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><path d="M56 26 60-4l17-5" fill="none" stroke="#c8102e" stroke-width="5" stroke-dasharray="5 6"/><path d="M27 40q2-22 25-22t25 22z" fill="#dff1f2" ${CRUST}/><path d="M35 34q3-9 11-11" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/><path d="M21 38h62v9H21z" fill="#fffaf0" ${CRUST}/></g>
  <path d="M26 47h52l-6 58H32z" fill="#f4b02c" ${CRUST}/><path d="M28 60q12-8 24 0t24.5 0l-3.5 33q-10 7-21 0t-21 0z" fill="#fffaf0"/><path d="M26 47h52l-6 58H32z" fill="none" ${CRUST}/>${snackFace(54, 73)}${snackArms(29, 75, 70)}</g>`);

const HOT_DOG = svg('hot-dog', `<g class="all">${snackLeg(43, 'other')}${snackLeg(60, '')}<g class="body">
  <rect x="22" y="22" width="60" height="84" rx="27" fill="#e8a24a" ${CRUST}/><rect x="35" y="2" width="34" height="107" rx="17" fill="#d0472c" ${CRUST}/><path d="M41 21q1-12 9-13" fill="none" stroke="#f08a6c" stroke-width="3.5" stroke-linecap="round"/>
  <path d="M44 24q8-6 16 0t-1 9q-9 1-14 5-1 6 7 6t9 3" fill="none" stroke="#ffd13b" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M35 26q-13 6-13 24v29q0 20 13 25zM69 26q13 6 13 24v29q0 20-13 25z" fill="#f4bd6c" ${CRUST}/><g fill="#fff3d6"><ellipse cx="27.5" cy="48" rx="1.5" ry="2.5"/><ellipse cx="30" cy="62" rx="1.5" ry="2.5"/><ellipse cx="76" cy="46" rx="1.5" ry="2.5"/><ellipse cx="74" cy="58" rx="1.5" ry="2.5"/><ellipse cx="77" cy="88" rx="1.5" ry="2.5"/></g>
  ${snackFace(52, 66, 7)}<path d="M52 91l-9-5v10zM52 91l9-5v10z" fill="#fffaf0" ${CRUST}/>${snackArms(24, 80, 74)}</g></g>`);

const SUNDAE = svg('sundae', `${snackLeg(43, 'other')}${snackLeg(60, '')}<g class="body">
  <path d="M71 38 82 2l8 3-9 38z" fill="#e8a24a" ${CRUST}/><path d="M76 25l9 3M79 15l8 3" stroke="#b8702a" stroke-width="1.6"/>
  <g ${CRUST}><circle cx="37" cy="46" r="17" fill="#ff9fb5"/><circle cx="67" cy="46" r="17" fill="#fff3d6"/><circle cx="52" cy="29" r="18" fill="#ffd9e2"/></g><path d="M34.5 26Q37 11 52 11t17.5 15q1 8-3 8t-4-5q-2-3-4 1-1 10-5 9t-4-9q-2-4-5 0-1 5-5 4-5-1-5-8z" fill="#7a3b22" ${CRUST}/><g stroke-width="2.4" stroke-linecap="round"><path d="M45 17l3 2" stroke="#ffd13b"/><path d="M56 16l3-1" stroke="#fff"/><path d="M62 22l1 3" stroke="#ff9fb5"/></g>
  <g class="cherry"><path d="M53 4q2-9 9-12" fill="none" ${CRUST}/><circle cx="52" cy="7" r="6.5" fill="#c8102e" ${CRUST}/><circle cx="50" cy="5" r="1.7" fill="#fff"/></g>
  <path d="M20 56h64q-1 32-22 42v7H42v-7Q21 88 20 56z" fill="#c9ebee" ${CRUST}/><path d="M27 63q1 16 9 24" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round"/>${snackFace(54, 73)}${snackArms(24, 80, 72)}</g>`);

// ---------- Drive-in: four puppies ----------

const puppyHead = (fur, ear) => `${roundSkull(fur)}<path d="M52 29.5q6-.5 11 1 0 16-1 26h-8q-3-12-2-27z" fill="#fff3e0"/><ellipse cx="60" cy="66" rx="16" ry="10" fill="#fff3e0"/>${roundEyes}<path d="M55 69q6 9 11 0z" fill="#ff7d8c" ${EDGE}/><path d="M52 66q4 4 8.5 1 4.5 3 8.5-1" fill="none" stroke="${DARK}" stroke-width="1.7" stroke-linecap="round"/><ellipse cx="60.5" cy="60" rx="5.5" ry="4" fill="${DARK}"/><circle cx="62" cy="58.8" r="1.2" fill="#fff"/>
    <path class="flop" d="M34 31Q10 24 7 50q-1 18 8 19 11-1 16-22z" fill="${ear}" ${EDGE}/><path class="flop right" d="M77 32q21-3 22 17 0 17-9 18-7-2-9-19z" fill="${ear}" ${EDGE}/>`;
const puppyTail = (color) => `<path class="tail" d="M34 104Q16 102 12 86q0-7 7-4 6 9 17 10z" fill="${color}" ${EDGE}/>`;

const CARHOP = svg('carhop', `${skate(42, 'other', '#ff8c61')}${skate(58, '', '#ff8c61')}<g class="body">${puppyTail('#e2955a')}
  <g class="back-arm">${limb('M39 84q-10 5-12 14', '#fff3e0')}</g>
  <path d="M39 75h27q5 14 12 26-13 8-26 8t-26-8q8-12 13-26z" fill="#2fb8ac" ${EDGE}/><path d="M43 88h19q4 10 3 17-12 4-24 0-2-7 2-17z" fill="#fff" ${EDGE}/><path d="M35 88q17 5 35 0" fill="none" stroke="#fff" stroke-width="3"/>
  <g class="head">${puppyHead('#fbe3c0', '#e2955a')}<path d="M33 33 38 14q15-5 30 0l5 19q-20-7-40 0z" fill="#fff" ${EDGE}/><path d="M35 28q18-6 36 0" fill="none" stroke="#ff5d73" stroke-width="4"/></g>
  <path d="M40 76l12 6-12 6zM65 76l-12 6 12 6z" fill="#ff5d73" ${EDGE}/>
  <g class="arm">${limb('M67 88q14 1 25-3', '#fff3e0')}<g transform="translate(4 9)"><g class="treats"><path d="M81 46h15l-2.5 23h-10z" fill="#ffb3c7" ${EDGE}/><path d="M80 46q0-9 8.5-9t8.5 9z" fill="#fff" ${EDGE}/><path d="M92 38l4-13" stroke="#ff5d73" stroke-width="3" stroke-linecap="round"/><circle cx="87" cy="35" r="3.5" fill="#ff3b52" ${EDGE}/><path d="M100 61q0-9 9-9t9 9z" fill="#e8a24a" ${EDGE}/><path d="M99 61h20v3.5H99z" fill="#7ac74f" ${EDGE}/><path d="M100 64.5h18v4.5h-18z" fill="#e8a24a" ${EDGE}/></g><path d="M77 69h45q-3 6-9 6H86q-6 0-9-6z" fill="#d8d0e6" ${EDGE}/></g>${hand(94, 87, '#fff3e0')}</g></g>`);

const ROCKER = svg('rocker', `${sneaker(42, 'other', '#3f7fd6', '#ff5d73')}${sneaker(58, '', '#3f7fd6', '#ff5d73')}<g class="body">${puppyTail('#6e3d1f')}
  <path d="M38 75h28q9 12 8 30-3 6-21 6t-23-6q-1-18 8-30z" fill="#fff" ${EDGE}/><path d="M38 75h9q-4 18-1 36-13-1-16-6-1-18 8-30zM66 75h-8q5 18 2 36 11-1 14-6 1-18-8-30z" fill="#4a3a66" ${EDGE}/>
  <g class="head">${puppyHead('#c98a52', '#6e3d1f')}<path class="quiff" d="M29 36Q20 16 40 13q6-14 30-10 19 4 14 17-4 9-15 7-22-4-40 9z" fill="#2f1a3a" ${EDGE}/><path d="M45 17q12-9 26-5" fill="none" stroke="#7a5aa0" stroke-width="2.5" stroke-linecap="round"/></g>
  <path d="M34 73l8 14 7-9zM71 73l-9 14-7-9z" fill="#5d4a80" ${EDGE}/>
  <g class="guitar"><path d="M56 98 100 73" stroke="${DARK}" stroke-width="9" stroke-linecap="round"/><path d="M56 98 100 73" stroke="#e8a24a" stroke-width="4.8" stroke-linecap="round"/><path d="M97 69l10-8 6 8-11 8z" fill="#ff5d73" ${EDGE}/><path d="M58 88q8 4 5 11-2 5-8 6-2 13-15 13-14-1-14-13 1-10 11-11 5 0 8-4 5-5 13-2z" fill="#ff5d73" ${EDGE}/><circle cx="46" cy="103" r="5" fill="#ffd166" ${EDGE}/></g>
  ${limb('M67 86q8 5 15-1', '#4a3a66')}${hand(84, 83, '#c98a52')}<g class="back-arm">${limb('M38 86q-9 12 4 15', '#4a3a66')}${hand(45, 101, '#c98a52')}</g></g>
  <g class="notes" fill="#ffd166"><path d="M112 34v-15l10-3v14a4 3.2 0 1 1-2.5-3v-7.5l-5 1.5v12.5a4 3.2 0 1 1-2.5-3z"/><path d="M-6 44v-13h2.5q5 2 4 8-1.5-3-4-3v9a4 3.2 0 1 1-2.5-3z" fill="#2fd3c4"/></g>`);

const wheel = (x) => `<g class="wheel"><circle cx="${x}" cy="86" r="12" fill="#171029"/><circle cx="${x}" cy="86" r="7" fill="#f4efe6"/><path d="M${x - 6} 86h12M${x} 80v12" stroke="#8b7fa8" stroke-width="2"/><circle cx="${x}" cy="86" r="2.5" fill="#ff8c61"/></g>`;
const CAR = `<svg class="driver" viewBox="0 0 130 100">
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

const bikeWheel = (x) => `<g class="wheel"><circle cx="${x}" cy="108" r="17" fill="#ffffff1f" stroke="${DARK}" stroke-width="8"/><circle cx="${x}" cy="108" r="17" fill="none" stroke="#f4efe6" stroke-width="3"/><path d="M${x - 15} 108h30M${x} 93v30M${x - 10.6} 97.4l21.2 21.2M${x + 10.6} 97.4l-21.2 21.2" stroke="#c9bbdb" stroke-width="1.3"/><circle cx="${x}" cy="108" r="3.5" fill="#ffd166" ${EDGE}/></g>`;
const pedalLeg = (kind) => `<g class="pedal ${kind}">${limb('M50 78q14 8 9 24', '#f0bd7c')}<path d="M51 111v-4q1-6 8-6 5 0 6 3 8 0 8 7z" fill="#ff5d73" ${EDGE}/></g>`;
const bar = (d, color, width) => `<path d="${d}" fill="none" stroke="${DARK}" stroke-width="${width + 4}" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
const CYCLIST = `<svg class="cyclist" viewBox="0 0 130 130"><g class="all">${pedalLeg('other')}${bikeWheel(23)}${bikeWheel(103)}<g class="body">
  ${bar('M23 108 47 90 58 107zM47 90 90 82 58 107M90 82 103 108M90 82 87 67', '#2fd3c4', 4)}${bar('M87 67 78 66', '#f4efe6', 4)}
  <circle cx="58" cy="107" r="6" fill="#ffd166" ${EDGE}/><path d="M35 86h23q3 0 2 4-14 4-25 0-3-3 0-4z" fill="#8a4a2a" ${EDGE}/>
  <g transform="translate(-4 -24)">${puppyTail('#b8723a')}<path d="M38 75h28q8 11 8 25H30q0-14 8-25z" fill="#ffd166" ${EDGE}/><path d="M32 90q20 5 41 0" fill="none" stroke="#ff8c61" stroke-width="4"/><path d="M30 98h44v8q-3 6-22 6t-22-6z" fill="#3f7fd6" ${EDGE}/>
    <g class="head">${puppyHead('#f0bd7c', '#b8723a')}<path d="M20 41Q20 7 53 7t33 34q-33-13-66 0z" fill="#ff5d73" ${EDGE}/><path d="M44 9q-7 11-7 26M62 9q7 11 7 25" fill="none" stroke="#fff3e0" stroke-width="4" stroke-linecap="round"/></g>
    <path d="M36 76q17 9 34 0l1 6q-18 9-36 0z" fill="#ff8c61" ${EDGE}/></g>
  <g class="popcorn-ride">${puffs([[99, 65, 0, CORN.LIGHT], [107, 62, 60, CORN.BUTTER], [115, 65, 120, CORN.LIGHT]])}</g><path d="M91 68h32l-4 19H95z" fill="#e8a24a" ${EDGE}/><path d="M93 74h28M94.5 80.5h25M102 68l1 19M112 68l-1 19" stroke="#8a4a2a" stroke-width="1.6"/>
  ${limb('M61 62q9 8 18 4', '#ffd166')}${hand(81, 66, '#f0bd7c')}</g>${pedalLeg('')}</g></svg>`;

/**
 * The friends of each look: the drawing, how many seconds one step takes, and how many pixels it goes in a second.
 * A friend that is `alone` never comes with another one.
 */
export const FRIENDS = {
  [THEME.PREMIERE]: [
    { art: USHER, step: .42, speed: 80 },
    { art: DIVA, step: .4, speed: 74 },
    { art: DIRECTOR, step: .38, speed: 82 },
    { art: REPORTER, step: .36, speed: 86 },
  ],
  [THEME.NOIR]: [
    { art: DETECTIVE, step: .42, speed: 70 },
    { art: FILM_STAR, step: .34, speed: 78 },
    { art: KITTEN, step: .4, speed: 66 },
    { art: THIEF, step: .55, speed: 62 },
  ],
  [THEME.NEON]: [
    { art: HERO, step: .36, speed: 105 },
    { art: MUSIC_FAN, step: .36, speed: 100 },
    { art: SKATER, step: .55, speed: 125 },
    { art: ASTRONAUT, step: .55, speed: 75 },
  ],
  [THEME.MATINEE]: [
    { art: POPCORN, step: .44, speed: 85 },
    { art: SODA, step: .4, speed: 82 },
    { art: HOT_DOG, step: .36, speed: 88 },
    { art: SUNDAE, step: .46, speed: 76 },
  ],
  [THEME.DRIVE_IN]: [
    { art: CAR, step: .34, speed: 200, alone: true },
    { art: CARHOP, step: .55, speed: 115 },
    { art: ROCKER, step: .38, speed: 88 },
    { art: CYCLIST, step: .35, speed: 120 },
  ],
};
