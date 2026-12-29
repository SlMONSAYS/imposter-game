'use strict';

/* ---------- Small helpers ---------- */

const STORE = 'imposter.v1';
const MAX_PLAYERS = 20;
const MIN_PLAYERS = 3;

const $ = (sel, root = document) => root.querySelector(sel);
const app = $('#app');
const sheetEl = $('#sheet');
const toastEl = $('#toast');
const calm = matchMedia('(prefers-reduced-motion: reduce)');

// Builds an element. Strings always become text, never HTML, so typed words are safe.
function h(tag, props = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'class') el.className = v;
    else if (k === 'vars') for (const [n, x] of Object.entries(v)) el.style.setProperty(n, x);
    else if (k === 'value' || k === 'checked' || k === 'disabled') el[k] = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...kids.flat(Infinity).filter(k => k != null && k !== false));
  return el;
}

function rand(n) { // fair random integer in [0, n)
  const limit = Math.floor(0x100000000 / n) * n;
  const buf = new Uint32Array(1);
  do crypto.getRandomValues(buf); while (buf[0] >= limit);
  return buf[0] % n;
}
const pick = list => list[rand(list.length)];
function shuffle(list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) { const j = rand(i + 1); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
const uid = () => Date.now().toString(36) + rand(1e9).toString(36);
const tidy = (s, max = 60) => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
const same = (a, b) => a.toLocaleLowerCase() === b.toLocaleLowerCase();
const plural = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`;
const buzz = ms => { try { navigator.vibrate?.(ms); } catch {} };

/* ---------- Icons ---------- */

const ICONS = {
  back: '<path d="M15 4.5 7.5 12l7.5 7.5"/>',
  next: '<path d="m9 5 7 7-7 7"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.3 9.4a2.8 2.8 0 1 1 4 2.6c-.9.45-1.3.95-1.3 1.9"/><path d="M12 17h.01"/>',
  x: '<path d="m6.5 6.5 11 11m0-11-11 11"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  check: '<path d="m5 12.5 4.7 4.7L19 7.5"/>',
  people: '<circle cx="9" cy="8.5" r="3.2"/><path d="M3 19c.3-3.3 2.7-5.2 6-5.2s5.7 1.9 6 5.2M15.5 5.7a3 3 0 0 1 0 5.6M17.5 14.3c2 .7 3.3 2.3 3.5 4.7"/>',
  tag: '<path d="M12.3 3.5H4.5a1 1 0 0 0-1 1v7.8L12 20.8a1 1 0 0 0 1.4 0l7.4-7.4a1 1 0 0 0 0-1.4Z"/><circle cx="8" cy="8" r="1.1"/>',
  print: '<path d="M6.5 5.3a9 9 0 0 1 11 0M4 11.3a8 8 0 0 1 16 0c0 1.9-.1 3.6-.5 5.2M7 18.7c.7-2 1-4.2 1-7a4 4 0 0 1 8 0c0 3.3-.4 6-1.2 8.5M12 11.7c0 3.5-.5 6.3-1.5 8.9M4.6 15.7c.2-1 .3-2 .3-3"/>',
  share: '<path d="M12 15V3.5M8 7l4-3.7L16 7M6 11.5H5v9h14v-9h-1"/>',

  // Player markers
  mushroom: '<path class="f" d="M3.5 12.5C3.5 7.5 7 4 12 4s8.5 3.5 8.5 8.5Z"/><path d="M9.5 12.5c.2 3-.2 5-.9 7.5h6.8c-.7-2.5-1.1-4.5-.9-7.5"/><path d="M9 8.3h.01M14.5 7.5h.01"/>',
  acorn: '<path class="f" d="M4.5 10.5C4.5 7.5 7.7 6 12 6s7.5 1.5 7.5 4.5Z"/><path d="M6 10.5c0 5 2.7 7.8 6 10 3.3-2.2 6-5 6-10M12 6c0-1.3.4-2.2 1.3-3"/>',
  leaf: '<path class="f" d="M5 19C3.5 10.5 9 4.5 20 4c.3 10.5-5.5 16.5-13 14.5"/><path d="M4 21C6.5 15.5 10 12 15 9"/>',
  fir: '<path class="f" d="m12 3 4 5.5h-2l3.5 4.5h-2.2L19 18H5l3.7-5H6.5L10 8.5H8Z"/><path d="M12 18v3.5"/>',
  moon: '<path class="f" d="M19.5 14.5A8.3 8.3 0 0 1 9.5 4.5a8.3 8.3 0 1 0 10 10Z"/>',
  berries: '<circle class="f" cx="8" cy="16" r="3.7"/><circle class="f" cx="16" cy="15" r="3.7"/><path d="M8 12.3C8.5 8.5 10.5 5.5 14.5 3.5c1.3 2.5 1.8 5 1.5 7.8M14.5 3.5c2-.5 3.7 0 5 1.5"/>',
  feather: '<path class="f" d="M7 17C5.5 10 11 4.5 19.5 4c.5 8.5-4.5 14-12.5 13Z"/><path d="M4 20.5 14.5 9.5"/>',
  lantern: '<path class="f" d="M7.5 9.5h9l1 9h-11Z"/><path d="M9 9.5 10 6.5h4l1 3M10 6.5C9 4.5 10.3 3 12 3s3 1.5 2 3.5M6 21h12M12 12.5v3"/>'
};
const MARKS = ['mushroom', 'acorn', 'leaf', 'fir', 'moon', 'berries', 'feather', 'lantern'];

function icon(name, cls = '') {
  const t = document.createElement('template'); // only ever filled from the constants above
  t.innerHTML = `<svg class="icon ${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name]}</svg>`;
  return t.content.firstChild;
}
function figure() {
  const t = document.createElement('template');
  t.innerHTML = `<svg class="figure" viewBox="0 0 200 170" aria-hidden="true">
    <circle class="fig-moon" cx="100" cy="74" r="62"/>
    <path class="fig-cloak" d="M26 170c3-30 22-46 47-53C61 103 56 85 62 65 68 45 86 32 107 20c10 14 27 28 32 47 5 19 0 37-11 50 25 7 43 23 46 53"/>
    <path class="fig-face" d="M101 52c14 6 23 17 23 31 0 13-9 24-24 32-15-8-24-19-24-32 0-14 11-25 25-31Z"/>
    <circle class="fig-eye" cx="91" cy="84" r="2.6"/><circle class="fig-eye" cx="110" cy="84" r="2.6"/>
  </svg>`;
  return t.content.firstChild;
}

