// Draws each view from the shared state: { key, active, chord, preview }.
import { isBlackKey } from './midi.js';
import { STEPS, chordsInKey, degree, intervalName, keyName, keySignature, noteName, pitchClass,
  relativeKey, romanNumeral, scale, spell, spelledOctave, tonic } from './theory.js';

const $ = (id) => document.getElementById(id);

export function el(tag, className = '', text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function svg(tag, attrs, text) {
  const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  if (text !== undefined) node.textContent = text;
  return node;
}

const point = (slot, radius) => {
  const angle = (slot * 30 - 90) * Math.PI / 180;
  return [radius * Math.cos(angle), radius * Math.sin(angle)].map((n) => n.toFixed(2));
};

const ROLES = {
  major: {
    I: 'Home. Everything settles here.', ii: 'Leads toward V.', iii: 'Soft and in between, close to home.',
    IV: 'A step away from home.', V: 'Tension. Pulls back home.', vi: 'The minor cousin of home.',
    'vii°': 'Unstable. Leans home.',
  },
  minor: {
    i: 'Home. Everything settles here.', 'ii°': 'Unstable. Leads toward V.', III: 'The major cousin of home.',
    iv: 'A step away from home.', v: 'A gentle pull home.', V: 'Raised 7th note: a strong pull home.',
    VI: 'Bright, away from home.', VII: 'Often leads to III, or back home.',
  },
};

const DEGREES = ['home', '2nd', '3rd', '4th', '5th', '6th', '7th'];

const tone = (pc, key) => {
  const d = degree(pc, key);
  return d === 1 ? 'home' : d ? 'scale' : '';
};

// Keyboard ------------------------------------------------------------------

const keys = new Map();

export function buildKeyboard(press, release) {
  const width = 100 / 52; // an 88-key piano has 52 white keys
  let whites = 0;
  for (let note = 21; note <= 108; note++) {
    const black = isBlackKey(note);
    const node = el('div');
    node.style.left = `${black ? (whites - 0.3) * width : whites * width}%`;
    node.style.width = `${black ? width * 0.6 : width}%`;
    if (!black) whites++;
    const mark = el('span', 'mark');
    node.append(mark);
    node.onpointerdown = (e) => { node.setPointerCapture(e.pointerId); press(note, e.shiftKey); };
    node.onpointerup = node.onpointercancel = () => release(note);
    keys.set(note, { node, mark, black });
    $('keyboard').append(node);
  }
}

function drawKeyboard({ key, active, preview }) {
  const playing = new Map(active.map((n) => [n.note, n]));
  for (const [note, { node, mark, black }] of keys) {
    const pc = note % 12;
    const n = playing.get(note);
    node.className = ['key', black && 'black', tone(pc, key), n && 'on', n && !degree(pc, key) && 'out',
      n && !n.pressed && 'sustained', preview?.midi.includes(note) && 'preview'].filter(Boolean).join(' ');
    mark.textContent = degree(pc, key) || '';
  }
}

// Now playing ---------------------------------------------------------------

function describe({ key, active, chord, alternatives }, spelled) {
  const pcs = [...new Set(active.map((n) => n.note % 12))];
  const home = keyName(key);
  if (!pcs.length) return ['Play something', `Try walking up the numbered keys from ${noteName(tonic(key))}.`];

  const outside = pcs.filter((pc) => !degree(pc, key)).map((pc) => noteName(spelled.get(pc) ?? spell(pc, key)));
  const fit = outside.length ? `Outside ${home}: ${outside.join(', ')}.` : `All in ${home}.`;

  if (pcs.length === 1) {
    const d = degree(pcs[0], key);
    return [noteName(spell(pcs[0], key)),
      d === 1 ? `The home note of ${home}.` : d ? `The ${DEGREES[d - 1]} note of ${home}.` : `Outside ${home}.`];
  }
  if (pcs.length === 2) {
    const semitones = active.length === 2 ? active[1].note - active[0].note : (pcs[1] - pcs[0] + 12) % 12;
    const steps = `${semitones} half step${semitones === 1 ? '' : 's'} apart.`;
    const power = semitones % 12 === 7 ? ` Also called a power chord: ${noteName(spell(pcs[0], key))}5.` : '';
    return [intervalName(semitones), `${steps}${power} ${fit}`];
  }
  if (!chord) return ['No common chord name', fit];

  const roman = romanNumeral(chord, key);
  const triad = roman && chordsInKey(key).find((c) => c.rootPc === chord.rootPc && c.triad === chord.triad);
  const parts = [`${chord.fullName[0].toUpperCase()}${chord.fullName.slice(1)}` +
    (chord.inverted ? `, with ${noteName(chord.bassNote)} at the bottom.` : '.')];
  if (roman) parts.push(`This is ${roman} in ${home}.${triad ? ` ${ROLES[key.mode][triad.roman]}` : ''}`);
  else parts.push(fit);
  if (alternatives.length) parts.push(`Could also be ${alternatives.map((c) => c.name).join(' or ')}.`);
  return [chord.name, parts.join(' ')];
}

function drawNow(state) {
  const { key, active, chord } = state;
  const spelled = new Map(chord?.notes.map((f) => [pitchClass(f), f]));
  $('notes').replaceChildren(...active.map((n) => {
    const pc = n.note % 12;
    const f = spelled.get(pc) ?? spell(pc, key);
    return el('span', `note ${degree(pc, key) ? '' : 'out'} ${n.pressed ? 'pressed' : ''}`,
      `${noteName(f)}${spelledOctave(n.note, f)}`);
  }));
  const [headline, detail] = describe(state, spelled);
  $('headline').textContent = headline;
  $('detail').textContent = detail;
}

// Scale ---------------------------------------------------------------------

let scaleNodes = [];

function buildScale(key) {
  const other = { position: (key.position + (key.mode === 'major' ? 9 : 3)) % 12, mode: relativeKey(key).mode };
  $('scale-title').textContent = `The ${keyName(key)} scale (${keySignature(key)})`;
  const notes = scale(key);
  scaleNodes = [];
  const row = [];
  [...notes, notes[0]].forEach((f, i) => {
    const node = el('div', `step-note ${i % 7 === 0 ? 'home' : ''}`);
    node.append(el('b', '', noteName(f)), el('small', '', i % 7 === 0 ? 'home' : `${i + 1}`));
    scaleNodes.push({ node, pc: pitchClass(f) });
    row.push(node);
    if (i < 7) row.push(el('div', `step ${STEPS[key.mode][i] === 1 ? 'half' : ''}`, STEPS[key.mode][i] === 1 ? 'half' : 'whole'));
  });
  $('scale').replaceChildren(...row);
  const pattern = STEPS[key.mode].map((s) => (s === 1 ? 'half' : 'whole')).join(', ');
  const compare = key.mode === 'major'
    ? `Lower the 3rd, 6th and 7th by a half step and it becomes ${keyName(other)}.`
    : `Raise the 3rd, 6th and 7th by a half step and it becomes ${keyName(other)}. Players also often raise just the 7th, for a stronger pull home.`;
  $('scale-hint').textContent =
    `Every ${key.mode} scale uses the same steps: ${pattern}. ${compare} ${keyName(relativeKey(key))} uses these same notes with a different home.`;
}

// Chords in the key ---------------------------------------------------------

let chordNodes = [];

function buildChords(key, onPreview) {
  $('chords-title').textContent = `Chords in ${keyName(key)}`;
  chordNodes = chordsInKey(key).map((chord) => {
    const node = el('button', 'chord');
    node.append(el('small', '', chord.roman), el('b', '', chord.name),
      el('span', 'chord-notes', chord.notes.map(noteName).join(' ')), el('span', 'role', ROLES[key.mode][chord.roman]));
    node.title = ROLES[key.mode][chord.roman];
    node.onclick = () => onPreview(chord);
    return { node, chord };
  });
  $('chords').replaceChildren(...chordNodes.map((c) => c.node));
}

// Circle of fifths ----------------------------------------------------------

let wedges = [];
let fifthDots = [];

export function buildFifths(onKey) {
  for (let position = 0; position < 12; position++) {
    for (const [mode, inner, outer] of [['major', 90, 138], ['minor', 48, 90]]) {
      const key = { position, mode };
      const [a, b, c, d] = [point(position - 0.5, outer), point(position + 0.5, outer),
        point(position + 0.5, inner), point(position - 0.5, inner)];
      const node = svg('g', { tabindex: 0, role: 'button', 'aria-label': keyName(key) });
      const [x, y] = point(position, (inner + outer) / 2);
      const suffix = mode === 'minor' ? 'm' : '';
      const label = noteName(tonic(key)) + suffix;
      const text = svg('text', { x, y, class: mode });
      if (position === 6) {
        text.append(svg('tspan', { x, dy: '-0.5em' }, label),
          svg('tspan', { x, dy: '1em' }, noteName(tonic(key) - 12) + suffix));
      } else text.textContent = label;
      node.append(svg('path', { d: `M${a}A${outer} ${outer} 0 0 1 ${b}L${c}A${inner} ${inner} 0 0 0 ${d}Z` }), text);
      node.onclick = () => onKey(key);
      node.onkeydown = (e) => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onKey(key); }
      };
      wedges.push({ node, key, rootPc: pitchClass(tonic(key)) });
      $('fifths').append(node);
    }
    const [cx, cy] = point(position, 148);
    const dot = svg('circle', { cx, cy, r: 6 });
    fifthDots.push({ dot, pc: pitchClass(position) });
    $('fifths').append(dot);
  }
}

