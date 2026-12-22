// Music theory rules. No browser APIs here, so it can be tested in Node.
//
// Note names are stored as positions on the line of fifths (... B♭=-2, F=-1, C=0, G=1, D=2 ...).
// Unlike a piano key number, that keeps F♯ (6) and G♭ (-6) apart, so spelling stays correct.

const mod = (n, m) => ((n % m) + m) % m;
const ACCIDENTALS = { '-2': '𝄫', '-1': '♭', 0: '', 1: '♯', 2: '𝄪' };

export const pitchClass = (fifth) => mod(fifth * 7, 12);

export function noteName(fifth) {
  const accidentals = Math.floor((fifth + 1) / 7);
  return 'FCGDAEB'[mod(fifth + 1, 7)] +
    (ACCIDENTALS[accidentals] ?? (accidentals > 0 ? '♯' : '♭').repeat(Math.abs(accidentals)));
}

// Octave numbers follow the letter: the key for C4 is B♯3 when written as B♯, and B3 is C♭4.
export function spelledOctave(midiNote, fifth) {
  const accidentals = Math.floor((fifth + 1) / 7);
  return Math.floor((midiNote - accidentals) / 12) - 1;
}

// A key is { position, mode }. Position is its place on the circle of fifths, clockwise from C
// major / A minor, which share position 0 because they use the same notes.
const majorFifth = (position) => (position <= 6 ? position : position - 12);
export const tonic = (key) => majorFifth(key.position) + (key.mode === 'minor' ? 3 : 0);
export const keyName = (key) => `${noteName(tonic(key))} ${key.mode}`;
export const relativeKey = (key) => ({ ...key, mode: key.mode === 'major' ? 'minor' : 'major' });

export function keySignature(key) {
  const n = majorFifth(key.position);
  if (n === 0) return 'no sharps or flats';
  return `${Math.abs(n)} ${n > 0 ? 'sharp' : 'flat'}${Math.abs(n) === 1 ? '' : 's'}`;
}

const SCALES = { major: [0, 2, 4, -1, 1, 3, 5], minor: [0, 2, -3, -1, 1, -4, -2] };
export const STEPS = { major: [2, 2, 1, 2, 2, 2, 1], minor: [2, 1, 2, 2, 1, 2, 2] };

export const scale = (key) => SCALES[key.mode].map((offset) => tonic(key) + offset);

// 1-7 if the pitch class is in the key's scale, otherwise 0.
export const degree = (pc, key) => scale(key).findIndex((f) => pitchClass(f) === pc) + 1;

// The usual name for a pitch class in a key: scale notes, plus ♭2 ♭3 ♯4 ♭6 ♭7 (major)
// or ♭2 ♯3 ♯4 ♯6 ♯7 (minor) for the notes in between.
export function spell(pc, key) {
  const t = tonic(key);
  for (let f = t - 5; f <= t + 6; f++) if (pitchClass(f) === pc) return f;
}

// Intervals above the root, as line-of-fifths offsets.
const I = { b3: -3, 3: 4, 4: -1, b5: -6, 5: 1, s5: 8, 6: 3, bb7: -9, b7: -2, 7: 5, 9: 2 };

