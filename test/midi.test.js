import test from 'node:test';
import assert from 'node:assert/strict';
import { NoteTracker, defaultRole, octave, parseMessage, pitchName, stableName } from '../src/midi.js';

const send = (t, port, ...bytes) => t.handle(port, parseMessage(bytes));
const pressed = (t) => t.active().map((n) => [n.note, n.pressed]);

test('names notes with middle C as C4', () => {
  assert.equal(pitchName(60) + octave(60), 'C4');
  assert.equal(pitchName(66), 'F♯/G♭');
  assert.equal(pitchName(21) + octave(21), 'A0');
});

test('treats note on with zero velocity as note off', () => {
  assert.equal(parseMessage([0x90, 60, 0]).type, 'noteoff');
});

test('centers pitch bend on zero', () => {
  assert.equal(parseMessage([0xe0, 0, 64]).value, 0);
});

test('sustain pedal keeps released notes until lifted', () => {
  const t = new NoteTracker();
  send(t, 'a', 0x90, 60, 100);
  send(t, 'a', 0x90, 64, 100);
  send(t, 'a', 0xb0, 64, 127);
  send(t, 'a', 0x80, 60, 0);
  assert.deepEqual(pressed(t), [[60, false], [64, true]]);
  send(t, 'a', 0xb0, 64, 0);
  assert.deepEqual(pressed(t), [[64, true]]);
});

test('same note on two keyboards stays until both release', () => {
  const t = new NoteTracker();
  send(t, 'a', 0x90, 60, 100);
  send(t, 'b', 0x90, 60, 100);
  send(t, 'a', 0x80, 60, 0);
  assert.deepEqual(pressed(t), [[60, true]]);
  send(t, 'b', 0x80, 60, 0);
  assert.deepEqual(pressed(t), []);
});

test('unplugging clears that device only', () => {
  const t = new NoteTracker();
  send(t, 'a', 0x90, 60, 100);
  send(t, 'b', 0x90, 62, 100);
  t.clearPort('a');
  assert.deepEqual(pressed(t), [[62, true]]);
});

test('only the real keyboards count as instruments by default', () => {
  const play = (n) => defaultRole(n).play;
  assert.equal(play('Example Keys 61:Example Keys 61 MIDI In 20:0'), true);
  assert.equal(play('Mini Keys 32:Mini Keys 32 MIDI 1 24:0'), true);
  assert.equal(play('Example Keys 61:Example Keys 61 DAW In 20:1'), false);
  assert.equal(play('MIDI Mix:MIDI Mix MIDI 1 28:0'), false);
  assert.equal(play('MIDI Proxy:Mini Keys 128:1'), false);
});

test('saved names ignore changing ALSA numbers', () => {
  assert.equal(stableName('Mini Keys:MIDI 1 24:0'), 'Mini Keys:MIDI 1');
});
