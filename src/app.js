import { NoteTracker, PAD_CHANNEL, defaultRole, octave, parseMessage, pitchName, stableName } from './midi.js';
import { KeyGuesser, findChords, keyName, pitchClass, relativeKey } from './theory.js';
import { buildThemePanel } from './theme-panel.js';
import { buildFifths, buildKeyboard, draw, drawKey, el } from './views.js';

const $ = (id) => document.getElementById(id);
const load = (name, fallback) => JSON.parse(localStorage.getItem(name)) ?? fallback;
const save = (name, value) => localStorage.setItem(name, JSON.stringify(value));

const tracker = new NoteTracker();
const guesser = new KeyGuesser();
const devices = new Map(); // port id -> { input, name, play, light, timer }
const savedDevices = load('midi-devices', {});
const LOG_LIMIT = 200;
let key = load('key', { position: 0, mode: 'major' });
let preview = null; // { chord, midi } picked from the chord list
let access = null;
let drawPending = false;

// Shared state --------------------------------------------------------------

function render() {
  drawPending = false;
  const active = tracker.active();
  // With the pedal down old notes pile up, so prefer the keys under your fingers if they make a chord.
  const all = findChords(active.map((n) => n.note), key);
  const pressed = findChords(active.filter((n) => n.pressed).map((n) => n.note), key);
  const [chord = null, ...alternatives] = pressed.length ? pressed : all;
  draw({ key, active, chord, alternatives, preview });
  renderGuess();
}

function requestRender() {
  if (drawPending) return;
  drawPending = true;
  requestAnimationFrame(render);
}

function play(source, msg) {
  if (msg.type === 'noteon') guesser.add(msg.note);
  tracker.handle(source, msg);
  requestRender();
}

function setKey(next) {
  key = { position: next.position, mode: next.mode };
  preview = null;
  save('key', key);
  $('key').value = `${key.position} ${key.mode}`;
  $('relative').textContent = `Switch to ${keyName(relativeKey(key))}`;
  $('relative').title = 'Same notes, different home';
  drawKey(key, togglePreview);
  requestRender();
}

function togglePreview(chord) {
  if (preview?.chord === chord) preview = null;
  else {
    const [root, third, fifth] = chord.notes.map(pitchClass);
    const base = 60 + root - (root > 7 ? 12 : 0); // keep it near middle C
    preview = { chord, midi: [base, base + (third - root + 12) % 12, base + (fifth - root + 12) % 12] };
  }
  requestRender();
}

let shownGuess = '';
function renderGuess() {
  const guess = guesser.guess();
  const id = guess.map(keyName).join() + keyName(key);
  if (id === shownGuess) return;
  shownGuess = id;
  $('guess').replaceChildren();
  if (!guess.length) return;
  if (keyName(guess[0]) === keyName(key)) {
    $('guess').textContent = 'Your playing fits this key';
    return;
  }
  const buttons = guess.filter((k) => keyName(k) !== keyName(key)).map((k) => {
    const button = el('button', '', keyName(k));
    button.onclick = () => setKey(k);
    return button;
  });
  $('guess').append('Sounds like: ', ...buttons);
}

function buildKeyMenu() {
  for (const mode of ['major', 'minor']) {
    const group = el('optgroup');
    group.label = mode;
    const options = Array.from({ length: 12 }, (_, position) => ({ position, mode }))
      .sort((a, b) => keyName(a).localeCompare(keyName(b)));
    for (const k of options) {
      const option = el('option', '', keyName(k));
      option.value = `${k.position} ${k.mode}`;
      group.append(option);
    }
    $('key').append(group);
  }
  $('key').onchange = () => {
    const [position, mode] = $('key').value.split(' ');
    setKey({ position: Number(position), mode });
  };
  $('relative').onclick = () => setKey(relativeKey(key));
}

// MIDI devices --------------------------------------------------------------

function describe(msg) {
  const name = msg.note === undefined ? '' : `${pitchName(msg.note)} ${octave(msg.note)}`;
  switch (msg.type) {
    case 'noteon': return `Note on   ${name}  velocity ${msg.velocity}`;
    case 'noteoff': return `Note off  ${name}`;
    case 'control': return msg.controller === 64
      ? `Sustain pedal ${msg.value >= 64 ? 'down' : 'up'}`
      : `Control ${msg.controller} = ${msg.value}`;
    case 'aftertouch': return `Key pressure ${name} = ${msg.value}`;
    default: return `${msg.type} ${msg.value ?? ''}`;
  }
}