function drawFifths({ key, active, chord }) {
  const pcs = new Set(active.map((n) => n.note % 12));
  for (const w of wedges) {
    const distance = Math.min((w.key.position - key.position + 12) % 12, (key.position - w.key.position + 12) % 12);
    const selected = distance === 0 && w.key.mode === key.mode;
    const triad = w.key.mode === 'major' ? 'maj' : 'min';
    const playing = chord && chord.triad === triad && chord.rootPc === w.rootPc;
    w.node.setAttribute('class', `wedge ${selected ? 'home' : distance <= 1 ? 'near' : ''} ${playing ? 'on' : ''}`);
    w.node.setAttribute('aria-pressed', selected);
  }
  for (const { dot, pc } of fifthDots) {
    dot.setAttribute('class', `dot ${pcs.has(pc) ? (degree(pc, key) ? 'on' : 'on out') : ''}`);
  }
}

// Chromatic circle ----------------------------------------------------------

function drawChromatic({ key, active, chord }) {
  const pcs = [...new Set(active.map((n) => n.note % 12))].sort((a, b) => a - b);
  const spelled = new Map(chord?.notes.map((f) => [pitchClass(f), f]));
  const nodes = [svg('circle', { r: 118, class: 'ring' })];
  if (pcs.length > 1) nodes.push(svg('polygon', { points: pcs.map((pc) => point(pc, 118).join()).join(' '), class: 'shape' }));
  for (let pc = 0; pc < 12; pc++) {
    const [x, y] = point(pc, 118);
    const on = pcs.includes(pc);
    const node = svg('g', { class: `pitch ${tone(pc, key)} ${on ? (degree(pc, key) ? 'on' : 'on out') : ''}` });
    node.append(svg('circle', { cx: x, cy: y, r: 20 }), svg('text', { x, y }, noteName(spelled.get(pc) ?? spell(pc, key))));
    nodes.push(node);
  }
  $('chromatic').replaceChildren(...nodes);
}

// ---------------------------------------------------------------------------

export function drawKey(key, onPreview) {
  buildScale(key);
  buildChords(key, onPreview);
}

export function draw(state) {
  const { active, chord, preview } = state;
  const pcs = new Set(active.map((n) => n.note % 12));
  drawKeyboard(state);
  drawNow(state);
  drawFifths(state);
  drawChromatic(state);
  for (const { node, pc } of scaleNodes) node.classList.toggle('on', pcs.has(pc));
  for (const c of chordNodes) {
    c.node.classList.toggle('on', Boolean(chord && chord.rootPc === c.chord.rootPc && chord.triad === c.chord.triad));
    c.node.classList.toggle('preview', preview?.chord === c.chord);
    c.node.setAttribute('aria-pressed', preview?.chord === c.chord);
  }
}
