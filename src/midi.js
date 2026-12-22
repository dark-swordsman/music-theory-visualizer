// MIDI parsing and note tracking. No browser APIs here, so it can be tested in Node.

const PITCHES = ['C', 'C♯/D♭', 'D', 'D♯/E♭', 'E', 'F', 'F♯/G♭', 'G', 'G♯/A♭', 'A', 'A♯/B♭', 'B'];
export const PAD_CHANNEL = 10;

export const pitchName = (note) => PITCHES[note % 12];
export const octave = (note) => Math.floor(note / 12) - 1; // middle C (60) is C4
export const isBlackKey = (note) => [1, 3, 6, 8, 10].includes(note % 12);

export function parseMessage(data) {
  const [status, a = 0, b = 0] = data;
  if (status >= 0xf0) return { type: 'system', status };
  const channel = (status & 0x0f) + 1;
  switch (status & 0xf0) {
    case 0x80: return { type: 'noteoff', channel, note: a, velocity: b };
    case 0x90: // many keyboards send "note on, velocity 0" instead of note off
      return { type: b === 0 ? 'noteoff' : 'noteon', channel, note: a, velocity: b };
    case 0xa0: return { type: 'aftertouch', channel, note: a, value: b };
    case 0xb0: return { type: 'control', channel, controller: a, value: b };
    case 0xc0: return { type: 'program', channel, value: a };
    case 0xd0: return { type: 'pressure', channel, value: a };
    case 0xe0: return { type: 'pitchbend', channel, value: ((b << 7) | a) - 8192 };
    default: return { type: 'unknown', status };
  }
}

// Whether a port should count as something you play, before the user overrides it.
export function defaultRole(name) {
  if (/proxy/i.test(name)) return { play: false, reason: 'Copy of another device' };
  if (/Midi Through/i.test(name)) return { play: false, reason: 'Linux system port' };
  if (/\bDAW\b/i.test(name)) return { play: false, reason: 'DAW control port' };
  if (/MIDI Mix/i.test(name)) return { play: false, reason: 'Mixer: its buttons send notes too' };
  return { play: true, reason: 'Instrument' };
}

// ALSA client numbers ("36:0") can change between reconnects, so leave them out of saved settings.
export const stableName = (name) => name.replace(/\s+\d+:\d+$/, '');

// Tracks which notes are pressed, and which only ring on because of the sustain pedal.
export class NoteTracker {
  #notes = new Map(); // "port|channel|note" -> { note, velocity, pressed }
  #pedals = new Set(); // "port|channel"

  handle(port, msg) {
    const source = `${port}|${msg.channel}`;
    const key = `${source}|${msg.note}`;
    if (msg.type === 'noteon') {
      this.#notes.set(key, { source, note: msg.note, velocity: msg.velocity, pressed: true });
    } else if (msg.type === 'noteoff') {
      const held = this.#notes.get(key);
      if (held && this.#pedals.has(source)) held.pressed = false;
      else this.#notes.delete(key);
    } else if (msg.type === 'control' && msg.controller === 64) {
      if (msg.value >= 64) this.#pedals.add(source);
      else {
        this.#pedals.delete(source);
        this.#remove((n) => n.source === source && !n.pressed);
      }
    } else if (msg.type === 'control' && (msg.controller === 120 || msg.controller === 123)) {
      this.#remove((n) => n.source === source); // all sound off / all notes off
    }
  }

  clearPort(port) {
    this.#remove((n) => n.source.startsWith(`${port}|`));
    for (const p of this.#pedals) if (p.startsWith(`${port}|`)) this.#pedals.delete(p);
  }

  get pedalDown() { return this.#pedals.size > 0; }

  // One entry per key, lowest first, merged across instruments.
  active() {
    const merged = new Map();
    for (const { note, velocity, pressed } of this.#notes.values()) {
      const old = merged.get(note);
      if (!old || (pressed && !old.pressed)) merged.set(note, { note, velocity, pressed });
    }
    return [...merged.values()].sort((x, y) => x.note - y.note);
  }

  #remove(test) {
    for (const [key, n] of this.#notes) if (test(n)) this.#notes.delete(key);
  }
}
