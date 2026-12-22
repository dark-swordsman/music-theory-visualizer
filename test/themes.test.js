import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { COLORS, THEMES, colorName, contrast, cssVariables, inkFor, isValid, problems } from '../src/themes.js';

const mix = (a, b, share) => '#' + [1, 3, 5].map((i) => Math.round(
  parseInt(a.slice(i, i + 2), 16) * share + parseInt(b.slice(i, i + 2), 16) * (1 - share),
).toString(16).padStart(2, '0')).join('');

test('contrast matches known values', () => {
  assert.equal(contrast('#000000', '#ffffff'), 21);
  assert.equal(contrast('#777777', '#777777'), 1);
  assert.equal(contrast('#767676', '#ffffff').toFixed(2), '4.54');
});

for (const { name, colors } of THEMES) {
  test(`${name} is readable`, () => {
    assert.ok(isValid(colors));
    assert.deepEqual(problems(colors), []);
    for (const k of ['home', 'on', 'out']) assert.ok(contrast(colors[k], inkFor(colors[k])) >= 4.5, k);
    // The derived shades in style.css: secondary text, buttons and the shaded notes.
    const dim = mix(colors.text, colors.panel, 0.7);
    assert.ok(contrast(dim, colors.panel) >= 4.5, 'dim text on cards');
    assert.ok(contrast(dim, mix(colors.text, colors.panel, 0.07)) >= 4.5, 'dim text on buttons');
    assert.ok(contrast(colors.text, mix(colors.scale, colors.panel, 0.5)) >= 4.5, 'text on shaded notes');
  });
}

test('names colors the way people would', () => {
  const names = (id) => {
    const { home, on, out, preview } = THEMES.find((t) => t.id === id).colors;
    return [home, on, out, preview].map(colorName).join(', ');
  };
  assert.equal(names('aurora'), 'Purple, Green, Light red, Yellow');
  assert.equal(names('midnight'), 'Orange, Blue, Pink, Purple');
  assert.equal(names('ocean'), 'Yellow, Teal, Pink, Purple');
  assert.equal(names('ember'), 'Yellow, Orange, Blue, Purple');
  assert.equal(names('paper'), 'Brown, Blue, Pink, Purple');
  assert.equal(names('contrast'), 'Yellow, Blue, Light red, Purple');
  assert.equal(names('okabe-ito'), 'Yellow, Blue, Orange, Pink');
  assert.deepEqual(['#ffffff', '#000000', '#808080', '#003300', '#ff0000'].map(colorName),
    ['White', 'Black', 'Gray', 'Dark green', 'Red']);
});

test('the help text starts with the default theme names', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  for (const [, k, name] of html.matchAll(/data-color="(\w+)">([^<]+)</g)) {
    assert.equal(name, colorName(THEMES[0].colors[k]));
  }
});

test('theme ids are unique', () => {
  assert.equal(new Set(THEMES.map((t) => t.id)).size, THEMES.length);
});

test('the stylesheet starts with the default theme', () => {
  const root = readFileSync(new URL('../src/style.css', import.meta.url), 'utf8').match(/:root \{[^}]*\}/)[0];
  for (const [name, value] of Object.entries(cssVariables(THEMES[0].colors))) {
    assert.ok(root.includes(`${name}: ${value};`), `${name}: ${value}`);
  }
});

test('warns about unusable colors', () => {
  const bad = { ...THEMES[0].colors, text: THEMES[0].colors.panel, on: THEMES[0].colors.home };
  assert.ok(problems(bad).some((p) => p.startsWith('Text')));
  assert.ok(problems(bad).some((p) => p.includes('too similar')));
  assert.equal(isValid({ ...bad, bg: 'red' }), false);
  assert.equal(Object.keys(COLORS).length, 8);
});