/* ---------- Words: reading, writing, sharing ---------- */

// "Pizza: shared, delivery" -> { w: 'Pizza', h: ['shared', 'delivery'] }
function parseWords(text) {
  let lines = String(text).split(/\r?\n/).map(l => l.trim()).filter(Boolean);
  // One line like "Pizza, Tacos, Sushi" is a list of words, not one word.
  if (lines.length === 1 && !lines[0].includes(':')) lines = lines[0].split(',');
  return cleanWords(lines.map(line => {
    const at = line.indexOf(':');
    return at < 0 ? { w: line, h: [] } : { w: line.slice(0, at), h: line.slice(at + 1).split(',') };
  }));
}
const parseHints = text => String(text).split(',').map(x => tidy(x, 40)).filter(Boolean).slice(0, 10);

function cleanWords(list) {
  const out = [];
  const seen = new Set();
  for (const item of Array.isArray(list) ? list.slice(0, 5000) : []) {
    const w = tidy(item?.w);
    const key = w.toLocaleLowerCase();
    if (!w || seen.has(key)) continue;
    seen.add(key);
    out.push({ w, h: (Array.isArray(item.h) ? item.h : []).map(x => tidy(x, 40)).filter(Boolean).slice(0, 10) });
  }
  return out;
}

const starters = () => Object.entries(window.STARTER_WORDS || {}).map(([name, text]) =>
  ({ id: 'starter:' + name, name, on: true, words: parseWords(text) }));

// Adds categories to the bank. Same name means the new words join the existing category.
function mergeCategories(list) {
  let added = 0;
  for (const raw of Array.isArray(list) ? list.slice(0, 200) : []) {
    const name = tidy(raw?.name, 40);
    const words = cleanWords(raw?.words);
    if (!name) continue;
    const found = state.bank.find(c => same(c.name, name));
    if (found) {
      const have = new Set(found.words.map(x => x.w.toLocaleLowerCase()));
      const fresh = words.filter(x => !have.has(x.w.toLocaleLowerCase()));
      found.words.unshift(...fresh);
      found.on = true;
      added += fresh.length;
    } else {
      state.bank.unshift({ id: uid(), name, on: true, words });
      added += words.length;
    }
  }
  save();
  return added;
}

const toB64 = bytes => btoa(Array.from(bytes, b => String.fromCharCode(b)).join(''))
  .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const fromB64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const pipe = async (bytes, stream) =>
  new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer());

// A share link holds the whole category in the part after #, so there is no server involved.
async function shareLink(cat) {
  const bytes = new TextEncoder().encode(JSON.stringify([cat.name, cat.words.map(x => [x.w, ...x.h])]));
  const packed = 'CompressionStream' in window
    ? 'z' + toB64(await pipe(bytes, new CompressionStream('deflate-raw')))
    : 'j' + toB64(bytes);
  return location.href.split('#')[0] + '#add=' + packed;
}
async function readLink(packed) {
  let bytes = fromB64(packed.slice(1));
  if (packed[0] === 'z') bytes = await pipe(bytes, new DecompressionStream('deflate-raw'));
  const [name, words] = JSON.parse(new TextDecoder().decode(bytes));
  return { name: tidy(name, 40), words: cleanWords(words.map(([w, ...hints]) => ({ w, h: hints }))) };
}

/* ---------- State ---------- */

const RULES = [
  ['hint', 'Hint for the Imposter', 'The imposter sees one vague clue about the word.'],
  ['category', 'Show the Category', 'Every card names the category, including the imposter’s.'],
  ['notFirst', 'Imposter Never Starts', 'Someone who knows the word always gives the first clue.'],
  ['chaos', 'Chaos', 'Nobody knows how many imposters there are. It could be none, or everyone.']
];

function freshState() {
  return {
    players: [], groups: [], imposters: 1,
    rules: { hint: true, category: false, notFirst: false, chaos: false },
    bank: starters(), used: [], round: null
  };
}
function load() {
  const base = freshState();
  try {
    const saved = JSON.parse(localStorage.getItem(STORE));
    if (!saved || !Array.isArray(saved.bank)) return base;
    return { ...base, ...saved, rules: { ...base.rules, ...saved.rules } };
  } catch { return base; }
}
let saveFailed = false;
function save() {
  try { localStorage.setItem(STORE, JSON.stringify(state)); }
  catch {
    if (!saveFailed) toast('This browser is not saving changes. Private mode can cause that.');
    saveFailed = true;
  }
}
const state = load();

const activeCats = () => state.bank.filter(c => c.on && c.words.length);
const maxImposters = () => Math.max(1, state.players.length - 1);
const imposterCount = () => Math.min(state.imposters, maxImposters());

/* ---------- Dealing a round ---------- */

function chooseWord() {
  const key = (c, x) => c.id + '|' + x.w.toLocaleLowerCase();
  const left = () => activeCats()
    .map(c => ({ c, words: c.words.filter(x => !state.used.includes(key(c, x))) }))
    .filter(o => o.words.length);
  let options = left();
  if (!options.length) { // every word has been played, so start over
    const ids = activeCats().map(c => c.id + '|');
    state.used = state.used.filter(u => !ids.some(id => u.startsWith(id)));
    options = left();
  }
  // Category first, then word, so a small custom list comes up as often as a big one.
  const { c, words } = pick(options);
  const word = pick(words);
  state.used.push(key(c, word));
  return { cat: c.name, word: word.w, hint: word.h.length ? pick(word.h) : null };
}