// Listed from most to least common; earlier entries win when several fit.
const CHORDS = [
  ['', 'major', [I[3], I[5]], 'maj'],
  ['m', 'minor', [I.b3, I[5]], 'min'],
  ['7', 'dominant seventh', [I[3], I[5], I.b7], 'maj', '7'],
  ['maj7', 'major seventh', [I[3], I[5], I[7]], 'maj', 'maj7'],
  ['m7', 'minor seventh', [I.b3, I[5], I.b7], 'min', '7'],
  ['dim', 'diminished', [I.b3, I.b5], 'dim'],
  ['m7♭5', 'half-diminished seventh', [I.b3, I.b5, I.b7], 'dim', 'ø7'],
  ['dim7', 'diminished seventh', [I.b3, I.b5, I.bb7], 'dim', '7'],
  ['aug', 'augmented', [I[3], I.s5], 'aug'],
  ['sus4', 'suspended fourth', [I[4], I[5]]],
  ['sus2', 'suspended second', [I[9], I[5]]],
  ['6', 'major sixth', [I[3], I[5], I[6]], 'maj', null],
  ['m6', 'minor sixth', [I.b3, I[5], I[6]], 'min', null],
  ['add9', 'major with added ninth', [I[3], I[5], I[9]], 'maj', null],
  ['m(add9)', 'minor with added ninth', [I.b3, I[5], I[9]], 'min', null],
  ['9', 'dominant ninth', [I[3], I[5], I.b7, I[9]], 'maj', null],
  ['maj9', 'major ninth', [I[3], I[5], I[7], I[9]], 'maj', null],
  ['m9', 'minor ninth', [I.b3, I[5], I.b7, I[9]], 'min', null],
  ['7sus4', 'dominant seventh, suspended fourth', [I[4], I[5], I.b7]],
  ['m(maj7)', 'minor with major seventh', [I.b3, I[5], I[7]], 'min', null],
  ['7(no5)', 'dominant seventh without its fifth', [I[3], I.b7], 'maj', null],
  ['maj7(no5)', 'major seventh without its fifth', [I[3], I[7]], 'maj', null],
  ['m7(no5)', 'minor seventh without its fifth', [I.b3, I.b7], 'min', null],
].map(([suffix, quality, offsets, triad = null, seventh = '']) =>
  ({ suffix, quality, offsets: [0, ...offsets], triad, seventh }));

// A root in the scale keeps its scale name. Otherwise, of the ways to name it (such as G♯ or A♭),
// pick the one whose chord notes sit closest to the key.
function spellChord(rootPc, offsets, key) {
  const centre = majorFifth(key.position) + 2;
  const cost = (root) => offsets.reduce((sum, o) => sum + Math.abs(root + o - centre), 0);
  const near = spell(rootPc, key);
  const root = degree(rootPc, key) ? near : [near, near - 12, near + 12].reduce((best, r) => (cost(r) < cost(best) ? r : best));
  return offsets.map((o) => root + o);
}

// Every chord that exactly fits the notes, best reading first. `midiNotes` must be sorted low to high.
export function findChords(midiNotes, key) {
  const pcs = [...new Set(midiNotes.map((n) => n % 12))];
  if (pcs.length < 3) return [];
  const bass = pcs[0];
  const found = [];
  CHORDS.forEach((type, rank) => {
    if (type.offsets.length !== pcs.length) return;
    for (const rootPc of pcs) {
      if (!type.offsets.every((o) => pcs.includes(mod(rootPc + pitchClass(o), 12)))) continue;
      const notes = spellChord(rootPc, type.offsets, key);
      const bassNote = notes.find((f) => pitchClass(f) === bass);
      const inverted = rootPc !== bass;
      found.push({
        name: noteName(notes[0]) + type.suffix + (inverted ? `/${noteName(bassNote)}` : ''),
        fullName: `${noteName(notes[0])} ${type.quality}`,
        rootPc, notes, bassNote, inverted, triad: type.triad, seventh: type.seventh,
        rank: rank + (inverted ? CHORDS.length : 0),
      });
    }
  });
  // The lowest note decides between readings such as C6 and Am7, so root-in-bass wins.
  return found.sort((a, b) => a.rank - b.rank);
}

const NUMERALS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];
const MARKS = { maj: '', min: '', dim: '°', aug: '+' };

function numeral(deg, triad, seventh = '') {
  const base = triad === 'min' || triad === 'dim' ? NUMERALS[deg - 1].toLowerCase() : NUMERALS[deg - 1];
  return base + (seventh.startsWith('ø') ? seventh : MARKS[triad] + seventh);
}

