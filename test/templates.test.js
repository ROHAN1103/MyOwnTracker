const test = require('node:test'), assert = require('node:assert/strict');
const { sandbox } = require('./helpers');
const s = sandbox(['core.js', 'icons.js', 'templates.js']);

test('every starter template becomes a valid item with a real icon and a palette colour', () => {
  const n = s.run('TEMPLATES.length'); assert.ok(n >= 5);
  const seen = new Set();
  for (let k = 0; k < n; k++) {
    s.ctx.__t = s.run(`TEMPLATES[${k}]`);
    const it = JSON.parse(s.run("JSON.stringify(cleanItem({...__t,date:'2024-01-01',days:[],subs:[],log:{},sd:{}},new Set()))"));
    assert.ok(it, 'template ' + k + ' is valid'); assert.ok(it.title && !seen.has(it.title)); seen.add(it.title);
    assert.ok(s.run(`ICONS[${JSON.stringify(it.icon.slice(2))}]`), it.icon + ' exists');
    assert.ok(s.run(`/^#[0-9a-f]{6}$/i.test(${JSON.stringify(it.color)})`));
    if (it.repeat === 'week') assert.ok(it.times >= 1);
    if (it.type === 'measure') assert.ok(it.unit && it.target > 0);
  }
});