function chaosCount(n) {
  const roll = rand(10);
  if (roll === 0) return 0;
  if (roll === 1) return n;
  return 1 + rand(n - 1);
}

function deal(players = state.players) {
  const n = players.length;
  const count = state.rules.chaos ? chaosCount(n) : Math.min(state.imposters, n - 1);
  const imposters = shuffle(players.map(p => p.id)).slice(0, count);
  const crew = players.filter(p => !imposters.includes(p.id));
  const first = state.rules.notFirst && crew.length ? pick(crew) : pick(players);
  const at = players.indexOf(first);
  state.round = {
    ...chooseWord(),
    players: players.map(p => ({ ...p })),
    order: [...players.slice(at), ...players.slice(0, at)].map(p => p.id),
    imposters, seen: [], phase: 'pass',
    rules: { ...state.rules }
  };
  save();
}

/* ---------- Screens and moving between them ---------- */

const screens = {};
let view = { name: 'setup' };
let guarded = false;
let cleanup = null;

function go(name, arg) {
  cleanup?.(); cleanup = null;
  view = { name, arg };
  toastEl.classList.remove('show');
  // One history entry sits under every inner screen, so the phone's back button works.
  if (name !== 'setup' && !guarded) { history.pushState({ inner: true }, ''); guarded = true; }
  $('#progress').style.setProperty('--at', 0);
  const el = screens[name](arg);
  el.classList.add('screen');
  app.replaceChildren(el);
  scrollTo(0, 0);
  const title = $('h1', el);
  if (title) { title.tabIndex = -1; title.focus({ preventScroll: true }); }
}
const BACK = {
  pass: () => { state.round = null; save(); go('setup'); },
  hold: () => go('pass'),
  word: () => go('pass'),
  talk: () => { state.round.phase = 'pass'; save(); go('pass'); },
  result: () => { state.round = null; save(); go('setup'); },
  bank: () => go('setup'),
  category: () => go('bank')
};
const goBack = () => (BACK[view.name] || (() => {}))();

addEventListener('popstate', () => {
  if (location.hash.startsWith('#add=')) return; // a share link, handled below
  guarded = false;
  if (sheetEl.open) {
    sheetEl.close();
    if (view.name !== 'setup') { history.pushState({ inner: true }, ''); guarded = true; }
    return;
  }
  goBack();
});

function topBar(title, right) {
  return h('header', { class: 'bar' },
    h('button', { class: 'round-btn', type: 'button', 'aria-label': 'Back', onclick: goBack }, icon('back')),
    title && h('h1', {}, title),
    h('div', { class: 'bar-right' }, right));
}

/* ---------- Sheets and messages ---------- */

function openSheet(title, ...kids) {
  sheetEl.replaceChildren(
    h('div', { class: 'sheet-body' },
      h('div', { class: 'sheet-head' },
        h('h2', { id: 'sheet-title' }, title),
        h('button', { class: 'round-btn', type: 'button', 'aria-label': 'Close', onclick: () => sheetEl.close() }, icon('x'))),
      ...kids));
  if (!sheetEl.open) sheetEl.showModal();
}
sheetEl.addEventListener('click', e => { if (e.target === sheetEl) sheetEl.close(); });

let toastTimer;
function toast(text, undo) {
  clearTimeout(toastTimer);
  (sheetEl.open ? sheetEl : document.body).append(toastEl); // an open sheet covers everything outside it
  toastEl.replaceChildren(h('span', {}, text),
    undo ? h('button', { type: 'button', onclick: () => { toastEl.classList.remove('show'); undo(); } }, 'Undo') : '');
  toastEl.classList.add('show');
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), undo ? 6000 : 3200);
}

/* ---------- Setup ---------- */

screens.setup = () => {
  const el = h('section', { class: 'setup' });
  const input = h('input', {
    id: 'add-player', type: 'text', placeholder: 'Add player', 'aria-label': 'Add player',
    maxlength: 20, autocomplete: 'off', autocapitalize: 'words', enterkeyhint: 'done'
  });
  const grid = h('ul', { class: 'players' });
  const count = h('h2', { class: 'label' });
  const tiles = h('div', { class: 'tiles' });
  const start = h('button', { class: 'btn btn-main', type: 'button', onclick: begin });

  function draw() {
    const n = state.players.length;
    count.textContent = plural(n, 'Player');
    grid.replaceChildren(...state.players.map(p => h('li', { class: 'player' },
      h('span', { class: 'player-name' }, p.name), icon(p.mark, 'mark'),
      h('button', { class: 'x', type: 'button', 'aria-label': 'Remove ' + p.name, onclick: () => remove(p) }, icon('x')))));

    const cats = activeCats().length;
    const rules = RULES.filter(([key]) => state.rules[key]).length;
    const tile = (big, small, open) => h('button', { class: 'tile', type: 'button', onclick: open },
      h('span', { class: 'tile-n' }, big), h('span', { class: 'tile-l' }, small, icon('next')));
    tiles.replaceChildren(
      tile(state.rules.chaos ? '?' : imposterCount(), !state.rules.chaos && imposterCount() === 1 ? 'Imposter' : 'Imposters', imposterSheet),
      tile(cats, cats === 1 ? 'Category' : 'Categories', () => go('bank')),
      tile(rules, rules === 1 ? 'Rule On' : 'Rules On', rulesSheet));

    const need = MIN_PLAYERS - n;
    start.disabled = need > 0 || !cats;
    start.textContent = need > 0 ? `Add ${need} More to Start` : cats ? 'Start Game' : 'Pick a Category to Start';
  }

  function add(e) {
    e.preventDefault();
    // "Ian, Simon, Daniel" adds three people at once
    for (const name of input.value.split(',').map(x => tidy(x, 20)).filter(Boolean)) {
      if (state.players.length >= MAX_PLAYERS) { toast(`${MAX_PLAYERS} players is the limit.`); break; }
      if (state.players.some(p => same(p.name, name))) { toast(`${name} is already playing.`); continue; }
      state.players.push(makePlayer(name));
    }
    input.value = '';
    save(); draw(); input.focus();
  }
  function remove(p) {
    const at = state.players.indexOf(p);
    state.players.splice(at, 1);
    save(); draw();
    toast(`${p.name} left the game.`, () => { state.players.splice(at, 0, p); save(); if (view.name === 'setup') go('setup'); });
  }
  function begin() { deal(); go('pass'); }

  el.append(
    h('header', { class: 'bar home-bar' },
      h('div', {}, h('p', { class: 'eyebrow' }, 'Everyone Knows the Word but One'), h('h1', {}, 'Imposter')),
      h('button', { class: 'round-btn', type: 'button', 'aria-label': 'How to play', onclick: helpSheet }, icon('help'))),
    h('div', { class: 'row' }, count,
      h('button', { class: 'link', type: 'button', onclick: groupsSheet }, icon('people'), 'Groups', icon('next'))),
    grid,
    h('form', { class: 'add-player', onsubmit: add }, input,
      h('button', { class: 'plus', type: 'submit', 'aria-label': 'Add player' }, icon('plus'))),
    h('div', { class: 'spacer' }), tiles, start);
  draw();
  return el;
};

