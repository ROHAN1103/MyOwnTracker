// The design system: every theme defines every token, and the text, status and accent colours are readable.
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const read = f => fs.readFileSync(path.join(__dirname, '..', 'www', ...f.split('/')), 'utf8');
const themesCss = read('styles/themes.css'), tokensCss = read('styles/tokens.css'), components = read('styles/components.css');
const NEEDED = ['bg', 'surface', 'surface-raised', 'surface-muted', 'text', 'text-muted', 'text-subtle', 'border', 'border-strong', 'primary', 'primary-hover', 'primary-soft', 'on-primary',
  'success', 'success-soft', 'warning', 'warning-soft', 'danger', 'danger-soft', 'info', 'info-soft', 'chart-1', 'chart-2', 'chart-3', 'chart-4', 'chart-5', 'chart-6'];
const IDS = ['sage', 'midnight', 'lavender', 'clarity'];
const block = id => Object.fromEntries([...new RegExp(`:root\\[data-theme=${id}\\]\\{([^}]*)\\}`).exec(themesCss)[1].matchAll(/--([a-z0-9-]+):(#[0-9a-f]{6})/gi)].map(m => [m[1], m[2].toUpperCase()]));
const lum = h => { const c = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(v => v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2] };
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + .05) / (y + .05) };

test('Sage, Midnight, Lavender and Ocean each define the whole token set', () => {
  for (const id of IDS) { const t = block(id); for (const n of NEEDED) assert.ok(t[n], `${id} defines --${n}`) }
});
test('text, muted and subtle text, and status colours meet 4.5:1 in every theme', () => {
  for (const id of IDS) {
    const t = block(id), on = (fg, bgs, min = 4.5) => { for (const bg of bgs) assert.ok(ratio(t[fg], t[bg]) >= min, `${id}: ${fg} on ${bg} is ${ratio(t[fg], t[bg]).toFixed(2)}`) };
    on('text', ['bg', 'surface', 'surface-muted']); on('text-muted', ['bg', 'surface']); on('text-subtle', ['bg', 'surface', 'surface-muted']);
    on('primary', ['surface', 'primary-soft']); on('on-primary', ['primary']);
    on('success', ['success-soft', 'surface']); on('warning', ['warning-soft', 'surface']); on('danger', ['danger-soft', 'surface']); on('info', ['info-soft', 'surface']);
  }
});
test('the classic themes get every token from tokens.css, and components use tokens rather than colours', () => {
  for (const n of NEEDED.filter(x => x !== 'bg')) assert.ok(new RegExp(`--${n}:`).test(tokensCss), `tokens.css has a default for --${n}`);
  assert.equal(components.replace(/[^{}]*\{/g, '{').match(/#[0-9a-fA-F]{3,8}\b/g), null, 'components.css has no hard-coded hex colours in its declarations');
});
test('reduced motion is respected from the phone setting and from the app setting', () => {
  assert.match(components, /prefers-reduced-motion:reduce/); assert.match(components, /data-motion=reduce/);
});
