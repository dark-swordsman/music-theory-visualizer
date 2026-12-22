// The Theme pop-up: choosing a theme and making your own.
import { COLORS, THEMES, colorName, cssVariables, isValid, problems } from './themes.js';
import { el } from './views.js';

const $ = (id) => document.getElementById(id);

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem('themes'));
    return { id: String(saved.id), custom: saved.custom.filter((t) => t.id && isValid(t.colors)) };
  } catch {
    return { id: THEMES[0].id, custom: [] };
  }
}

const state = load();
const all = () => [...THEMES, ...state.custom];
const current = () => all().find((t) => t.id === state.id) ?? THEMES[0];
const isCustom = () => state.custom.includes(current());

function apply() {
  const vars = cssVariables(current().colors);
  for (const [name, value] of Object.entries(vars)) document.documentElement.style.setProperty(name, value);
  for (const node of document.querySelectorAll('[data-color]')) {
    node.textContent = colorName(current().colors[node.dataset.color]);
  }
  localStorage.setItem('themes', JSON.stringify(state));
  localStorage.setItem('theme-css', JSON.stringify(vars)); // read by index.html before the first paint
}

const inputs = new Map();

function draw() {
  $('theme-list').replaceChildren(...all().map((theme) => {
    const card = el('button', 'theme-card');
    card.setAttribute('aria-pressed', theme === current());
    const { bg, panel, home, on, out, preview } = theme.colors;
    const strip = el('span', 'theme-strip');
    strip.style.background = bg;
    strip.append(...[panel, home, on, out, preview].map((color) => {
      const dot = el('i');
      dot.style.background = color;
      return dot;
    }));
    card.append(strip, el('span', '', theme.name));
    card.onclick = () => { state.id = theme.id; update(); };
    return card;
  }));
  for (const [k, input] of inputs) input.value = current().colors[k];
  $('theme-name-row').hidden = $('theme-delete').hidden = !isCustom();
  $('theme-name').value = current().name;
  $('theme-hint').textContent = isCustom()
    ? 'Changes save as you make them, in this browser only.'
    : 'Change any color to start your own theme from this one.';
  $('theme-problems').replaceChildren(...problems(current().colors).map((p) => el('li', '', p)));
}

function update() {
  apply();
  draw();
}

function setColor(k, value) {
  if (!isCustom()) {
    let n = 1;
    while (state.custom.some((t) => t.id === `custom-${n}`)) n++;
    state.custom.push({ id: `custom-${n}`, name: `My theme ${n}`, colors: { ...current().colors } });
    state.id = `custom-${n}`;
  }
  current().colors[k] = value;
  update();
}

export function buildThemePanel() {
  for (const [k, name] of Object.entries(COLORS)) {
    const input = el('input');
    input.type = 'color';
    input.oninput = () => setColor(k, input.value);
    inputs.set(k, input);
    const label = el('label');
    label.append(input, name);
    $('theme-colors').append(label);
  }
  $('theme-name').oninput = () => {
    current().name = $('theme-name').value.trim() || 'Untitled';
    const card = $('theme-list').querySelector('[aria-pressed=true] > span:last-child');
    card.textContent = current().name; // not a full redraw, which would fight with typing
    apply();
  };
  $('theme-delete').onclick = () => {
    if (!confirm(`Delete "${current().name}"?`)) return;
    state.custom.splice(state.custom.indexOf(current()), 1);
    state.id = THEMES[0].id;
    update();
  };
  update();
}
