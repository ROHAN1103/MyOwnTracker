const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const { sandbox } = require('./helpers');
const css = fs.readFileSync(path.join(__dirname, '..', 'www', 'theme.css'), 'utf8');
const s = sandbox();
const THEMES = JSON.parse(s.run('JSON.stringify(THEMES)')).filter(t => t.id !== 'system');
const dcss = fs.readFileSync(path.join(__dirname, '..', 'www', 'styles', 'themes.css'), 'utf8');
const TOKEN = { bg: 'bg', card: 'surface', ink: 'text', mute: 'text-muted', line: 'border', acc: 'primary', on: 'on-primary', btn: 'surface-muted', bline: 'border-strong' };
const VARS = ['bg', 'card', 'ink', 'mute', 'line', 'acc', 'on', 'btn', 'bline'];

// Reads the --vars of one theme block from theme.css.
function palette(id) {
  const sel = id === 'dark' ? ':root,:root[data-theme=dark]' : `:root[data-theme=${id}]`;
  const m = css.split('\n').find(l => l.startsWith(sel + '{'));
  const d = new RegExp(`:root\\[data-theme=${id}\\]\\{([^}]*)\\}`).exec(dcss);
  if (!m && d) {   // one of the design-system themes: read its tokens from styles/themes.css
    const tok = Object.fromEntries([...d[1].matchAll(/--([a-z-]+):(#[0-9a-f]{6})/gi)].map(x => [x[1], x[2].toUpperCase()]));
    const p = Object.fromEntries(Object.entries(TOKEN).map(([k, v]) => [k, tok[v]])); p.scheme = /color-scheme:(\w+)/.exec(d[1])[1]; return p;
  }
  assert.ok(m, `theme.css has a block for ${id}`);
  const p = Object.fromEntries([...m.matchAll(/--([a-z]+):(#[0-9a-f]{6})/gi)].map(x => [x[1], x[2].toUpperCase()]));
  p.scheme = /color-scheme:(\w+)/.exec(m)[1];
  return p;
}
const lum = h => { const c = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(v => v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2] };
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + .05) / (y + .05) };

test('every theme in THEMES has a full palette in theme.css that matches its metadata', () => {
  for (const t of THEMES) {
    const p = palette(t.id);
    for (const v of VARS) assert.ok(p[v], `${t.id} defines --${v}`);
    assert.equal(p.bg, t.bg.toUpperCase(), t.id + ' bg'); assert.equal(p.card, t.card.toUpperCase(), t.id + ' card');
    assert.equal(p.ink, t.ink.toUpperCase(), t.id + ' ink'); assert.equal(p.acc, t.acc.toUpperCase(), t.id + ' acc');
    assert.equal(p.scheme, t.dark ? 'dark' : 'light', t.id + ' color-scheme');
  }
});

test('pure black and pure white are really black and white', () => {
  const b = palette('black'), w = palette('white');
  assert.equal(b.bg, '#000000'); assert.equal(b.ink, '#FFFFFF'); assert.equal(w.bg, '#FFFFFF'); assert.equal(w.ink, '#000000');
});

test('every theme is legible: text, muted text, accent buttons', () => {
  for (const t of THEMES) {
    const p = palette(t.id);
    assert.ok(ratio(p.ink, p.bg) >= 7, `${t.id} text on background ${ratio(p.ink, p.bg).toFixed(1)}`);
    assert.ok(ratio(p.ink, p.card) >= 7, `${t.id} text on cards ${ratio(p.ink, p.card).toFixed(1)}`);
    assert.ok(ratio(p.mute, p.bg) >= 4.5, `${t.id} muted text ${ratio(p.mute, p.bg).toFixed(1)}`);
    assert.ok(ratio(p.mute, p.card) >= 4, `${t.id} muted text on cards ${ratio(p.mute, p.card).toFixed(1)}`);
    assert.ok(ratio(p.on, p.acc) >= 4.5, `${t.id} text on accent buttons ${ratio(p.on, p.acc).toFixed(1)}`);
    assert.ok(ratio(p.acc, p.bg) >= 3, `${t.id} accent against background ${ratio(p.acc, p.bg).toFixed(1)}`);
  }
});

test('theme ids are unique and the previous ids (system, light, dark) still exist', () => {
  const ids = JSON.parse(s.run('JSON.stringify(THEMES.map(t=>t.id))'));
  assert.equal(new Set(ids).size, ids.length);
  for (const id of ['system', 'light', 'dark', 'white', 'black']) assert.ok(ids.includes(id), id);
});

test('sanitize keeps a known theme and falls back to system for unknown ones', () => {
  const th = v => JSON.parse(s.run(`JSON.stringify(sanitize({items:[],theme:${JSON.stringify(v)}}).data.theme)`));
  assert.equal(th('black'), 'black'); assert.equal(th('white'), 'white'); assert.equal(th('light'), 'light');
  assert.equal(th('neon'), 'system'); assert.equal(th(undefined), 'system');
});

// boot.js runs before first paint and applies the stored theme straight away.
function boot(stored, prefersLight) {
  const vm = require('node:vm'), ds = {}, ctx = vm.createContext({
    document: { documentElement: { dataset: ds } },
    localStorage: { getItem: () => stored }, matchMedia: () => ({ matches: prefersLight }),
  });
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'www', 'boot.js'), 'utf8'), ctx);
  return { ...ds };
}
test('boot.js applies the saved theme immediately', () => {
  assert.deepEqual(boot('black:dark', true), { theme: 'black', mode: 'dark' });          // an explicit choice wins over the phone setting
  assert.deepEqual(boot('white:light', false), { theme: 'white', mode: 'light' });
  assert.deepEqual(boot('system:dark', true), { theme: 'sage', mode: 'light' });          // "Follow phone" resolves at boot: Sage by day
  assert.deepEqual(boot('system:light', false), { theme: 'midnight', mode: 'dark' });   // Midnight at night
  assert.deepEqual(boot(null, true), {});                                                  // nothing saved yet: CSS defaults apply
  assert.deepEqual(boot('garbage', false), { theme: 'garbage', mode: 'dark' });            // unknown id falls back to the CSS default palette
});
