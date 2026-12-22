import test from 'node:test';
import assert from 'node:assert/strict';
import { KeyGuesser, STEPS, chordsInKey, degree, findChords, intervalName, keyName, keySignature,
  noteName, pitchClass, relativeKey, romanNumeral, scale, spell, spelledOctave } from '../src/theory.js';

const major = (position) => ({ position, mode: 'major' });
const minor = (position) => ({ position, mode: 'minor' });
const C = major(0), Am = minor(0);
const names = (fifths) => fifths.map(noteName).join(' ');
const chord = (notes, key = C) => findChords(notes, key)[0];

test('spells every key signature correctly', () => {
  const expected = [
    ['C D E F G A B', 'A B C D E F G'],
    ['G A B C D E F♯', 'E F♯ G A B C D'],
    ['D E F♯ G A B C♯', 'B C♯ D E F♯ G A'],
    ['A B C♯ D E F♯ G♯', 'F♯ G♯ A B C♯ D E'],
    ['E F♯ G♯ A B C♯ D♯', 'C♯ D♯ E F♯ G♯ A B'],
    ['B C♯ D♯ E F♯ G♯ A♯', 'G♯ A♯ B C♯ D♯ E F♯'],
    ['F♯ G♯ A♯ B C♯ D♯ E♯', 'D♯ E♯ F♯ G♯ A♯ B C♯'],
    ['D♭ E♭ F G♭ A♭ B♭ C', 'B♭ C D♭ E♭ F G♭ A♭'],
    ['A♭ B♭ C D♭ E♭ F G', 'F G A♭ B♭ C D♭ E♭'],
    ['E♭ F G A♭ B♭ C D', 'C D E♭ F G A♭ B♭'],
    ['B♭ C D E♭ F G A', 'G A B♭ C D E♭ F'],
    ['F G A B♭ C D E', 'D E F G A B♭ C'],
  ];
  expected.forEach(([maj, min], i) => {
    assert.equal(names(scale(major(i))), maj);
    assert.equal(names(scale(minor(i))), min);
  });
});

test('scale steps match the scale notes', () => {
  for (const mode of ['major', 'minor']) {
    for (let position = 0; position < 12; position++) {
      const pcs = scale({ position, mode }).map(pitchClass);
      const steps = pcs.map((pc, i) => (pcs[(i + 1) % 7] - pc + 12) % 12);
      assert.deepEqual(steps, STEPS[mode]);
    }
  }
});

test('describes keys', () => {
  assert.equal(keyName(relativeKey(major(9))), 'C minor');
  assert.equal(keySignature(major(1)), '1 sharp');
  assert.equal(keySignature(major(9)), '3 flats');
  assert.equal(degree(7, C), 5);
  assert.equal(degree(6, C), 0);
});

test('names notes outside the key by context', () => {
  assert.equal(noteName(spell(6, C)), 'F♯');
  assert.equal(noteName(spell(10, C)), 'B♭');
  assert.equal(noteName(spell(8, Am)), 'G♯');
  assert.equal(noteName(spell(6, major(7))), 'G♭');
});

test('octave numbers follow the letter name', () => {
  assert.equal(spelledOctave(60, 0), 4); // C4
  assert.equal(spelledOctave(60, 12), 3); // B♯3
  assert.equal(spelledOctave(59, -7), 4); // C♭4
  assert.equal(spelledOctave(61, -5), 4); // D♭4
});

test('names chords, inversions and alternatives', () => {
  assert.equal(chord([60, 64, 67]).name, 'C');
  assert.equal(chord([64, 67, 72]).name, 'C/E');
  assert.equal(chord([57, 60, 64]).name, 'Am');
  assert.equal(chord([55, 59, 62, 65]).name, 'G7');
  assert.equal(chord([59, 62, 65]).name, 'Bdim');
  assert.equal(chord([60, 65, 67]).name, 'Csus4');
  assert.deepEqual(findChords([60, 64, 67, 69], C).map((c) => c.name), ['C6', 'Am7/C']);
  assert.deepEqual(findChords([57, 60, 64, 67], C).map((c) => c.name), ['Am7', 'C6/A']);
  assert.deepEqual(findChords([60, 61, 62], C), []);
});

test('spells chord notes from the chord, not just the key', () => {
  assert.equal(names(chord([52, 56, 59]).notes), 'E G♯ B');
  assert.equal(names(chord([56, 59, 62]).notes), 'G♯ B D');
  assert.equal(names(chord([56, 60, 63]).notes), 'A♭ C E♭');
});

test('a chord root in the scale keeps its scale name', () => {
  assert.equal(chord([60, 63, 66, 69]).name, 'Cdim7');
  for (const mode of ['major', 'minor']) {
    for (let position = 0; position < 12; position++) {
      const key = { position, mode };
      for (const root of scale(key)) {
        for (const shape of [[0, 4, 7], [0, 3, 7], [0, 3, 6], [0, 4, 8], [0, 3, 6, 9], [0, 4, 7, 10]]) {
          const notes = shape.map((n) => 48 + pitchClass(root) + n);
          assert.equal(noteName(findChords(notes, key)[0].notes[0]), noteName(root));
        }
      }
    }
  }
});

test('chords in major and minor keys', () => {
  const list = (key) => chordsInKey(key).map((c) => `${c.roman}=${c.name}`).join(' ');
  assert.equal(list(C), 'I=C ii=Dm iii=Em IV=F V=G vi=Am vii°=Bdim');
  assert.equal(list(Am), 'i=Am ii°=Bdim III=C iv=Dm v=Em V=E VI=F VII=G');
});

test('roman numerals', () => {
  assert.equal(romanNumeral(chord([55, 59, 62, 65]), C), 'V7');
  assert.equal(romanNumeral(chord([59, 62, 65, 69]), C), 'viiø7');
  assert.equal(romanNumeral(chord([52, 56, 59]), C), null);
  assert.equal(romanNumeral(chord([52, 56, 59], Am), Am), 'V');
  assert.equal(romanNumeral(chord([56, 59, 62, 65], Am), Am), 'vii°7');
});

test('interval names', () => {
  assert.equal(intervalName(4), 'Major third');
  assert.equal(intervalName(12), 'Octave');
  assert.equal(intervalName(16), 'Major third plus an octave');
});

test('guesses the key from a chord progression', () => {
  const progression = [[0, 4, 7], [5, 9, 0], [7, 11, 2], [0, 4, 7]];
  for (let shift = 0; shift < 12; shift++) {
    const g = new KeyGuesser();
    progression.flat().forEach((n) => g.add(n + shift));
    assert.equal(pitchClass(scale(g.guess()[0])[0]), shift);
    assert.equal(g.guess()[0].mode, 'major');
  }
  const g = new KeyGuesser();
  [[9, 0, 4], [2, 5, 9], [4, 8, 11], [9, 0, 4]].flat().forEach((n) => g.add(n));
  assert.equal(keyName(g.guess()[0]), 'A minor');
  assert.deepEqual(new KeyGuesser().guess(), []);
});