function makePlayer(name) {
  const uses = m => state.players.filter(p => p.mark === m).length;
  const low = Math.min(...MARKS.map(uses));
  return { id: uid(), name, mark: MARKS.find(m => uses(m) === low) };
}

function helpSheet() {
  const step = (q, a) => [h('dt', {}, q), h('dd', {}, a)];
  openSheet('How to Play', h('dl', { class: 'steps' },
    step('Pass the phone', 'Everyone taps their name, holds the screen and reads their card in secret. All of you get the same word, except the imposter.'),
    step('Give one clue each', 'Go around the circle and say one word about it. Too obvious and the imposter catches on. Too vague and you look guilty.'),
    step('Talk, then point', 'Count to three and point at who you think it is.'),
    step('Who was it?', 'Hold the button to find out. A caught imposter gets one last chance to guess the word.')));
}

function imposterSheet() {
  const max = maxImposters();
  const box = h('div', { class: 'pills' });
  const draw = () => box.replaceChildren(...Array.from({ length: Math.min(max, 19) }, (_, i) => i + 1).map(n =>
    h('button', { class: 'pill', type: 'button', 'aria-pressed': String(n === imposterCount()),
      onclick: () => { state.imposters = n; save(); draw(); refreshSetup(); } }, n)));
  draw();
  openSheet('Imposters',
    state.rules.chaos && h('p', { class: 'note' }, 'Chaos is on, so the number is a surprise. Turn it off in the rules to choose.'),
    box,
    h('p', { class: 'note' }, 'If half of you or more are imposters, they get to see who the others are.'));
}

function rulesSheet() {
  openSheet('Rules', h('div', { class: 'rules' }, RULES.map(([key, name, about]) =>
    h('label', { class: 'rule' },
      h('span', {}, h('strong', {}, name), h('small', {}, about)),
      h('input', { type: 'checkbox', class: 'switch', role: 'switch', checked: state.rules[key],
        onchange: e => { state.rules[key] = e.target.checked; save(); refreshSetup(); } })))));
}
const refreshSetup = () => { if (view.name === 'setup') { cleanup = null; app.replaceChildren(Object.assign(screens.setup(), { className: 'setup screen still' })); } };

function groupsSheet() {
  const names = g => g.players.join(', ');
  const list = h('ul', { class: 'groups' });
  const name = h('input', { type: 'text', placeholder: 'Name this group', 'aria-label': 'Group name', maxlength: 30, autocomplete: 'off' });
  const draw = () => list.replaceChildren(...state.groups.map(g => h('li', {},
    h('button', { class: 'group', type: 'button', onclick: () => {
      state.players = [];
      for (const n of g.players) state.players.push(makePlayer(n));
      save(); sheetEl.close(); refreshSetup();
    } }, h('strong', {}, g.name), h('small', {}, names(g))),
    h('button', { class: 'x', type: 'button', 'aria-label': 'Delete ' + g.name, onclick: () => {
      state.groups = state.groups.filter(x => x !== g); save(); draw();
    } }, icon('x')))));
  draw();
  openSheet('Groups',
    !state.groups.length && h('p', { class: 'note' }, 'Save the people you play with, then bring them all back with one tap.'),
    list,
    state.players.length > 0 && h('form', { class: 'add-player', onsubmit: e => {
      e.preventDefault();
      const n = tidy(name.value, 30);
      if (!n) return name.focus();
      state.groups = state.groups.filter(g => !same(g.name, n));
      state.groups.push({ id: uid(), name: n, players: state.players.map(p => p.name) });
      name.value = ''; save(); groupsSheet();
    } }, name, h('button', { class: 'plus', type: 'submit', 'aria-label': 'Save group' }, icon('plus'))),
    state.players.length > 0 && h('p', { class: 'note' }, `Saves the ${plural(state.players.length, 'player')} on screen now.`));
}

/* ---------- Pass the phone ---------- */

const playerById = id => state.round.players.find(p => p.id === id);

screens.pass = () => {
  const r = state.round;
  const done = r.seen.length;
  $('#progress').style.setProperty('--at', done / r.players.length);
  const all = done === r.players.length;
  return h('section', { class: 'pass' },
    topBar(),
    h('h1', { class: 'title' }, 'Pass the Phone'),
    h('p', { class: 'sub' }, all ? 'Everyone has looked. Tap a name to look again.' : 'Tap your name when it reaches you.'),
    h('ul', { class: 'pass-list' }, r.players.map(p => {
      const seen = r.seen.includes(p.id);
      return h('li', {}, h('button', { class: 'pass-row' + (seen ? ' seen' : ''), type: 'button', onclick: () => go('hold', p.id) },
        h('span', { class: 'initial' }, [...p.name][0].toLocaleUpperCase()),
        h('span', { class: 'player-name' }, p.name),
        seen && h('span', { class: 'sr' }, '(has looked)'),
        icon(p.mark, 'mark'), icon(seen ? 'check' : 'next')));
    })),
    all && h('button', { class: 'btn btn-main', type: 'button', onclick: startTalk }, 'Start the Round'));
};

