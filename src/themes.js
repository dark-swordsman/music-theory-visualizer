// Theme colors and checks. No browser APIs here, so it can be tested in Node.
// A theme is eight colors. src/style.css derives every other shade from them.

export const COLORS = {
  bg: 'Background', panel: 'Cards', text: 'Text', scale: 'In the key',
  home: 'Home note', on: 'Playing', out: 'Outside the key', preview: 'Chord to try',
};

const theme = (id, name, bg, panel, text, scale, home, on, out, preview) =>
  ({ id, name, colors: { bg, panel, text, scale, home, on, out, preview } });

// The first theme is the default. Keep it in step with :root in src/style.css.
export const THEMES = [
  theme('aurora', 'Aurora', '#14101f', '#1f1930', '#ece8f5', '#7f71a8', '#b18cff', '#4fe0a0', '#ff8a7a', '#ffd166'),
  theme('midnight', 'Midnight', '#15171c', '#1f232b', '#e8eaf0', '#6f7d99', '#ffb84c', '#4cc2ff', '#ff7a90', '#a06bff'),
  theme('ocean', 'Ocean', '#0b1a20', '#122831', '#e3f1f4', '#5f8b98', '#ffd166', '#2ee6d6', '#ff7f9f', '#a99bff'),
  theme('ember', 'Ember', '#1a1210', '#261b18', '#f5ebe4', '#94796d', '#ffd45c', '#ff7d47', '#7cc6fe', '#c792ea'),
  theme('paper', 'Paper (light)', '#e4e0d6', '#fbf9f4', '#2b2833', '#8a8474', '#a85600', '#0b6cab', '#c2306a', '#7a3fd0'),
  theme('contrast', 'High contrast', '#000000', '#0d0d0d', '#ffffff', '#9a9a9a', '#ffd500', '#00d0ff', '#ff6b6b', '#d98cff'),
  theme('okabe-ito', 'Color-blind friendly', '#14161a', '#1e2127', '#f0f0f0', '#7d8696', '#f0e442', '#56b4e9', '#d55e00', '#cc79a7'),
];

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

function luminance(hex) {
  const [r, g, b] = rgb(hex).map((v) => {
    const c = v / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

// WCAG contrast ratio, from 1 (same) to 21 (black on white).
export function contrast(a, b) {
  const [dark, light] = [luminance(a), luminance(b)].sort((x, y) => x - y);
  return (light + 0.05) / (dark + 0.05);
}

const INKS = ['#10141b', '#ffffff'];
export const inkFor = (color) => (contrast(color, INKS[0]) >= contrast(color, INKS[1]) ? INKS[0] : INKS[1]);

// An everyday name for a color, from its hue and brightness, so text can describe any theme.
export function colorName(hex) {
  const [r, g, b] = rgb(hex).map((v) => v / 255);
  const max = Math.max(r, g, b), min = Math.min(r, g, b), range = max - min;
  const light = (max + min) / 2;
  if (light > 0.95) return 'White';
  if (light < 0.06) return 'Black';
  const shade = (name) => (light > 0.85 ? `Light ${name}` : light < 0.25 ? `Dark ${name}` : name[0].toUpperCase() + name.slice(1));
  if (range / (1 - Math.abs(2 * light - 1)) < 0.15) return shade('gray');
  const sector = max === r ? ((g - b) / range + 6) % 6 : max === g ? (b - r) / range + 2 : (r - g) / range + 4;
  const hue = sector * 60;
  if (hue < 15) return light > 0.7 ? 'Light red' : shade('red');
  if (hue < 40) return light < 0.38 ? 'Brown' : shade('orange');
  if (hue >= 345) return light > 0.7 ? 'Pink' : shade('red');
  const names = [[70, 'yellow'], [165, 'green'], [188, 'teal'], [245, 'blue'], [290, 'purple'], [345, 'pink']];
  return shade(names.find(([end]) => hue < end)[1]);
}

export const isDark = (colors) => contrast(colors.bg, '#ffffff') > contrast(colors.bg, '#000000');

export const isValid = (colors) =>
  Object.keys(COLORS).every((k) => /^#[0-9a-f]{6}$/i.test(colors?.[k]));

// Everything style.css needs from a theme.
export function cssVariables(colors) {
  const vars = { 'color-scheme': isDark(colors) ? 'dark' : 'light' };
  for (const k of Object.keys(COLORS)) vars[`--${k}`] = colors[k];
  for (const k of ['home', 'on', 'out']) vars[`--${k}-ink`] = inkFor(colors[k]);
  return vars;
}

// Plain-language warnings about colors that would be hard to use.
export function problems(colors) {
  const found = [];
  if (contrast(colors.text, colors.panel) < 4.5) found.push('Text is hard to read on the cards.');
  if (contrast(colors.text, colors.bg) < 4.5) found.push('Text is hard to read on the background.');
  for (const k of ['home', 'on', 'out', 'preview', 'scale']) {
    if (contrast(colors[k], colors.panel) < 2.5) found.push(`"${COLORS[k]}" is hard to see on the cards.`);
  }
  const pairs = [['home', 'on'], ['on', 'out'], ['home', 'out']];
  for (const [a, b] of pairs) {
    const distance = Math.hypot(...rgb(colors[a]).map((v, i) => v - rgb(colors[b])[i]));
    if (distance < 70) found.push(`"${COLORS[a]}" and "${COLORS[b]}" look too similar.`);
  }
  return found;
}
