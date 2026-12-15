const test = require('node:test'), assert = require('node:assert/strict');
const { sandbox } = require('./helpers');
const good = (n, extra = {}) => JSON.stringify({ v: 1, items: Array.from({ length: n }, (_, k) => ({ id: 'i' + k, title: 'T' + k })), ...extra });

test('fresh install: nothing stored, nothing flagged', async () => {
  const s = sandbox(); await s.run('load()');
  assert.equal(s.run('broken'), false); assert.equal(s.run('db.items.length'), 0);
});

test('loads the main copy when it is fine', async () => {
  const s = sandbox(undefined, { daytrack: good(3) }); await s.run('load()');
  assert.equal(s.run('db.items.length'), 3); assert.equal(s.toasts.length, 0);
});

test('damaged main copy is recovered from backup, and the damaged copy is kept', async () => {
  const s = sandbox(undefined, { daytrack: '{"items":[{"id":', 'daytrack.bak1': good(2) }); await s.run('load()');
  assert.equal(s.run('db.items.length'), 2); assert.equal(s.run('broken'), false);
  assert.match(s.toasts[0], /recovered/); assert.equal(s.store['daytrack.damaged'], '{"items":[{"id":');
});

test('falls back to the older backup when the newer one is also bad', async () => {
  const s = sandbox(undefined, { daytrack: 'oops', 'daytrack.bak1': 'also bad', 'daytrack.bak2': good(4) }); await s.run('load()');
  assert.equal(s.run('db.items.length'), 4);
});

test('unreadable with no usable backup: refuses to overwrite anything', async () => {
  const s = sandbox(undefined, { daytrack: 'oops' }); await s.run('load()');
  assert.equal(s.run('broken'), true);
  await s.run('save()'); assert.equal(s.store.daytrack, 'oops');            // untouched
});

test('first save of a day rotates backups; later saves the same day do not', async () => {
  const s = sandbox(undefined, { daytrack: good(1, { bakDay: '2000-01-01' }), 'daytrack.bak1': good(9) }); await s.run('load()');
  s.run("db.items.push({id:'n',title:'new',type:'check',repeat:'once',date:'2024-01-01',log:{},sd:{}})");
  await s.run('persist()');
  assert.equal(JSON.parse(s.store['daytrack.bak2']).items.length, 9);          // old bak1 moved down
  assert.equal(JSON.parse(s.store['daytrack.bak1']).items.length, 1);          // state before today's first save
  assert.equal(JSON.parse(s.store.daytrack).items.length, 2);
  s.run("db.items.pop()"); await s.run('persist()');
  assert.equal(JSON.parse(s.store['daytrack.bak1']).items.length, 1);          // unchanged: same day
  assert.equal(JSON.parse(s.store.daytrack).items.length, 1);
});