function onMessage(device, event) {
  const msg = parseMessage(event.data);
  if (msg.status >= 0xf8) return; // clock and keep-alive messages would flood the log

  device.light.classList.add('active');
  clearTimeout(device.timer);
  device.timer = setTimeout(() => device.light.classList.remove('active'), 150);

  if (device.play && msg.channel !== PAD_CHANNEL) play(device.input.id, msg);

  const channel = msg.channel ? `ch ${msg.channel}` : '';
  $('log').prepend(el('li', '', `${device.name}  ${channel}  ${describe(msg)}`));
  if ($('log').children.length > LOG_LIMIT) $('log').lastChild.remove();
}

function forget(id, device) {
  device.input.onmidimessage = null;
  tracker.clearPort(id);
  devices.delete(id);
}

function listDevices() {
  const inputs = [...access.inputs.values()].filter((i) => i.state === 'connected');
  const present = new Set(inputs.map((i) => i.id));
  for (const [id, device] of devices) if (!present.has(id)) forget(id, device);

  for (const input of inputs) {
    if (devices.has(input.id)) continue;
    const name = stableName(input.name);
    const role = defaultRole(name);
    const device = { input, name, reason: role.reason, play: savedDevices[name] ?? role.play, light: el('span', 'light') };
    input.onmidimessage = (event) => onMessage(device, event);
    devices.set(input.id, device);
  }

  const sorted = [...devices.values()].sort((a, b) => b.play - a.play || a.name.localeCompare(b.name));
  $('devices').replaceChildren(...sorted.map((device) => {
    const box = el('input');
    box.type = 'checkbox';
    box.checked = device.play;
    box.onchange = () => {
      device.play = box.checked;
      savedDevices[device.name] = box.checked;
      save('midi-devices', savedDevices);
      if (!box.checked) tracker.clearPort(device.input.id);
      showStatus();
      requestRender();
    };
    const label = el('label');
    label.append(box, device.light, el('span', '', device.name), el('span', 'reason', device.reason));
    const item = el('li');
    item.append(label);
    return item;
  }));
  showStatus();
  requestRender();
}

function showStatus() {
  const playing = [...devices.values()].filter((d) => d.play).map((d) => d.name.split(':')[0]);
  $('status').textContent = playing.length ? `Listening to ${playing.join(', ')}` : 'No instruments connected';
}

async function connect() {
  if (!navigator.requestMIDIAccess) {
    $('status').textContent = 'This browser has no MIDI support, or the page was not opened through localhost.';
    return;
  }
  try {
    const next = await navigator.requestMIDIAccess();
    if (access) access.onstatechange = null;
    for (const [id, device] of devices) forget(id, device);
    access = next;
    access.onstatechange = listDevices;
    $('connect').textContent = 'Rescan devices';
    listDevices();
  } catch (error) {
    $('status').textContent = `Could not get MIDI access: ${error.message}`;
  }
}

// Start ---------------------------------------------------------------------

// On-screen piano: shift-click holds a note or lets it go. A plain click or Escape lets them all go.
const held = new Set();
const screenNote = (type, note) => play('screen', { type, channel: 1, note, velocity: 100 });

function releaseHeld() {
  for (const note of held) screenNote('noteoff', note);
  held.clear();
}

function pressScreenKey(note, shift) {
  if (!shift) releaseHeld();
  else if (held.delete(note)) return screenNote('noteoff', note);
  else held.add(note);
  screenNote('noteon', note);
}

buildKeyboard(pressScreenKey, (note) => { if (!held.has(note)) screenNote('noteoff', note); });
addEventListener('keydown', (e) => { if (e.key === 'Escape') releaseHeld(); });
buildFifths(setKey);
buildKeyMenu();
buildThemePanel();
setKey(key);
$('connect').onclick = connect;

// Reconnect without a click if access was already allowed.
navigator.permissions?.query({ name: 'midi' }).then((p) => p.state === 'granted' && connect(), () => {});