// Roman numeral for a triad or seventh chord belonging to the key, otherwise null.
// In minor keys the raised 7th is allowed for the V and vii° chords, as is standard practice.
export function romanNumeral(chord, key) {
  if (!chord.triad || chord.seventh === null) return null;
  const pcs = chord.notes.map(pitchClass);
  const deg = degree(chord.rootPc, key);
  if (deg && pcs.every((pc) => degree(pc, key))) return numeral(deg, chord.triad, chord.seventh);
  if (key.mode === 'minor') {
    const home = pitchClass(tonic(key));
    const raised7 = mod(home - 1, 12);
    const fits = pcs.every((pc) => pc === raised7 || (degree(pc, key) && degree(pc, key) !== 7));
    if (fits && deg === 5) return numeral(5, chord.triad, chord.seventh);
    if (fits && chord.rootPc === raised7) return numeral(7, chord.triad, chord.seventh);
  }
  return null;
}

// The three-note chords built on each scale note. Minor keys also get the major V.
export function chordsInKey(key) {
  const s = scale(key);
  const build = (i, notes) => {
    const [root, third, fifth] = notes.map(pitchClass);
    const a = mod(third - root, 12);
    const b = mod(fifth - root, 12);
    const triad = b === 6 ? 'dim' : a === 4 ? 'maj' : 'min';
    const suffix = { maj: '', min: 'm', dim: 'dim' }[triad];
    return { roman: numeral(i + 1, triad), name: noteName(notes[0]) + suffix, notes, triad, rootPc: root };
  };
  const chords = s.map((f, i) => build(i, [f, s[(i + 2) % 7], s[(i + 4) % 7]]));
  if (key.mode === 'minor') chords.splice(5, 0, build(4, [s[4], s[4] + 4, s[1]]));
  return chords;
}

const INTERVALS = ['Unison', 'Minor second', 'Major second', 'Minor third', 'Major third', 'Perfect fourth',
  'Tritone', 'Perfect fifth', 'Minor sixth', 'Major sixth', 'Minor seventh', 'Major seventh'];

export function intervalName(semitones) {
  if (semitones === 12) return 'Octave';
  const octaves = Math.floor(semitones / 12);
  if (semitones % 12 === 0) return `${octaves} octaves`;
  const extra = octaves === 0 ? '' : octaves === 1 ? ' plus an octave' : ` plus ${octaves} octaves`;
  return INTERVALS[semitones % 12] + extra;
}

// Krumhansl-Kessler key profiles: how well each note fits a key, measured in listening experiments.
const PROFILES = {
  major: [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88],
  minor: [6.33, 2.68, 3.52, 5.38, 2.6, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17],
};

function correlation(xs, ys) {
  const mean = (v) => v.reduce((a, b) => a + b, 0) / v.length;
  const mx = mean(xs), my = mean(ys);
  let xy = 0, xx = 0, yy = 0;
  xs.forEach((x, i) => {
    xy += (x - mx) * (ys[i] - my);
    xx += (x - mx) ** 2;
    yy += (ys[i] - my) ** 2;
  });
  return xx && yy ? xy / Math.sqrt(xx * yy) : 0;
}

// Guesses the key from recently played notes. Older notes fade as new ones arrive, not with time.
export class KeyGuesser {
  #weights = Array(12).fill(0);
  #count = 0;

  add(note) {
    this.#weights = this.#weights.map((w) => w * 0.95);
    this.#weights[note % 12] += 1;
    this.#count++;
  }

  // Best two keys, or [] until there is enough to go on.
  guess() {
    if (this.#count < 8 || this.#weights.filter((w) => w > 0.2).length < 5) return [];
    const ranked = [];
    for (let position = 0; position < 12; position++) {
      for (const mode of ['major', 'minor']) {
        const key = { position, mode };
        const home = pitchClass(tonic(key));
        const profile = this.#weights.map((_, pc) => PROFILES[mode][mod(pc - home, 12)]);
        ranked.push({ key, score: correlation(this.#weights, profile) });
      }
    }
    return ranked.sort((a, b) => b.score - a.score).slice(0, 2).map((r) => r.key);
  }
}