function startTalk() {
  state.round.phase = 'talk';
  save(); go('talk');
}

/* ---------- Hold to look ---------- */

// Fills --p from 0 to 1 while pressed. Letting go early lets it sink back down.
function holdable(el, ms, { onDone, onHold }) {
  let p = 0, pressed = false, last = 0, running = false, finished = false;
  const paint = () => el.style.setProperty('--p', p.toFixed(4));
  function tick(now) {
    if (!el.isConnected || finished) { running = false; return; }
    const dt = Math.min(now - last, 250); last = now;
    p = Math.max(0, Math.min(1, p + (pressed ? dt / ms : -dt / 420)));
    paint();
    if (p >= 1) { finished = true; running = false; buzz(18); return onDone(); }
    if (pressed || p > 0) requestAnimationFrame(tick); else running = false;
  }
  const set = on => {
    if (pressed === on) return;
    pressed = on; el.classList.toggle('holding', on); onHold?.(on);
    if (on && !running) { running = true; last = performance.now(); requestAnimationFrame(tick); }
  };
  const isKey = e => e.key === ' ' || e.key === 'Enter';
  el.addEventListener('pointerdown', e => { if (e.button === 0) { try { el.setPointerCapture(e.pointerId); } catch {} set(true); } });
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture', 'blur']) el.addEventListener(t, () => set(false));
  el.addEventListener('keydown', e => { if (isKey(e)) { e.preventDefault(); if (!e.repeat) set(true); } });
  el.addEventListener('keyup', e => { if (isKey(e)) { e.preventDefault(); set(false); } });
  // Screen readers send a plain click with no pointer behind it. Treat that as a full hold.
  el.addEventListener('click', e => { if (e.detail === 0 && !finished) { finished = true; onDone(); } });
  el.addEventListener('contextmenu', e => e.preventDefault());
}

screens.hold = id => {
  const p = playerById(id);
  const say = h('span', {}, 'Hold to Look');
  const flies = h('canvas', { class: 'flies', 'aria-hidden': 'true' });
  const pad = h('button', { class: 'pad', type: 'button', 'aria-label': `${p.name}, hold to look at your card` },
    h('div', { class: 'mist' }),
    h('div', { class: 'pad-text' }, bigText(p.name, 'span'), h('span', { class: 'hold-label' }, icon('print'), say)));
  const wake = fireflies(flies);
  holdable(pad, 950, {
    onHold: on => { say.textContent = on ? 'Keep Holding' : 'Hold to Look'; wake(on); },
    onDone: () => go('word', id)
  });
  return h('section', { class: 'full hold' }, forest(), flies, pad, topBar());
};

function bigText(text, tag = 'h1') {
  const longest = Math.max(...text.split(/[\s-]+/).map(w => [...w].length), 4);
  return h(tag, { class: 'big', vars: { '--len': longest } }, text);
}

/* ---------- The card ---------- */

const chip = (label, text) => h('p', { class: 'chip' }, h('span', {}, label), h('em', {}, text));

screens.word = id => {
  const r = state.round;
  const p = playerById(id);
  const isImposter = r.imposters.includes(id);
  const others = r.imposters.filter(x => x !== id).map(x => playerById(x).name);
  const showOthers = isImposter && !r.rules.chaos && others.length > 0 && r.imposters.length * 2 >= r.players.length;

  // Switching apps with a card open hides it again.
  const hide = () => { if (document.hidden) go('hold', id); };
  document.addEventListener('visibilitychange', hide);
  cleanup = () => document.removeEventListener('visibilitychange', hide);

  return h('section', { class: 'full card' + (isImposter ? ' card-imposter' : '') },
    h('p', { class: 'who' }, p.name),
    h('div', { class: 'card-mid' },
      isImposter && figure(),
      bigText(isImposter ? 'Imposter' : r.word),
      h('div', { class: 'chips' },
        r.rules.category && chip('Category', r.cat),
        isImposter && r.rules.hint && r.hint && chip('Hint', r.hint),
        isImposter && r.rules.hint && !r.hint && !r.rules.category && chip('Category', r.cat),
        showOthers && chip('With', others.join(', ')))),
    h('div', { class: 'foot' },
      h('button', { class: 'btn btn-cream', type: 'button', onclick: () => {
        if (!r.seen.includes(id)) r.seen.push(id);
        save();
        if (r.seen.length === r.players.length) startTalk(); else go('pass');
      } }, 'Got It'),
      h('button', { class: 'link', type: 'button', onclick: () => {
        deal(r.players); go('pass');
        toast('New word, new roles. Everyone looks again.');
      } }, 'Skip This Word')));
};

/* ---------- The round ---------- */

screens.talk = () => {
  const r = state.round;
  const n = r.order.length;
  const first = playerById(r.order[0]);
  const spot = i => { const a = (i / n) * Math.PI * 2 - Math.PI / 2; return [50 + 38 * Math.cos(a), 50 + 38 * Math.sin(a)]; };

  const seats = r.order.map((id, i) => {
    const p = playerById(id);
    const [x, y] = spot(i);
    return h('li', { class: 'seat' + (i === 0 ? ' first' : ''), vars: { '--x': x + '%', '--y': y + '%' } },
      h('span', { class: 'seat-dot' }, [...p.name][0].toLocaleUpperCase(), h('i', {}, i + 1)),
      h('span', { class: 'seat-name' }, p.name));
  });

  const reveal = h('button', { class: 'btn btn-main btn-hold', type: 'button', 'aria-label': 'Hold to reveal the imposter' },
    h('span', {}, icon('print'), 'Who Was It? Hold'));
  holdable(reveal, 1100, { onDone: () => { r.phase = 'result'; save(); go('result'); } });

  return h('section', { class: 'talk' },
    topBar('', r.rules.category && h('p', { class: 'chip' }, icon('tag'), h('em', {}, r.cat))),
    h('h1', { class: 'title center' }, h('b', {}, first.name), ' Starts the Round'),
    h('p', { class: 'sub center' }, n <= 12 ? 'One clue each, around the circle.' : 'One clue each, in this order.'),
    n <= 12
      ? h('div', { class: 'table', vars: { '--n': n } }, ring(n), h('ol', {}, seats))
      : h('ol', { class: 'order' }, r.order.map((id, i) => // too many people to fit around a circle
        h('li', {}, h('i', {}, i + 1), h('span', {}, playerById(id).name)))),
    h('div', { class: 'spacer' }),
    reveal);
};

function ring(n) {
  const at = f => { const a = f * Math.PI * 2 - Math.PI / 2; return [50 + 38 * Math.cos(a), 50 + 38 * Math.sin(a)]; };
  const gap = Math.min(0.32 / n + 0.018, 0.4 / n); // keep the arrow clear of both seats
  const [x1, y1] = at(gap), [x2, y2] = at(1 / n - gap);
  const a = (1 / n - gap) * Math.PI * 2; // direction of travel at the arrow tip
  const wing = t => `${x2 - 3 * Math.cos(a + t)} ${y2 - 3 * Math.sin(a + t)}`;
  const t = document.createElement('template');
  t.innerHTML = `<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="38"/>
    <path d="M${x1} ${y1}A38 38 0 0 1 ${x2} ${y2}M${wing(.55)}L${x2} ${y2}L${wing(-.55)}"/></svg>`;
  return t.content.firstChild;
}

/* ---------- Result ---------- */

screens.result = () => {
  const r = state.round;
  const names = r.imposters.map(id => playerById(id).name);
  const all = names.length === r.players.length;
  const who = !names.length ? 'Nobody' : all ? 'Everyone' : names.join(' & ');
  const line = names.length > 1 && !all ? 'The Imposters Were' : 'The Imposter Was';
  return h('section', { class: 'full card card-imposter result' },
    h('div', { class: 'card-mid' },
      figure(),
      h('p', { class: 'eyebrow' }, line),
      names.length > 2 && !all ? h('h1', { class: 'title center' }, names.join(', ')) : bigText(who),
      h('div', { class: 'answer' }, h('span', {}, 'The Word'), h('strong', {}, r.word), h('small', {}, r.cat))),
    h('div', { class: 'foot' },
      h('button', { class: 'btn btn-cream', type: 'button', onclick: () => {
        if (!activeCats().length) return BACK.result();
        deal(r.players); go('pass');
      } }, 'Play Again'),
      h('button', { class: 'link', type: 'button', onclick: () => BACK.result() }, 'Change Players or Words')));
};

/* ---------- Word bank ---------- */

screens.bank = () => {
  const list = h('ul', { class: 'cats' });
  const toggle = h('button', { class: 'link', type: 'button', onclick: () => {
    const on = !state.bank.every(c => c.on);
    state.bank.forEach(c => c.on = on);
    save(); draw();
  } });
  const count = h('h2', { class: 'label' });

  function draw() {
    const words = activeCats().reduce((n, c) => n + c.words.length, 0);
    count.textContent = `${plural(words, 'Word')} in Play`;
    toggle.textContent = state.bank.every(c => c.on) ? 'Turn All Off' : 'Turn All On';
    toggle.hidden = !state.bank.length;
    list.replaceChildren(...state.bank.map(c => h('li', { class: 'cat' + (c.on ? ' on' : '') },
      h('label', {},
        h('input', { type: 'checkbox', class: 'tick', checked: c.on, 'aria-label': 'Play with ' + c.name,
          onchange: e => { c.on = e.target.checked; save(); draw(); $(`[aria-label="${CSS.escape('Play with ' + c.name)}"]`, list)?.focus(); } }),
        h('span', { class: 'cat-name' }, c.name, h('small', {}, plural(c.words.length, 'word')))),
      h('button', { class: 'link', type: 'button', 'aria-label': 'Edit ' + c.name, onclick: () => go('category', c.id) }, 'Edit', icon('next')))));
  }
  draw();

  const file = h('input', { type: 'file', accept: '.json,application/json', hidden: true, onchange: async () => {
    const f = file.files[0];
    file.value = '';
    if (!f) return;
    try {
      const data = JSON.parse(await f.text());
      const n = mergeCategories(data.bank || data);
      draw(); toast(n ? `Added ${plural(n, 'word')}.` : 'Nothing new in that file.');
    } catch { toast('That file could not be read. Use one saved with Back Up.'); }
  } });

  return h('section', { class: 'bank' },
    topBar('Categories'),
    h('form', { class: 'add-player', onsubmit: e => {
      e.preventDefault();
      const input = $('input', e.target);
      const name = tidy(input.value, 40);
      if (!name) return input.focus();
      let c = state.bank.find(x => same(x.name, name));
      if (!c) { c = { id: uid(), name, on: true, words: [] }; state.bank.unshift(c); save(); }
      go('category', c.id);
    } },
      h('input', { type: 'text', placeholder: 'Make your own category', 'aria-label': 'New category name', maxlength: 40, autocomplete: 'off', autocapitalize: 'words' }),
      h('button', { class: 'plus', type: 'submit', 'aria-label': 'Create category' }, icon('plus'))),
    h('div', { class: 'row' }, count, toggle),
    list, file,
    h('div', { class: 'tools' },
      h('button', { class: 'link', type: 'button', onclick: backUp }, 'Back Up'),
      h('button', { class: 'link', type: 'button', onclick: () => file.click() }, 'Import'),
      h('button', { class: 'link', type: 'button', onclick: () => {
        const before = state.bank;
        const fresh = starters();
        state.bank = [...before.filter(c => !fresh.some(f => f.id === c.id)), ...fresh];
        save(); draw();
        toast('Starter categories are back to normal.', () => { state.bank = before; save(); if (view.name === 'bank') draw(); });
      } }, 'Restore Starters')),
    h('p', { class: 'note center' }, 'Your words are saved on this device.'));
};

function backUp() {
  const data = JSON.stringify({ bank: state.bank.map(({ name, words }) => ({ name, words })) }, null, 1);
  const url = URL.createObjectURL(new Blob([data], { type: 'application/json' }));
  h('a', { href: url, download: 'imposter-words.json' }).click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

/* ---------- One category ---------- */

screens.category = id => {
  const c = state.bank.find(x => x.id === id);
  const list = h('ul', { class: 'words' });
  const count = h('h2', { class: 'label' });
  const word = h('input', { type: 'text', placeholder: 'Word', 'aria-label': 'New word', maxlength: 60, autocomplete: 'off', autocapitalize: 'words' });
  const hints = h('input', { type: 'text', placeholder: 'Hints, split by commas (optional)', 'aria-label': 'Hints for the imposter', maxlength: 200, autocomplete: 'off' });

  const tip = h('p', { class: 'note first-note' }, 'Names, places, inside jokes: anything your group would know. With no hint, the imposter sees the category name instead.');

  function draw() {
    count.textContent = plural(c.words.length, 'Word');
    tip.hidden = c.words.length > 0;
    list.replaceChildren(...c.words.map(x => h('li', {},
      h('button', { class: 'word', type: 'button', onclick: () => editWord(c, x, draw) },
        h('span', { class: 'word-name' }, x.w), h('small', {}, x.h.length ? x.h.join(', ') : 'No hint')),
      h('button', { class: 'x', type: 'button', 'aria-label': 'Delete ' + x.w, onclick: () => {
        const at = c.words.indexOf(x);
        c.words.splice(at, 1); save(); draw();
        toast(`Deleted ${x.w}.`, () => { c.words.splice(at, 0, x); save(); if (view.arg === id) draw(); });
      } }, icon('x')))));
  }
  draw();

  function insert(fresh) {
    const have = new Set(c.words.map(x => x.w.toLocaleLowerCase()));
    const next = fresh.filter(x => !have.has(x.w.toLocaleLowerCase()));
    c.words.unshift(...next); save(); draw();
    return next.length;
  }

  const name = h('input', { class: 'name-input', type: 'text', value: c.name, 'aria-label': 'Category name', maxlength: 40, autocomplete: 'off',
    onchange: () => {
      const n = tidy(name.value, 40);
      if (!n || state.bank.some(x => x !== c && same(x.name, n))) {
        toast(n ? `You already have a category called ${n}.` : 'A category needs a name.');
        name.value = c.name; return;
      }
      name.value = c.name = n; save();
    },
    onkeydown: e => { if (e.key === 'Enter') name.blur(); } });

  return h('section', { class: 'category' },
    topBar(null, h('button', { class: 'link', type: 'button', onclick: () => shareCategory(c) }, icon('share'), 'Share')),
    h('h1', { class: 'sr' }, 'Edit ' + c.name),
    name,
    h('form', { class: 'add-word', onsubmit: e => {
      e.preventDefault();
      const w = tidy(word.value);
      if (!w) return word.focus();
      if (!insert([{ w, h: parseHints(hints.value) }])) toast(`${w} is already in here.`);
      word.value = hints.value = ''; word.focus();
    } }, word, hints, h('button', { class: 'btn btn-main', type: 'submit' }, 'Add Word')),
    h('div', { class: 'row' }, count,
      h('button', { class: 'link', type: 'button', onclick: () => pasteSheet(insert) }, 'Paste a List', icon('next'))),
    tip,
    list,
    h('div', { class: 'tools' }, h('button', { class: 'link quiet', type: 'button', onclick: () => {
      const at = state.bank.indexOf(c);
      state.bank.splice(at, 1); save(); go('bank');
      toast(`Deleted ${c.name}.`, () => { state.bank.splice(at, 0, c); save(); if (view.name === 'bank') go('bank'); });
    } }, 'Delete Category')));
};

function editWord(c, x, draw) {
  const word = h('input', { id: 'edit-word', type: 'text', value: x.w, maxlength: 60, autocomplete: 'off' });
  const hints = h('input', { id: 'edit-hints', type: 'text', value: x.h.join(', '), maxlength: 200, autocomplete: 'off' });
  openSheet('Edit Word', h('form', { class: 'stack', onsubmit: e => {
    e.preventDefault();
    const w = tidy(word.value);
    if (!w) return word.focus();
    if (c.words.some(o => o !== x && same(o.w, w))) return toast(`${w} is already in here.`);
    x.w = w; x.h = parseHints(hints.value);
    save(); draw(); sheetEl.close();
  } },
    h('label', { for: 'edit-word' }, 'Word'), word,
    h('label', { for: 'edit-hints' }, 'Hints, split by commas'), hints,
    h('button', { class: 'btn btn-main', type: 'submit' }, 'Save')));
}

function pasteSheet(insert) {
  const text = h('textarea', { rows: 9, 'aria-label': 'Words, one per line', placeholder: 'Pizza: shared, delivery\nTacos: folded\nSushi' });
  openSheet('Paste a List',
    h('p', { class: 'note' }, 'One word per line. Add a colon for hints if you want them.'),
    h('form', { class: 'stack', onsubmit: e => {
      e.preventDefault();
      const fresh = parseWords(text.value);
      if (!fresh.length) return text.focus();
      const n = insert(fresh);
      sheetEl.close();
      toast(n ? `Added ${plural(n, 'word')}.` : 'Those words are already in here.');
    } }, text, h('button', { class: 'btn btn-main', type: 'submit' }, 'Add Words')));
}

async function shareCategory(c) {
  if (!c.words.length) return toast('Add a word first.');
  const url = await shareLink(c);
  if (navigator.share && matchMedia('(pointer: coarse)').matches) {
    try { await navigator.share({ title: `Imposter: ${c.name}`, url }); return; }
    catch (e) { if (e.name === 'AbortError') return; }
  }
  try { await navigator.clipboard.writeText(url); toast('Link copied. Open it on any phone to add these words.'); }
  catch {
    const box = h('textarea', { rows: 5, readonly: true, 'aria-label': 'Share link' }, url);
    openSheet('Share', h('p', { class: 'note' }, 'Copy this link and open it on another phone.'), box);
    box.select();
  }
}

async function checkLink() {
  if (!location.hash.startsWith('#add=')) return;
  const packed = location.hash.slice(5);
  history.replaceState(history.state, '', location.pathname + location.search);
  try {
    const cat = await readLink(packed);
    if (!cat.name || !cat.words.length) throw 0;
    openSheet(cat.name,
      h('p', { class: 'note' }, `Someone shared ${plural(cat.words.length, 'word')} with you. Add them to your categories?`),
      h('button', { class: 'btn btn-main', type: 'button', onclick: () => {
        const n = mergeCategories([cat]);
        sheetEl.close();
        if (view.name === 'setup') refreshSetup(); else if (view.name === 'bank') go('bank');
        toast(n ? `Added ${plural(n, 'word')} to ${cat.name}.` : 'You already have all of these.');
      } }, 'Add Words'));
  } catch { toast('That share link is broken. Ask for a new one.'); }
}
addEventListener('hashchange', checkLink);

/* ---------- Forest scenery ---------- */

function forest() {
  let seed = 7;
  const r = (a, b) => { seed = (seed * 16807) % 2147483647; return a + (seed / 2147483647) * (b - a); };
  const f = n => n.toFixed(1);

  function fir(x, base, tall, wide) {
    const tiers = Math.round(tall / 15);
    const right = [], left = [];
    for (let i = 1; i <= tiers; i++) {
      const y = base - tall + (tall * i) / tiers;
      const w = (wide / 2) * Math.pow(i / tiers, .85);
      right.push(`${f(x + w * r(.82, 1.1))} ${f(y + r(1, 5))}`, `${f(x + w * .5)} ${f(y - 2)}`);
      left.unshift(`${f(x - w * .5)} ${f(y - 2)}`, `${f(x - w * r(.82, 1.1))} ${f(y + r(1, 5))}`);
    }
    return `M${f(x)} ${f(base - tall)}L${right.join('L')}L${left.join('L')}Z`;
  }
  const row = (step, base, lo, hi) => {
    let d = '';
    for (let x = -20; x < 1240; x += r(step * .6, step * 1.3)) { const t = r(lo, hi); d += fir(x, base, t, t * r(.36, .48)); }
    return d;
  };
  let stars = '';
  for (let i = 0; i < 46; i++) stars += `<circle cx="${f(r(0, 100))}%" cy="${f(r(2, 62))}%" r="${f(r(.5, 1.5))}" opacity="${f(r(.15, .6))}"/>`;

  const t = document.createElement('template');
  t.innerHTML = `<div class="forest" aria-hidden="true"><svg class="stars">${stars}</svg>
    <svg class="trees" viewBox="0 0 1200 300" preserveAspectRatio="xMidYMax slice">
      <path class="far" d="${row(38, 300, 130, 230)}"/><path class="near" d="${row(58, 306, 80, 185)}"/></svg></div>`;
  return t.content.firstChild;
}

// Fireflies drift up only while someone is holding.
function fireflies(canvas) {
  const ctx = canvas.getContext('2d');
  let flies = [], on = false, running = false, last = 0;
  function frame(now) {
    if (!canvas.isConnected) return;
    const dt = Math.min(now - last, 50) / 1000; last = now;
    const { width: W, height: H } = canvas;
    if (on && flies.length < 26 && Math.random() < .5) {
      flies.push({ x: Math.random() * W, y: H * (.55 + Math.random() * .45), v: H * (.05 + Math.random() * .09), t: 0, life: 1.4 + Math.random() * 1.4, s: Math.random() * 6 });
    }
    ctx.clearRect(0, 0, W, H);
    flies = flies.filter(p => (p.t += dt) < p.life);
    for (const p of flies) {
      p.y -= p.v * dt; p.x += Math.sin(p.t * 2.2 + p.s) * W * .035 * dt;
      const size = W * .012;
      const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, size);
      const a = Math.sin((p.t / p.life) * Math.PI) * .85;
      g.addColorStop(0, `rgba(228,223,214,${a})`); g.addColorStop(.25, `rgba(157,191,149,${a * .5})`); g.addColorStop(1, 'rgba(157,191,149,0)');
      ctx.fillStyle = g; ctx.fillRect(p.x - size, p.y - size, size * 2, size * 2);
    }
    if (on || flies.length) requestAnimationFrame(frame); else running = false;
  }
  return state => {
    on = state && !calm.matches;
    if (on && !running) {
      canvas.width = canvas.clientWidth; canvas.height = canvas.clientHeight;
      running = true; last = performance.now(); requestAnimationFrame(frame);
    }
  };
}

/* ---------- Pointer glow (mouse only) ---------- */

if (matchMedia('(hover: hover) and (pointer: fine)').matches && !calm.matches) {
  const glow = $('#glow');
  let x = innerWidth / 2, y = innerHeight / 2, tx = x, ty = y, busy = false;
  const drift = () => {
    x += (tx - x) * .12; y += (ty - y) * .12;
    glow.style.transform = `translate(${x}px, ${y}px)`;
    if (Math.abs(tx - x) + Math.abs(ty - y) > .5) requestAnimationFrame(drift); else busy = false;
  };
  addEventListener('pointermove', e => {
    tx = e.clientX; ty = e.clientY; glow.classList.add('show');
    if (!busy) { busy = true; requestAnimationFrame(drift); }
  }, { passive: true });
}

/* ---------- Start ---------- */

// Pick up a round that was in progress if the page was refreshed.
go(state.round ? { pass: 'pass', talk: 'talk', result: 'result' }[state.round.phase] || 'setup' : 'setup');
checkLink();

if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
