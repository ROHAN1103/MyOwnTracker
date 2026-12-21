const test = require('node:test'), assert = require('node:assert/strict');
const { sandbox } = require('./helpers');
const s = sandbox();
const run = c => s.run(c);
const item = (o = {}) => ({ id: 'x', title: 'T', type: 'check', repeat: 'daily', date: '2020-01-01', days: [], times: 3, target: 1, log: {}, sd: {}, ...o });
const set = i => { s.ctx.__i = i; return '__i' };

test('add / dow / monday', () => {
  assert.equal(run("add('2024-02-28',2)"), '2024-03-01');           // leap year
  assert.equal(run("add('2024-03-31',-1)"), '2024-03-30');          // DST-safe
  assert.equal(run("dow('2024-01-01')"), 0);                         // Monday
  assert.equal(run("dow('2024-01-07')"), 6);                         // Sunday
  run('db.week=0'); assert.equal(run("monday('2024-01-07')"), '2024-01-01');
  run('db.week=6'); assert.equal(run("monday('2024-01-07')"), '2024-01-07'); // week starts Sunday
  assert.equal(run("monday('2024-01-06')"), '2023-12-31');
  run('db.week=0');
});

test('due: once / daily / days', () => {
  assert.equal(run(`due(${set(item({ repeat: 'once', date: '2024-05-05' }))},'2024-05-05')`), true);
  assert.equal(run(`due(__i,'2024-05-06')`), false);
  s.ctx.__i = item({ date: '2024-05-05' });
  assert.equal(run("due(__i,'2024-05-04')"), false);                 // before start
  assert.equal(run("due(__i,'2024-05-05')"), true);
  s.ctx.__i = item({ repeat: 'days', days: [0, 2], date: '2024-01-01' });
  assert.equal(run("due(__i,'2024-01-01')"), true);                  // Mon
  assert.equal(run("due(__i,'2024-01-02')"), false);                 // Tue
  assert.equal(run("due(__i,'2024-01-03')"), true);                  // Wed idx 2
});

test('done / count / weekly due', () => {
  s.ctx.__i = item({ repeat: 'week', times: 2, log: { '2024-01-01': 1, '2024-01-03': 1 } });
  assert.equal(run("done(__i,'2024-01-01')"), true);
  assert.equal(run("count(__i,'2024-01-05')"), 2);
  assert.equal(run("due(__i,'2024-01-04')"), false);                 // goal met
  assert.equal(run("due(__i,'2024-01-03')"), true);                  // done that day still shows
  assert.equal(run("due(__i,'2024-01-08')"), true);                  // new week
  s.ctx.__i = item({ type: 'measure', target: 5, log: { '2024-01-01': 4 } });
  assert.equal(run("done(__i,'2024-01-01')"), false);
  s.ctx.__i.log['2024-01-01'] = 5; assert.equal(run("done(__i,'2024-01-01')"), true);
});

test('streak: daily', () => {
  const t = run('today()'), log = {};
  for (let n = 0; n < 3; n++) log[run(`add('${t}',-${n})`)] = 1;
  s.ctx.__i = item({ date: run(`add('${t}',-10)`), log });
  assert.equal(run('streak(__i)'), '3 days');
  delete s.ctx.__i.log[t];                                           // today not done yet: streak survives
  assert.equal(run('streak(__i)'), '2 days');
  delete s.ctx.__i.log[run(`add('${t}',-1)`)];                       // gap yesterday: broken
  assert.equal(run('streak(__i)'), '0 days');
});

test('streak: skips non-due days', () => {
  const t = run('today()');
  const days = [0, 1, 2, 3, 4, 5, 6].filter(n => n !== run(`dow('${t}')`));
  s.ctx.__i = item({ repeat: 'days', days: [run(`dow('${t}')`)], date: run(`add('${t}',-14)`), log: { [t]: 1, [run(`add('${t}',-7)`)]: 1 } });
  assert.equal(run('streak(__i)'), '2 days');
  assert.ok(days.length === 6);
});

test('streak: weekly', () => {
  const m = run("monday(today())");
  s.ctx.__i = item({ repeat: 'week', times: 1, date: run(`add('${m}',-14)`), log: { [run(`add('${m}',-7)`)]: 1, [run(`add('${m}',-14)`)]: 1 } });
  assert.equal(run('streak(__i)'), '2 weeks');
});

test('sanitize: rejects non-backups, cleans items', () => {
  assert.throws(() => run('sanitize({})'));
  s.ctx.__o = { items: [{ id: '<x>', title: ' A ', date: '2024-01-01', color: 'red;}', repeat: 'zzz', log: { '2024-01-01': '2', bad: 1, '2024-01-02': -3 } }, { title: '', date: '2024-01-01' }, null], theme: 'neon', week: 9 };
  const r = JSON.parse(run('JSON.stringify(sanitize(__o))'));
  assert.equal(r.skipped, 2);
  const i = r.data.items[0];
  assert.equal(i.title, 'A'); assert.equal(i.color, '#8f8cff'); assert.equal(i.repeat, 'once');
  assert.match(i.id, /^[\w-]+$/); assert.deepEqual(i.log, { '2024-01-01': 2 });
  assert.equal(r.data.theme, 'system'); assert.equal(r.data.week, 0);
});

test('pos: a wind-down at or before wake-up sorts after midnight', () => {
  run("db.wake='07:00'");
  assert.equal(run("pos({time:'22:30',a:'sleep'})"), 22 * 60 + 30);
  assert.equal(run("pos({time:'00:30',a:'sleep'})"), 24 * 60 + 30);
  assert.equal(run("pos({time:'00:30'})"), 30);                    // a task at 00:30 is still early morning
});
test('repair: keeps categories and fills missing fields', () => {
  run("db.items=[{id:'a',title:'x',type:'weird',cat:'Health'},{id:'b',title:'y',type:'measure',target:0}];db.archive=undefined");
  run('repair()');
  assert.equal(run('db.items[0].cat'), 'Health');
  assert.equal(run('db.items[0].type'), 'check');
  assert.equal(run('db.items[1].target'), 1);
  assert.deepEqual(JSON.parse(run('JSON.stringify(db.archive)')), []);
  run('db.items=[]');
});

test('reminders: upcoming() plans only due, unfinished, timed items with a reminder', () => {
  const t = run('today()'), noon = new Date(t + 'T12:00'), at = h => `${h}:00`;
  s.ctx.__db = [
    item({ id: 'a', title: 'A', time: '18:00', remind: '30' }),                       // daily, remind 30 min early
    item({ id: 'b', title: 'B', time: '09:00', remind: '0' }),                        // already past today
    item({ id: 'c', title: 'C', time: '18:00', remind: '' }),                         // no reminder
    item({ id: 'd', title: 'D', time: '', remind: '5' }),                             // no time
    item({ id: 'e', title: 'E', time: '18:00', remind: '5', log: { [t]: 1 } }),       // done today: skip today only
    item({ id: 'f', title: 'F', time: '18:00', remind: '5', note: true }),            // notes never remind
  ];
  run('db.items=__db');
  const got = JSON.parse(run('JSON.stringify(upcoming(new Date("' + noon.toISOString() + '")))'));
  const today = x => x.title === 'A' && new Date(x.schedule.at).getHours() === 17 && new Date(x.schedule.at).getMinutes() === 30;
  assert.ok(got.some(today), 'A fires at 17:30 today');
  assert.equal(got.filter(x => x.title === 'B').length, 29);                           // tomorrow onwards only
  assert.equal(got.filter(x => x.title === 'E').length, 29);
  for (const k of 'CDF') assert.equal(got.filter(x => x.title === k).length, 0, k);
  const times = got.map(x => +new Date(x.schedule.at)); assert.deepEqual(times, [...times].sort((a, b) => a - b));
  assert.ok(got.length <= 200);
  run('db.items=[]');
});

test('stats: best streak, rate, week totals, total', () => {
  const t = run('today()'), d = n => run(`add('${t}',${n})`);
  // 3-day run, a gap, then today and yesterday done
  s.ctx.__i = item({ date: d(-9), log: { [d(-9)]: 1, [d(-8)]: 1, [d(-7)]: 1, [d(-1)]: 1, [t]: 1 } });
  assert.deepEqual(JSON.parse(run('JSON.stringify(bestStreak(__i))')), { n: 3, unit: 'days' });
  assert.deepEqual(JSON.parse(run('JSON.stringify(streakOf(__i))')), { n: 2, unit: 'days' });
  assert.equal(run('totalOf(__i)'), 5);
  assert.equal(run('rate(__i,10)'), 50);                              // 5 of 10 days
  // today pending does not count against the rate or break the best streak
  delete s.ctx.__i.log[t];
  assert.equal(run('rate(__i,10)'), Math.round(4 / 9 * 100));
  assert.equal(JSON.parse(run('JSON.stringify(bestStreak(__i))')).n, 3);
  // week totals: last entry is the current week
  const w = JSON.parse(run('JSON.stringify(weekTotals(__i,3))'));
  assert.equal(w.length, 3); assert.equal(w.reduce((a, b) => a + b, 0), 4);
  // measurable: totals are amounts
  s.ctx.__i = item({ type: 'measure', target: 2, log: { [t]: 3, [d(-1)]: 1.5 } });
  assert.equal(run('totalOf(__i)'), 4.5);
  assert.equal(JSON.parse(run('JSON.stringify(weekTotals(__i,1))'))[0] > 0, true);
  // weekly goal: 2 of 3 weekly goals hit
  const m = run('monday(today())');
  s.ctx.__i = item({ repeat: 'week', times: 1, date: run(`add('${m}',-14)`), log: { [run(`add('${m}',-14)`)]: 1, [m]: 1 } });
  assert.deepEqual(JSON.parse(run('JSON.stringify(bestStreak(__i))')), { n: 1, unit: 'weeks' });
});

test('skip and pause: skipped days are not due and never break streaks', () => {
  const t = run('today()'), d = n => run(`add('${t}',${n})`);
  const log = { [d(-4)]: 1, [d(-3)]: 1, [d(-1)]: 1, [t]: 1 };           // d(-2) missing
  s.ctx.__i = item({ date: d(-10), log });
  assert.deepEqual(JSON.parse(run('JSON.stringify(streakOf(__i))')), { n: 2, unit: 'days' });   // broken by d(-2)
  s.ctx.__i.skips = [d(-2)];
  assert.equal(run(`due(__i,'${d(-2)}')`), false);
  assert.deepEqual(JSON.parse(run('JSON.stringify(streakOf(__i))')), { n: 4, unit: 'days' });   // skipped day passes over
  assert.equal(JSON.parse(run('JSON.stringify(bestStreak(__i))')).n, 4);
  // logging on a skipped day still counts
  s.ctx.__i.skips = [t]; assert.equal(run('due(__i,today())'), true);
  delete s.ctx.__i.log[t]; assert.equal(run('due(__i,today())'), false);
  // toggle
  s.ctx.__i.skips = []; run('toggleSkip(__i,today())'); assert.deepEqual([...s.ctx.__i.skips], [t]); run('toggleSkip(__i,today())'); assert.equal(s.ctx.__i.skips.length, 0);
});

test('pause / resume', () => {
  const t = run('today()'), d = n => run(`add('${t}',${n})`);
  s.ctx.__i = item({ date: d(-10), log: { [d(-4)]: 1, [d(-3)]: 1, [d(-2)]: 1 } });
  run('pauseFor(__i,3)');                                              // today and the next two days
  assert.deepEqual(JSON.parse(run('JSON.stringify(__i.pauses)')), [{ from: t, to: d(2) }]);
  assert.equal(run("due(__i,today())"), false); assert.equal(run(`due(__i,'${d(3)}')`), true);
  run('pauseFor(__i,0)'); assert.equal(s.ctx.__i.pauses[0].to, '');    // extend to "until resumed" without duplicating
  assert.equal(s.ctx.__i.pauses.length, 1);
  assert.equal(run('streakOf(__i).n'), 0);                             // yesterday (d(-1)) was neither logged nor skipped
});

test('pause: a fully paused week does not break a weekly streak', () => {
  const m = run('monday(today())'), w = n => run(`add('${m}',${7 * n})`);
  // done weeks: -4, -3, -1. Week -2 is paused. The current week is still open.
  s.ctx.__i = item({ repeat: 'week', times: 1, date: w(-4), log: { [w(-4)]: 1, [w(-3)]: 1, [w(-1)]: 1 }, pauses: [{ from: w(-2), to: run(`add('${w(-2)}',6)`) }] });
  assert.equal(run('streakOf(__i).n'), 3);
  assert.equal(run('bestStreak(__i).n'), 3);
  s.ctx.__i.pauses = [];                                               // without the pause the gap breaks it
  assert.equal(run('streakOf(__i).n'), 1);
  assert.equal(run('bestStreak(__i).n'), 2);
});

test('resume ends an open pause yesterday and drops pauses that start today', () => {
  const t = run('today()'), d = n => run(`add('${t}',${n})`);
  s.ctx.__i = item({ pauses: [{ from: d(-5), to: '' }] }); run('resume(__i)');
  assert.deepEqual(JSON.parse(run('JSON.stringify(__i.pauses)')), [{ from: d(-5), to: d(-1) }]);
  s.ctx.__i = item({ pauses: [{ from: t, to: d(3) }] }); run('resume(__i)'); assert.equal(s.ctx.__i.pauses.length, 0);
});

test('repeating tasks: next date on schedule, from completion, month ends, long overdue', () => {
  const t = run('today()'), d = n => run(`add('${t}',${n})`);
  s.ctx.__i = item({ repeat: 'once', date: d(0), recur: '1w' });
  assert.equal(run('nextDate(__i)'), d(7));
  s.ctx.__i = item({ repeat: 'once', date: d(-20), recur: '1w' });                   // overdue: next slot after today, on the weekly rhythm
  const n = run('nextDate(__i)'); assert.ok(n > t && n <= d(7)); assert.equal(run(`(date('${n}')-date('${d(-20)}'))/864e5`) % 7, 0);
  s.ctx.__i = item({ repeat: 'once', date: d(-20), recur: '2d', recurFrom: 'completion' });
  assert.equal(run('nextDate(__i)'), d(2));                                           // counted from today, not from the old date
  s.ctx.__i = item({ repeat: 'once', date: '2024-01-31', recur: '1m' });
  assert.equal(run("stepDate('2024-01-31','1m',1)"), '2024-02-29');                   // clamps to month end
  assert.equal(run("stepDate('2024-01-31','1m',2)"), '2024-03-31');                   // no drift after a short month
  assert.equal(run("stepDate('2024-02-29','1y',1)"), '2025-02-28');
  assert.equal(run("recurText('1w')"), 'Every week'); assert.equal(run("recurText('3m')"), 'Every 3 months'); assert.equal(run("recurText('x')"), '');
  s.ctx.__i = item({ repeat: 'daily', recur: '1w' }); assert.equal(run('nextDate(__i)'), null);   // habits never use recurrence
});

test('repeating tasks: completing moves to the next date and clears this round', () => {
  const t = run('today()');
  s.ctx.__i = item({ repeat: 'once', date: t, recur: '1d', log: { [t]: 1 }, subs: ['a'], sd: { [t + '|a']: true } });
  run('advance(__i)');
  assert.equal(s.ctx.__i.date, run(`add('${t}',1)`)); assert.equal(run('val(__i,__i.date)'), 0);
  assert.equal(Object.keys(s.ctx.__i.log).length, 0); assert.equal(Object.keys(s.ctx.__i.sd).length, 0);
  assert.equal(s.ctx.__i.lastDone, t);
  s.ctx.__i = item({ repeat: 'once', date: t, recur: '1w' }); run(`complete(__i,'${t}')`);   // notification "Done"
  assert.equal(s.ctx.__i.date, run(`add('${t}',7)`));
  s.ctx.__i = item({ repeat: 'once', date: t }); run(`complete(__i,'${t}')`);               // non-repeating: just done
  assert.equal(s.ctx.__i.date, t); assert.equal(run('done(__i,__i.date)'), true);
});

test('sanitize: recurrence is validated and only kept for tasks', () => {
  const clean = o => JSON.parse(run(`JSON.stringify(sanitize({items:[${JSON.stringify({ title: 'x', date: '2024-01-01', ...o })}]}).data.items[0])`));
  assert.equal(clean({ repeat: 'once', recur: '2w', recurFrom: 'completion' }).recurFrom, 'completion');
  assert.equal(clean({ repeat: 'once', recur: '0d' }).recur, '');
  assert.equal(clean({ repeat: 'once', recur: '2q' }).recur, '');
  assert.equal(clean({ repeat: 'daily', recur: '2w' }).recur, '');
  assert.equal(clean({ repeat: 'once', recur: '', recurFrom: 'completion' }).recurFrom, '');
  const sk = clean({ repeat: 'daily', skips: ['2024-01-02', 'bad'], pauses: [{ from: '2024-01-03', to: '' }, { from: 'bad', to: '' }, { from: '2024-01-04', to: 'x' }] });
  assert.deepEqual(sk.skips, ['2024-01-02']); assert.deepEqual(sk.pauses, [{ from: '2024-01-03', to: '' }]);
});

test('notification actions: payload, snooze, and Done', async () => {
  const t = run('today()'), d = n => run(`add('${t}',${n})`);
  s.ctx.__db = [item({ id: 'a', title: 'A', time: '18:00', remind: '0' }), item({ id: 'r', title: 'R', repeat: 'once', date: t, time: '23:50', remind: '0', recur: '1d' })];
  run('db.items=__db;db.snoozes=[]');
  const noon = new Date(t + 'T12:00').toISOString();
  const first = JSON.parse(run(`JSON.stringify(upcoming(new Date("${noon}")).filter(x=>x.title==='A')[0])`));
  assert.equal(first.actionTypeId, 'reminder'); assert.deepEqual(first.extra, { id: 'a', d: t });
  // a snooze 10 minutes from "now" adds one extra notification; it vanishes once the item is done
  const soon = new Date(t + 'T12:10').getTime();
  run(`db.snoozes=[{id:'a',d:'${t}',at:${soon}}]`);
  const list = () => JSON.parse(run(`JSON.stringify(upcoming(new Date("${noon}")))`));
  assert.equal(list().filter(x => x.body === 'Snoozed reminder').length, 1);
  run(`db.items[0].log['${t}']=1`);
  assert.equal(list().filter(x => x.body === 'Snoozed reminder').length, 0);
  // stale snoozes (in the past) are ignored
  run(`db.items[0].log={};db.snoozes=[{id:'a',d:'${t}',at:${new Date(t + 'T11:00').getTime()}}]`);
  assert.equal(list().filter(x => x.body === 'Snoozed reminder').length, 0);
  run('db.snoozes=[];db.items=[]');
});

test('habitsToday: counts due habits, ignores skipped, paused and already-met weekly ones', () => {
  const t = run('today()'), d = n => run(`add('${t}',${n})`);
  s.ctx.__db = [
    item({ id: 'a', date: d(-5), log: { [t]: 1 } }),                       // done
    item({ id: 'b', date: d(-5) }),                                        // pending
    item({ id: 'c', date: d(-5), skips: [t] }),                            // skipped: not counted
    item({ id: 'p', date: d(-5), pauses: [{ from: d(-1), to: '' }] }),     // paused: not counted
    item({ id: 'w', repeat: 'week', times: 1, date: d(-9), log: { [d(-1)]: 1 } }),   // weekly goal met earlier: not counted (unless that was a different week)
    item({ id: 't', repeat: 'once', date: t }),                            // tasks are not habits
  ];
  run('db.items=__db');
  const h = JSON.parse(run('JSON.stringify(habitsToday())'));
  assert.equal(h.done, 1); assert.ok(h.total === 2 || h.total === 3);       // 'w' counts only if yesterday fell in the previous week
  run('db.items=[]');
  assert.deepEqual(JSON.parse(run('JSON.stringify(habitsToday())')), { total: 0, done: 0 });
});

test('weekdayRates: finds the strong and weak weekdays', () => {
  const t = run('today()'), log = {}, start = run(`add('${t}',-70)`);
  for (let k = 1; k <= 70; k++) { const d = run(`add('${t}',-${k})`); if (run(`dow('${d}')`) !== 0) log[d] = 1; }   // everything except Mondays
  s.ctx.__i = item({ date: start, log });
  const r = JSON.parse(run('JSON.stringify(weekdayRates(__i))'));
  assert.equal(r[0].done, 0); assert.ok(r[0].due >= 9);                    // Mondays always missed
  assert.ok(r.slice(1).every(x => x.due >= 9 && x.done === x.due));       // every other day always done
  s.ctx.__i = item({ repeat: 'week', times: 3 }); assert.ok(JSON.parse(run('JSON.stringify(weekdayRates(__i))')).every(x => x.due === 0));
});

test('uid(): unique, and always accepted as an item id', () => {
  const ids = Array.from({ length: 2000 }, () => run('uid()'));
  assert.equal(new Set(ids).size, 2000);
  assert.ok(ids.every(id => /^[\w-]{1,64}$/.test(id)));
  // an item with a missing or duplicate id gets a fresh one instead of colliding
  s.ctx.__o = { items: [{ id: 'same', title: 'A', date: '2024-01-01' }, { id: 'same', title: 'B', date: '2024-01-01' }, { title: 'C', date: '2024-01-01' }] };
  const r = JSON.parse(run('JSON.stringify(sanitize(__o).data.items.map(i=>i.id))'));
  assert.equal(new Set(r).size, 3); assert.equal(r[0], 'same');
});

test('fmt() and add() are cached but give exactly the uncached answers, fast', () => {
  const ref = (d, o) => new Date(d + 'T12:00').toLocaleDateString(run('LOCALE'), o);
  for (const d of ['2024-02-29', '2026-12-15', '2025-01-01'])
    for (const o of [undefined, { weekday: 'short' }, { weekday: 'narrow' }, { month: 'short', year: '2-digit' }, { day: 'numeric', month: 'long', year: 'numeric' }]) {
      const got = o ? run(`fmt('${d}',${JSON.stringify(o)})`) : run(`fmt('${d}')`);
      const want = ref(d, o ?? { day: 'numeric', month: 'short' });
      assert.equal(got, want, d + JSON.stringify(o));
    }
  assert.equal(run("add('2024-02-28',2)"), '2024-03-01'); assert.equal(run("add('2024-02-28',2)"), '2024-03-01');   // second call served from cache
  const t0 = process.hrtime.bigint();
  run('for(let k=0;k<20000;k++)fmt(add("2026-01-01",k%140),{weekday:"short"})');
  const ms = Number(process.hrtime.bigint() - t0) / 1e6;
  assert.ok(ms < 150, `20,000 formatted dates took ${ms.toFixed(0)} ms (uncached this took well over a second)`);
});

test('sanitize keeps the fold state of habits only', () => {
  const clean = o => JSON.parse(run(`JSON.stringify(sanitize({items:[${JSON.stringify({ title: 'x', date: '2024-01-01', ...o })}]}).data.items[0])`));
  assert.equal(clean({ repeat: 'daily', fold: true }).fold, true);
  assert.equal(clean({ repeat: 'daily', fold: 'yes' }).fold, false);
  assert.equal(clean({ repeat: 'once', fold: true }).fold, false);
});

test('rescheduleTo: moves the task with its tick and sub-task ticks', () => {
  s.ctx.__i = item({ repeat: 'once', date: '2024-05-10', subs: ['a', 'b'], log: { '2024-05-10': 1 }, sd: { '2024-05-10|a': true, '2024-05-10|b': false } });
  run("rescheduleTo(__i,'2024-05-09')");
  assert.equal(s.ctx.__i.date, '2024-05-09'); assert.deepEqual(JSON.parse(run('JSON.stringify(__i.log)')), { '2024-05-09': 1 });
  assert.deepEqual(JSON.parse(run('JSON.stringify(__i.sd)')), { '2024-05-09|a': true, '2024-05-09|b': false });
  run("rescheduleTo(__i,'2024-05-09')");                                              // same day: nothing happens
  assert.equal(s.ctx.__i.date, '2024-05-09');
});

test('moveBackError: validation of "move back"', () => {
  const t = run('today()'), d = n => run(`add('${t}',${n})`);
  s.ctx.__i = item({ repeat: 'once', date: d(1) });                                    // scheduled for tomorrow
  assert.equal(run(`moveBackError(__i,'${t}')`), '');                                  // back to today: fine
  assert.equal(run(`moveBackError(__i,'${d(-3)}')`), '');
  assert.match(run(`moveBackError(__i,'${d(1)}')`), /before/);                         // same day is not "back"
  assert.match(run(`moveBackError(__i,'${d(2)}')`), /before/);                         // later is not back either
  assert.match(run(`moveBackError(__i,'${d(-400)}')`), /year/);
  assert.match(run("moveBackError(__i,'')"), /valid/); assert.match(run("moveBackError(__i,'2024-13-45')"), /valid/);
  s.ctx.__i = item({ repeat: 'once', date: d(7), recur: '1w', lastDone: d(-1) });      // repeating: not before the last time it was finished
  assert.match(run(`moveBackError(__i,'${d(-1)}')`), /last finished/);
  assert.equal(run(`moveBackError(__i,'${t}')`), '');
});

test('doneToday: planned for tomorrow, finished today', () => {
  const t = run('today()'), d = n => run(`add('${t}',${n})`);
  s.ctx.__i = item({ repeat: 'once', date: d(1), subs: ['a'], sd: { [d(1) + '|a']: true } });
  run('doneToday(__i)');
  assert.equal(s.ctx.__i.date, t); assert.equal(run('done(__i,today())'), true);
  assert.equal(s.ctx.__i.sd[t + '|a'], true); assert.equal(Object.keys(s.ctx.__i.log).join(), t);
  // a repeating task keeps its rhythm: it moves on from its own schedule and leaves no stray tick on today
  s.ctx.__i = item({ repeat: 'once', date: d(1), recur: '1w' });
  run('doneToday(__i)');
  assert.equal(s.ctx.__i.date, d(8)); assert.equal(Object.keys(s.ctx.__i.log).length, 0);
  assert.equal(s.ctx.__i.lastDone, t);
});

test('swipe settings: defaults and validation in backups', () => {
  const sw = o => JSON.parse(run(`JSON.stringify((d=>[d.swipeR,d.swipeL])(sanitize({items:[],${o}}).data))`));
  assert.deepEqual(sw(''), ['complete', 'next']);
  assert.deepEqual(sw("swipeR:'delete',swipeL:'archive'"), ['delete', 'archive']);
  assert.deepEqual(sw("swipeR:'none',swipeL:'none'"), ['none', 'none']);
  assert.deepEqual(sw("swipeR:'explode',swipeL:42"), ['complete', 'next']);
  assert.deepEqual(sw("swipeR:'constructor'"), ['complete', 'next']);
});

// ---- reordering ----
const tasksOn = (day, ids, extra = {}) => ids.map(id => item({ id, title: id, repeat: 'once', date: day, ...extra }));
const order = () => JSON.parse(run('JSON.stringify(db.items.map(i=>i.id))'));
const setItems = list => { s.ctx.__db = list; run('db.items=__db'); };

test('moveInGroup: swaps with the neighbour above or below, within the same day and list', () => {
  const t = run('today()'), d = n => run(`add('${t}',${n})`);
  setItems([...tasksOn(t, ['a', 'b', 'c']), ...tasksOn(d(1), ['x']), ...tasksOn(t, ['w1'], { list: 'Work' })]);
  const b = () => s.ctx.__db.find(i => i.id === 'b');
  s.ctx.__b = b();
  assert.equal(run('moveInGroup(__b,-1)'), true); assert.deepEqual(order(), ['b', 'a', 'c', 'x', 'w1']);
  assert.equal(run('moveInGroup(__b,-1)'), false);                                  // already first
  assert.equal(run('moveInGroup(__b,1)'), true); assert.deepEqual(order(), ['a', 'b', 'c', 'x', 'w1']);
  s.ctx.__c = s.ctx.__db.find(i => i.id === 'c');
  assert.equal(run('moveInGroup(__c,1)'), false);                                   // last in its group (x is another day, w1 another list)
  // a finished task is not part of the group, so it is stepped over rather than swapped with
  s.ctx.__db.find(i => i.id === 'b').log = { [t]: 1 };
  s.ctx.__a = s.ctx.__db.find(i => i.id === 'a');
  assert.equal(run('moveInGroup(__a,1)'), true); assert.deepEqual(order(), ['c', 'b', 'a', 'x', 'w1']);
  run('db.items=[]');
});

test('dropTask: drops before/after an item, on another day, with validation', () => {
  const t = run('today()'), d = n => run(`add('${t}',${n})`);
  setItems([...tasksOn(t, ['a', 'b']), ...tasksOn(d(1), ['x', 'y'])]);
  const get = id => s.ctx.__db.find(i => i.id === id);
  // tomorrow's x dropped before today's b: it moves to today and sits between a and b
  s.ctx.__x = get('x'); s.ctx.__b = get('b');
  assert.equal(run('dropTask(__x,today(),__b,false)'), ''); assert.equal(get('x').date, t); assert.deepEqual(order(), ['a', 'x', 'b', 'y']);
  // today's a dropped after y on tomorrow
  s.ctx.__a = get('a'); s.ctx.__y = get('y');
  assert.equal(run(`dropTask(__a,'${d(1)}',__y,true)`), ''); assert.equal(get('a').date, d(1)); assert.deepEqual(order(), ['x', 'b', 'y', 'a']);
  // dropped on a day with no ref: goes to the end of that day's list
  s.ctx.__x2 = get('x');
  assert.equal(run(`dropTask(__x2,'${d(1)}',null,false)`), ''); assert.deepEqual(order().filter(id => get(id).date === d(1)), ['y', 'a', 'x']);
  // its tick and sub-task ticks travel with it
  setItems([item({ id: 'k', repeat: 'once', date: d(1), subs: ['s'], log: { [d(1)]: 1 }, sd: { [d(1) + '|s']: true } })]);
  s.ctx.__k = s.ctx.__db[0]; assert.equal(run('dropTask(__k,today(),null,false)'), '');
  assert.deepEqual(JSON.parse(run('JSON.stringify(__k.log)')), { [t]: 1 }); assert.equal(s.ctx.__k.sd[t + '|s'], true);
  run('db.items=[]');
});

test('dropTask: validation and list adoption', () => {
  const t = run('today()'), d = n => run(`add('${t}',${n})`);
  setItems([item({ id: 'a', repeat: 'once', date: t }), item({ id: 'w', repeat: 'once', date: d(1), list: 'Work' }), item({ id: 'r', repeat: 'once', date: d(5), recur: '1w', lastDone: d(-1) })]);
  const get = id => s.ctx.__db.find(i => i.id === id);
  s.ctx.__a = get('a'); s.ctx.__w = get('w'); s.ctx.__r = get('r');
  assert.match(run(`dropTask(__a,'${d(-400)}',null,false)`), /year/);                // too far back
  assert.match(run(`dropTask(__a,'${d(900)}',null,false)`), /far ahead/);
  assert.match(run("dropTask(__a,'nope',null,false)"), /valid/);
  assert.match(run(`dropTask(__r,'${d(-1)}',null,false)`), /last finished/);          // a repeating task may not go before its last completion
  assert.equal(get('a').date, t);                                                     // nothing changed on error
  assert.equal(run(`dropTask(__a,'${d(1)}',__w,false)`), ''); assert.equal(get('a').list, 'Work');   // dropped into the Work group
  assert.deepEqual(order(), ['a', 'w', 'r']);
  run('db.items=[]');
});

// ---- day card ----
test('dayModel: timeline order, states, summary, habits switch', () => {
  const t = run('today()'), day = s2 => s2;
  const base = { repeat: 'once', date: t };
  s.ctx.__db = [
    item({ ...base, id: 'late', title: 'Late', time: '18:00', dur: '30' }),
    item({ ...base, id: 'early', title: 'Early', time: '09:30', dur: '60', log: { [t]: 1 } }),
    item({ ...base, id: 'any', title: 'Any time', subs: ['a', 'b'], sd: { [t + '|a']: true } }),
    item({ ...base, id: 'note', title: 'A note', note: true }),
    item({ id: 'h', title: 'Read', repeat: 'daily', date: add0(t, -5), type: 'measure', target: 10, unit: 'pages', log: { [t]: 4 } }),
    item({ id: 'h2', title: 'Water', repeat: 'daily', date: add0(t, -5), time: '12:00', multi: '1', target: 4, log: { [t]: 4 } }),
    item({ ...base, id: 'tomorrow', title: 'Not today', date: add0(t, 1) }),
  ];
  function add0(d0, n) { return run(`add('${d0}',${n})`) }
  run("db.items=__db;db.wake='07:00';db.sleep='22:30';db.anchors={['" + t + "wake']:true}");
  const m = JSON.parse(run(`JSON.stringify(dayModel('${t}'))`));
  assert.deepEqual(m.timeline.map(r => r.title), ['Wake up', 'Early', 'Water', 'Late', 'Wind down']);   // sorted by time, anchors included
  assert.equal(m.timeline[0].state, 'done'); assert.equal(m.timeline[4].state, 'open');                  // wake-up was ticked, wind-down not
  const early = m.timeline[1]; assert.equal(early.state, 'done'); assert.equal(early.end, '10:30'); assert.equal(early.meta, '1h');
  assert.deepEqual(m.any.map(r => r.title + ':' + r.state), ['Any time:open', 'A note:note']);
  assert.equal(m.any[0].meta, '1/2 steps');
  assert.deepEqual(m.hab.map(r => r.title + ':' + r.state + ':' + r.meta), ['Read:open:4/10 pages']);
  assert.equal(m.timeline[2].meta, '4/4'); assert.equal(m.timeline[2].habit, true);
  // anchors and notes are not counted; everything else is: Early, Water, Late, Any time, Read
  assert.equal(m.total, 5); assert.equal(m.done, 2);
  const noHabits = JSON.parse(run(`JSON.stringify(dayModel('${t}',{habits:false}))`));
  assert.equal(noHabits.hab.length, 0); assert.equal(noHabits.total, 3);
  assert.match(run(`dayText('${t}')`), /2\/5 done/); assert.match(run(`dayText('${t}')`), /✓ 09:30 Early/); assert.match(run(`dayText('${t}')`), /○ 18:00 Late/);
  run('db.items=[];db.anchors={}');
});

test('dayModel: an empty day still has its wake-up and wind-down; overnight wind-down sorts last', () => {
  const t = run('today()');
  run("db.items=[];db.wake='07:00';db.sleep='00:30'");
  const m = JSON.parse(run(`JSON.stringify(dayModel('${t}'))`));
  assert.deepEqual(m.timeline.map(r => r.title), ['Wake up', 'Wind down']); assert.equal(m.total, 0);
  run("db.sleep='22:30'");
});

test('card colours: mix and palettes', () => {
  assert.equal(run("mix('#000000','#ffffff',.5)"), '#808080'); assert.equal(run("mix('#ff0000','#0000ff',1)"), '#ff0000');
  assert.equal(run("cardPalette('black').bg"), '#000000'); assert.equal(run("cardPalette('white').ink"), '#000000');
  assert.notEqual(run("cardPalette('light').good"), run("cardPalette('dark').good"));
});

// ---- money and timer data in backups ----
test('sanitize: money entries and sessions are validated, a running timer is not restored', () => {
  const t = run('today()');
  s.ctx.__o = {
    items: [], currency: '€', moneyPeriod: 'week', timer: { label: 'x', running: true },
    money: [
      { id: 'm1', type: 'out', amt: '100.456', note: ' Breakfast ', cat: 'Food', via: 'Cash', date: t, ts: 5 },
      { id: 'm1', type: 'in', amt: 5000, note: 'Salary', date: t },                 // duplicate id gets a fresh one
      { type: 'sideways', amt: 5, date: t }, { type: 'out', amt: -3, date: t }, { type: 'out', amt: 'abc', date: t },
      { type: 'out', amt: 5, date: 'nope' }, { type: 'out', amt: 2e9, date: t }, null,
    ],
    sessions: [{ id: 's1', label: ' Report ', taskId: 'abc-1', date: t, ms: 90000, end: 1 }, { date: t, ms: 10 }, { date: t, ms: 999999999999 }, { date: 'x', ms: 5000 }],
  };
  const r = JSON.parse(run('JSON.stringify(sanitize(__o).data)'));
  assert.equal(r.money.length, 2); assert.equal(r.money[0].amt, 100.46); assert.equal(r.money[0].note, 'Breakfast');
  assert.equal(new Set(r.money.map(m => m.id)).size, 2);
  assert.equal(r.sessions.length, 1); assert.equal(r.sessions[0].label, 'Report'); assert.equal(r.sessions[0].taskId, 'abc-1');
  assert.equal(r.timer, null); assert.equal(r.currency, '€'); assert.equal(r.moneyPeriod, 'week');
  s.ctx.__o = { items: [], currency: 'BTC', moneyPeriod: 'decade' };
  const d = JSON.parse(run('JSON.stringify(sanitize(__o).data)'));
  assert.equal(d.currency, 'Rs.'); assert.equal(d.moneyPeriod, 'month'); assert.deepEqual(d.money, []); assert.deepEqual(d.sessions, []);
});

// ---- money ----
const moneyEntry = (o = {}) => ({ id: 'e' + Math.random().toString(36).slice(2), acc: 'main', type: 'out', amt: 100, note: 'Breakfast', cat: 'Food', via: 'Cash', date: '2026-12-16', ts: 1, ...o });
const setMoney = list => { s.ctx.__m = list; run('db.money=__m'); };

test('moneyFmt / parseAmt: Indian grouping for Rs., no stray decimals, forgiving input', () => {
  run("db.currency='Rs.'");
  assert.equal(run('moneyFmt(100)'), 'Rs.100'); assert.equal(run('moneyFmt(1250.5)'), 'Rs.1,250.50'); assert.equal(run('moneyFmt(125000)'), 'Rs.1,25,000');
  assert.equal(run('moneyFmt(0.1+0.2)'), 'Rs.0.30');                                     // no float noise
  run("db.currency='$'"); assert.equal(run('moneyFmt(1234.5)'), '$1,234.50'); run("db.currency='Rs.'");
  assert.equal(run("parseAmt('1,250.50')"), 1250.5); assert.equal(run("parseAmt('Rs. 100')"), 100); assert.equal(run("parseAmt(' 7 ')"), 7);
  for (const bad of ['', '   ', 'abc', null, undefined]) assert.ok(Number.isNaN(run(`parseAmt(${JSON.stringify(bad) ?? 'undefined'})`)), String(bad));
  assert.equal(run("moneySigned({type:'out',amt:100})"), '−Rs.100'); assert.equal(run("moneySigned({type:'in',amt:5000})"), '+Rs.5,000');
});

test('moneyRange / moneyShift: day, week (honours the week-start setting), month', () => {
  run('db.week=0');
  assert.deepEqual(JSON.parse(run("JSON.stringify(moneyRange('day','2026-12-16'))")).from, '2026-12-16');
  const w = JSON.parse(run("JSON.stringify(moneyRange('week','2026-12-16'))")); assert.equal(w.from, '2026-12-14'); assert.equal(w.to, '2026-12-20');   // Mon..Sun
  run('db.week=6'); const w2 = JSON.parse(run("JSON.stringify(moneyRange('week','2026-12-16'))")); assert.equal(w2.from, '2026-12-13'); assert.equal(w2.to, '2026-12-19'); run('db.week=0');   // Sun..Sat
  const m = JSON.parse(run("JSON.stringify(moneyRange('month','2026-12-16'))")); assert.equal(m.from, '2026-12-01'); assert.equal(m.to, '2026-12-31');
  assert.equal(JSON.parse(run("JSON.stringify(moneyRange('month','2024-02-10'))")).to, '2024-02-29');                                                    // leap year
  assert.equal(run("moneyShift('month','2026-01-15',-1)"), '2025-12-01'); assert.equal(run("moneyShift('month','2026-12-15',1)"), '2027-01-01');
  assert.equal(run("moneyShift('week','2026-12-16',-1)"), '2026-12-09'); assert.equal(run("moneyShift('day','2026-03-01',-1)"), '2026-02-28');
});

test('moneyStats: totals, net, breakdowns, per-day amounts, ordering', () => {
  setMoney([
    moneyEntry({ date: '2026-12-14', amt: 50, note: 'Tea', cat: 'Food', via: 'UPI', ts: 1 }),
    moneyEntry({ date: '2026-12-16', amt: 100, ts: 5 }),                                          // Breakfast, Cash
    moneyEntry({ date: '2026-12-16', amt: 300, note: 'Bus pass', cat: 'Travel', via: 'Cash', ts: 9 }),
    moneyEntry({ date: '2026-12-16', type: 'in', amt: 5000, note: 'Salary', cat: 'Salary', via: 'Bank', ts: 7 }),
    moneyEntry({ date: '2026-11-30', amt: 999 }),                                                 // outside the week
  ]);
  const st = JSON.parse(run("JSON.stringify(moneyStats('2026-12-14','2026-12-20'))"));
  assert.equal(st.out, 450); assert.equal(st.in, 5000); assert.equal(st.net, 4550); assert.equal(st.count, 4);
  assert.deepEqual(st.byCat.map(c => c.name + ':' + c.amt + ':' + c.pct), ['Travel:300:67', 'Food:150:33']);       // biggest first, % of spending
  assert.deepEqual(st.byVia.map(c => c.name + ':' + c.amt), ['Cash:400', 'UPI:50']);
  assert.equal(st.days.length, 7); assert.deepEqual(st.days.find(d => d.date === '2026-12-16'), { date: '2026-12-16', out: 400, in: 5000 });
  assert.deepEqual(st.list.map(e => e.ts), [9, 7, 5, 1]);                                                        // newest day first, then newest entry
  const empty = JSON.parse(run("JSON.stringify(moneyStats('2027-01-01','2027-01-31'))"));
  assert.equal(empty.out, 0); assert.equal(empty.net, 0); assert.deepEqual(empty.byCat, []); assert.equal(empty.days.length, 31);
  setMoney([]);
});

test('moneyCheck: validation of the add form', () => {
  const t = run('today()'), d = n => run(`add('${t}',${n})`);
  const chk = f => run(`moneyCheck(${JSON.stringify(f)})`);
  assert.equal(chk({ amt: '100', date: t }), '');
  assert.match(chk({ amt: '', date: t }), /amount/); assert.match(chk({ amt: '0', date: t }), /amount/); assert.match(chk({ amt: 'abc', date: t }), /amount/);
  assert.match(chk({ amt: '5000000000', date: t }), /large/);
  assert.match(chk({ amt: '100', date: d(1) }), /not arrived/); assert.match(chk({ amt: '100', date: 'nope' }), /valid/);
  assert.equal(chk({ amt: '1,250.50', date: d(-3) }), '');
});

// ---- timer ----
test('timer: start, pause, resume and stop add up the running time only', () => {
  run("db.timer=null;db.sessions=[]");
  const T0 = new Date('2026-12-16T10:00:00').getTime(), at = s => T0 + s * 1000;
  run(`timerStart('  Report  ','t1',${at(0)})`);
  assert.equal(run('db.timer.label'), 'Report'); assert.equal(run(`timerMs(db.timer,${at(90)})`), 90000);            // running: counts up
  run(`timerPause(${at(90)})`); assert.equal(run(`timerMs(db.timer,${at(500)})`), 90000);                              // paused: frozen
  run(`timerPause(${at(600)})`); assert.equal(run(`timerMs(db.timer,${at(700)})`), 90000);                             // pausing twice changes nothing
  run(`timerResume(${at(600)})`); assert.equal(run(`timerMs(db.timer,${at(660)})`), 150000);                           // 90 s + 60 s
  const ses = JSON.parse(run(`JSON.stringify(timerStop(${at(720)}))`));                                                 // 90 + 120 s
  assert.equal(ses.ms, 210000); assert.equal(ses.label, 'Report'); assert.equal(ses.taskId, 't1'); assert.equal(ses.date, '2026-12-16');
  assert.equal(run('db.timer'), null); assert.equal(run('db.sessions.length'), 1);
  assert.equal(run("timerStop(0)"), null);                                                                              // nothing running
});

test('timer: short runs and discarded runs are not saved; a clock that goes backwards does not give negative time', () => {
  run("db.timer=null;db.sessions=[]");
  const T0 = new Date('2026-12-16T10:00:00').getTime();
  run(`timerStart('x','',${T0})`); assert.equal(run(`timerStop(${T0 + 400})`), null); assert.equal(run('db.sessions.length'), 0);        // under a second
  run(`timerStart('x','',${T0})`); assert.equal(run(`timerStop(${T0 + 60000},false)`), null); assert.equal(run('db.sessions.length'), 0); // discarded
  run(`timerStart('',  '',${T0})`); assert.equal(run('db.timer.label'), 'Timer');                                       // a default label
  assert.equal(run(`timerMs(db.timer,${T0 - 5000})`), 0); run('db.timer=null');
});

test('timer: totals per day, per week, per task; recent labels; text formats', () => {
  run("db.timer=null");
  s.ctx.__s = [
    { id: 'a', label: 'Report', taskId: 't1', date: '2026-12-16', ms: 3600000, end: 3 },
    { id: 'b', label: 'Email', taskId: '', date: '2026-12-16', ms: 600000, end: 5 },
    { id: 'c', label: 'Report', taskId: 't1', date: '2026-12-14', ms: 1800000, end: 1 },
    { id: 'd', label: 'Old', taskId: '', date: '2026-11-01', ms: 1000, end: 0 },
  ];
  run('db.sessions=__s;db.week=0');
  assert.deepEqual(JSON.parse(run("JSON.stringify(sessionsOn('2026-12-16').map(x=>x.id))")), ['b', 'a']);           // newest first
  assert.equal(run("sumMs(sessionsOn('2026-12-16'))"), 4200000); assert.equal(run("weekMs('2026-12-16')"), 6000000);  // Mon 14 .. Sun 20
  assert.equal(run("trackedMs('t1')"), 5400000); assert.equal(run("trackedMs('')"), 0); assert.equal(run("trackedMs('nope')"), 0);
  assert.deepEqual(JSON.parse(run('JSON.stringify(timerRecent())')), ['Email', 'Report', 'Old']);
  assert.equal(run('clockText(309000)'), '5:09'); assert.equal(run('clockText(3909000)'), '1:05:09'); assert.equal(run('clockText(0)'), '0:00');
  assert.equal(run('durText(3900000)'), '1h 05m'); assert.equal(run('durText(300000)'), '5m'); assert.equal(run('durText(9000)'), '9s');
  run('db.sessions=[]');
});

test('signedTotal: signs on non-zero totals only', () => {
  run("db.currency='Rs.'");
  assert.equal(run("signedTotal(0,'−')"), 'Rs.0'); assert.equal(run("signedTotal(1410.5,'−')"), '−Rs.1,410.50'); assert.equal(run("signedTotal(-250,'−')"), '−Rs.250');
});

// ---- timer laps ----
test('timer laps: totals exclude paused time, splits are since the previous lap, laps are saved with the session', () => {
  run("db.timer=null;db.sessions=[]");
  const T0 = new Date('2026-12-16T10:00:00').getTime(), at = s => T0 + s * 1000;
  assert.equal(run("timerLap('x')"), null);                                                  // nothing running
  run(`timerStart('Run','',${at(0)})`);
  assert.deepEqual(JSON.parse(run(`JSON.stringify(timerLap('  first  ',${at(60)}))`)), { ms: 60000, note: 'first' });
  run(`timerPause(${at(90)})`);                                                               // 90 s run so far, then a break
  assert.deepEqual(JSON.parse(run(`JSON.stringify(timerLap('',${at(300)}))`)), { ms: 90000, note: '' });   // a lap while paused: still 90 s
  run(`timerResume(${at(400)})`);
  run(`timerLap('third',${at(460)})`);                                                        // 60 s more
  const rows = JSON.parse(run('JSON.stringify(lapSplits(db.timer.laps))'));
  assert.deepEqual(rows.map(r => [r.n, r.ms, r.split, r.note]), [[1, 60000, 60000, 'first'], [2, 90000, 30000, ''], [3, 150000, 60000, 'third']]);
  const ses = JSON.parse(run(`JSON.stringify(timerStop(${at(500)}))`));
  assert.equal(ses.ms, 190000); assert.deepEqual(ses.laps.map(l => l.ms), [60000, 90000, 150000]); assert.equal(ses.laps[2].note, 'third');
  run(`timerStart('Next','',${at(600)})`); assert.deepEqual(JSON.parse(run('JSON.stringify(db.timer.laps)')), []);       // a new timer starts with no laps
  run('db.timer=null;db.sessions=[]');
});

test('timer laps: highlighted fastest and slowest, and a cap on how many laps one timer keeps', () => {
  const rows = ms => { s.ctx.__r = lapRows(ms); return JSON.parse(run('JSON.stringify(lapRange(__r))')) };
  const lapRows = splits => { let t = 0; return splits.map((p, k) => ({ n: k + 1, ms: (t += p), split: p })) };
  assert.deepEqual(rows([5, 9]), { fast: -1, slow: -1 });                 // two laps: nothing to compare
  assert.deepEqual(rows([5, 9, 7]), { fast: 0, slow: 1 });
  assert.deepEqual(rows([5, 5, 5]), { fast: -1, slow: -1 });              // all equal: nothing stands out
  run("db.timer=null;db.sessions=[]");
  run('timerStart("x","",1000)');
  for (let k = 0; k < 205; k++) run(`timerLap("",${2000 + k})`);
  assert.equal(run('db.timer.laps.length'), 200);
  run('db.timer=null');
});

test('sanitize: laps inside sessions are validated and sorted', () => {
  const t = run('today()');
  s.ctx.__o = { items: [], sessions: [{ id: 's1', label: 'x', date: t, ms: 100000, laps: [{ ms: 50000, note: ' b ' }, { ms: 20000 }, { ms: 'nope' }, { ms: -5 }, { ms: 999999999 }, null] }] };
  const l = JSON.parse(run('JSON.stringify(sanitize(__o).data.sessions[0].laps)'));
  assert.deepEqual(l, [{ ms: 20000, note: '' }, { ms: 50000, note: 'b' }]);
});

// ---- CSV export ----
test('moneyCsv: header, chronological rows, amounts, currency, Excel-friendly encoding', () => {
  const EOL = '\r\n', BOM = '﻿';
  run("db.currency='Rs.'");
  setMoney([
    moneyEntry({ date: '2026-12-16', amt: 100, note: 'Breakfast', cat: 'Food', via: 'Cash', ts: 5 }),
    moneyEntry({ date: '2026-12-14', type: 'in', amt: 25000, note: 'Salary', cat: 'Salary', via: 'Bank', ts: 1 }),
    moneyEntry({ date: '2026-12-16', amt: 1250.5, note: 'Groceries', cat: 'Shopping', via: 'UPI', ts: 9 }),
    moneyEntry({ date: '2026-11-30', amt: 999, ts: 2 }),                                          // outside the range
  ]);
  const csv = run("moneyCsv('2026-12-01','2026-12-31')");
  assert.ok(csv.startsWith(BOM + 'Date,Type,Account,Category,Note,Method,Amount,Signed amount,Currency' + EOL));
  const lines = csv.slice(1).split(EOL); assert.equal(lines.pop(), '');                              // ends with a line break
  assert.deepEqual(lines.slice(1), ['2026-12-14,Received,Main account,Salary,Salary,Bank,25000.00,25000.00,Rs.', '2026-12-16,Expense,Main account,Food,Breakfast,Cash,100.00,-100.00,Rs.', '2026-12-16,Expense,Main account,Shopping,Groceries,UPI,1250.50,-1250.50,Rs.']);
  const none = run("moneyCsv('2027-01-01','2027-01-31')"); assert.equal(none, BOM + 'Date,Type,Account,Category,Note,Method,Amount,Signed amount,Currency' + EOL);   // header only
  setMoney([]);
});

test('moneyCsv: commas, quotes and line breaks are quoted; formula-looking text is defused', () => {
  setMoney([
    moneyEntry({ note: 'Lunch, with "Priya"', ts: 1 }),
    moneyEntry({ note: 'two\nlines', ts: 2 }),
    moneyEntry({ note: '=HYPERLINK("http://x","click")', ts: 3 }),
    moneyEntry({ note: '+91 98765', ts: 4 }), moneyEntry({ note: '@home', ts: 5 }), moneyEntry({ note: '-note', ts: 6 }),
    moneyEntry({ note: 'Café ₹ ünïcode', ts: 7 }),
  ]);
  const body = run("moneyCsv('2026-12-01','2026-12-31')").slice(1).split('\r\n').slice(1);
  const note = k => body[k];
  assert.match(body.join('\n'), /"Lunch, with ""Priya"""/);
  assert.match(body.join('\n'), /"two\nlines"/);
  assert.match(body.join('\n'), /'=HYPERLINK/);                                    // defused: starts with an apostrophe
  assert.match(body.join('\n'), /'\+91 98765/); assert.match(body.join('\n'), /'@home/); assert.match(body.join('\n'), /'-note/);
  assert.match(body.join('\n'), /Café ₹ ünïcode/);                                  // other languages and symbols are kept
  assert.ok(!/(^|,)=HYPERLINK/.test(body.join('\n')));
  setMoney([]);
});

test('exportRanges and exportRangeError', () => {
  run('db.week=0');
  const r = Object.fromEntries(JSON.parse(run("JSON.stringify(exportRanges('2026-12-16'))")).map(x => [x.id, x]));
  assert.deepEqual([r.today.from, r.today.to], ['2026-12-16', '2026-12-16']);
  assert.deepEqual([r.week.from, r.week.to], ['2026-12-14', '2026-12-20']);
  assert.deepEqual([r.month.from, r.month.to], ['2026-12-01', '2026-12-31']);
  assert.deepEqual([r.year.from, r.year.to], ['2026-01-01', '2026-12-31']);
  assert.ok(r.today.text && r.week.text.includes('–'));
  run('db.week=6'); assert.equal(JSON.parse(run("JSON.stringify(exportRanges('2026-12-16'))"))[1].from, '2026-12-13'); run('db.week=0');   // honours the week-start setting
  assert.equal(run("exportRangeError('2026-01-01','2026-01-31')"), ''); assert.equal(run("exportRangeError('2026-01-01','2026-01-01')"), '');
  assert.match(run("exportRangeError('2026-02-01','2026-01-31')"), /start date/); assert.match(run("exportRangeError('','2026-01-31')"), /both/); assert.match(run("exportRangeError('2026-13-01','2026-01-31')"), /both/);
  assert.equal(run("exportFileName('2026-12-01','2026-12-31')"), 'daytrack-expenses_2026-12-01_to_2026-12-31.csv'); assert.equal(run("exportFileName('2026-12-16','2026-12-16')"), 'daytrack-expenses_2026-12-16.csv');
});

// ---- accounts and recurring plans in backups ----
test('sanitize: accounts, plans and entry links are validated; entries fall back to the first account', () => {
  const t = run('today()');
  s.ctx.__o = {
    items: [], lastAcc: 'ghost', moneyAcc: 'ghost',
    accounts: [{ id: 'bank', name: ' HDFC ', icon: '🏦', open: '1500.555' }, { id: 'bank', name: 'Dup id' }, { name: '', icon: '', open: 'x' }, null],
    money: [
      { id: 'm1', type: 'out', amt: 50, date: t, acc: 'bank', rid: 'p1', due: t },
      { id: 'm2', type: 'out', amt: 20, date: t, acc: 'unknown-account', rid: 'bad id!', due: 'nope' },
    ],
    plans: [
      { id: 'p1', name: ' Savings trust ', type: 'out', amt: 500, cat: 'Savings', via: 'UPI', acc: 'bank', every: '1w', start: t, auto: true, skips: [t, 'bad'] },
      { name: 'No frequency', type: 'out', amt: 5, every: 'sometimes', start: t }, { name: 'Free', type: 'out', amt: 0, every: '1w', start: t }, { name: 'Bad type', type: 'x', amt: 5, every: '1w', start: t },
    ],
  };
  const r = JSON.parse(run('JSON.stringify(sanitize(__o).data)'));
  assert.equal(r.accounts.length, 3); assert.equal(r.accounts[0].name, 'HDFC'); assert.equal(r.accounts[0].open, 1500.56);
  assert.equal(new Set(r.accounts.map(a => a.id)).size, 3); assert.equal(r.accounts[2].name, 'Account'); assert.equal(r.accounts[2].open, 0);
  assert.equal(r.money[0].acc, 'bank'); assert.equal(r.money[0].rid, 'p1'); assert.equal(r.money[0].due, t);
  assert.equal(r.money[1].acc, 'bank'); assert.equal(r.money[1].rid, ''); assert.equal(r.money[1].due, '');          // unknown account -> the first one; bad link dropped
  assert.equal(r.plans.length, 1); assert.equal(r.plans[0].name, 'Savings trust'); assert.equal(r.plans[0].auto, true); assert.deepEqual(r.plans[0].skips, [t]);
  assert.equal(r.moneyAcc, 'all'); assert.equal(r.lastAcc, 'bank');
});

test('sanitize: a backup without accounts gets a default one; migrateMoney repairs older saved data', () => {
  const t = run('today()');
  s.ctx.__o = { items: [], money: [{ type: 'out', amt: 5, date: t }] };
  const r = JSON.parse(run('JSON.stringify(sanitize(__o).data)'));
  assert.equal(r.accounts.length, 1); assert.equal(r.accounts[0].id, 'main'); assert.equal(r.money[0].acc, 'main'); assert.deepEqual(r.plans, []);
  // old saved data: no accounts field, entries without an account, a selection that no longer exists
  s.ctx.__old = { money: [{ id: 'a', type: 'out', amt: 5, date: t }, { id: 'b', type: 'out', amt: 6, date: t, acc: 'gone' }], moneyAcc: 'gone', lastAcc: 'gone' };
  run('db.accounts=undefined;db.plans=undefined;db.money=__old.money;db.moneyAcc=__old.moneyAcc;db.lastAcc=__old.lastAcc;migrateMoney()');
  assert.equal(run('db.accounts.length'), 1); assert.deepEqual(JSON.parse(run('JSON.stringify(db.money.map(e=>e.acc))')), ['main', 'main']);
  assert.equal(run('db.moneyAcc'), 'all'); assert.equal(run('db.lastAcc'), 'main'); assert.deepEqual(JSON.parse(run('JSON.stringify(db.plans)')), []);
  run('db.money=[]');
});

// ---- accounts ----
const twoAccounts = () => { s.ctx.__a = [{ id: 'main', name: 'Main account', icon: '💰', open: 1000 }, { id: 'bank', name: 'HDFC', icon: '🏦', open: 0 }]; run("db.accounts=__a;db.moneyAcc='all'"); };

test('accBalance: opening balance plus received minus spent, per account', () => {
  twoAccounts();
  setMoney([moneyEntry({ amt: 200 }), moneyEntry({ type: 'in', amt: 5000, acc: 'bank' }), moneyEntry({ amt: 300, acc: 'bank' }), moneyEntry({ type: 'in', amt: 50 })]);
  assert.equal(run("accBalance('main')"), 850);           // 1000 - 200 + 50
  assert.equal(run("accBalance('bank')"), 4700);          // 5000 - 300
  assert.equal(run("accBalance('nope')"), 0);
  setMoney([]);
});

test('moneyStats and moneyCsv respect the selected account', () => {
  twoAccounts();
  setMoney([moneyEntry({ amt: 200, date: '2026-12-16' }), moneyEntry({ amt: 300, acc: 'bank', date: '2026-12-16' }), moneyEntry({ type: 'in', amt: 5000, acc: 'bank', date: '2026-12-16' })]);
  const st = acc => JSON.parse(run(`JSON.stringify(moneyStats('2026-12-01','2026-12-31',${JSON.stringify(acc)}))`));
  assert.equal(st('all').out, 500); assert.equal(st('main').out, 200); assert.equal(st('bank').out, 300); assert.equal(st('bank').in, 5000); assert.equal(st('main').in, 0);
  run("db.moneyAcc='bank'"); assert.equal(JSON.parse(run("JSON.stringify(moneyStats('2026-12-01','2026-12-31'))")).out, 300);    // the default follows the selection
  run("db.moneyAcc='all'");
  const rows = acc => run(`moneyCsv('2026-12-01','2026-12-31',${JSON.stringify(acc)})`).slice(1).split('\r\n').filter(Boolean).slice(1);
  assert.equal(rows('all').length, 3); assert.equal(rows('bank').length, 2); assert.ok(rows('bank').every(r => r.includes(',HDFC,')));
  setMoney([]);
});

test('moneyShort: big amounts are shortened to fit a tile, small ones are left alone', () => {
  run("db.currency='Rs.'");
  assert.equal(run('moneyShort(8679)'), 'Rs.8,679'); assert.equal(run('moneyShort(25000)'), 'Rs.25,000'); assert.equal(run('moneyShort(1250.5)'), 'Rs.1,250.50');
  assert.equal(run('moneyShort(125000)'), 'Rs.1.25L'); assert.equal(run('moneyShort(2345678)'), 'Rs.23.46L'); assert.equal(run('moneyShort(34000000)'), 'Rs.3.4Cr');
  assert.equal(run('moneyShort(-125000)'), '−Rs.1.25L');
  for (const n of [0, 5, 99999, 123456.78, 9999999, 1e8, 123456789]) assert.ok(run(`moneyShort(${n})`).length <= 11, 'fits: ' + n);
  run("db.currency='$'"); assert.equal(run('moneyShort(1234)'), '$1,234'); assert.equal(run('moneyShort(123456789)'), '$123.46M'); run("db.currency='Rs.'");
});

// ---- recurring payments ----
const plan = (o = {}) => ({ id: 'p1', name: 'Savings trust', type: 'out', amt: 500, cat: 'Savings', via: 'UPI', acc: 'main', every: '1w', start: '2026-12-01', auto: false, skips: [], ...o });
const setPlans = list => { s.ctx.__p = list; run('db.plans=__p'); };

test('planDates / planState: occurrences, their states, totals and what to act on next', () => {
  setMoney([]); setPlans([plan()]);
  const P = () => s.ctx.__p[0];
  assert.deepEqual(JSON.parse(run("JSON.stringify(planDates(__p[0],'2026-12-16'))")), ['2026-12-01', '2026-12-08', '2026-12-15']);
  let st = JSON.parse(run("JSON.stringify(planState(__p[0],'2026-12-16'))"));
  assert.deepEqual(st.rows.map(r => r.state), ['due', 'due', 'due']); assert.equal(st.overdue.length, 3);
  assert.deepEqual(st.ahead.map(r => r.date), ['2026-12-22', '2026-12-29', '2027-01-05']); assert.equal(st.target.date, '2026-12-01');   // the oldest unpaid one first
  // pay the first two, skip the third
  setMoney([moneyEntry({ rid: 'p1', due: '2026-12-01', amt: 500, date: '2026-12-02' }), moneyEntry({ rid: 'p1', due: '2026-12-08', amt: 500, date: '2026-12-08' })]);
  P().skips = ['2026-12-15'];
  st = JSON.parse(run("JSON.stringify(planState(__p[0],'2026-12-16'))"));
  assert.deepEqual(st.rows.map(r => r.state), ['paid', 'paid', 'skipped']); assert.equal(st.due.length, 0);
  assert.equal(st.paidCount, 2); assert.equal(st.paidTotal, 1000); assert.equal(st.target.date, '2026-12-22'); assert.equal(st.target.state, 'upcoming');
  // paying the next one early moves the target on
  setMoney([...s.ctx.__m, moneyEntry({ rid: 'p1', due: '2026-12-22', amt: 500, date: '2026-12-16' })]);
  st = JSON.parse(run("JSON.stringify(planState(__p[0],'2026-12-16'))")); assert.equal(st.ahead[0].state, 'paid'); assert.equal(st.target.date, '2026-12-29');
  // a plan that starts in the future has nothing due yet
  setPlans([plan({ start: '2026-12-20' })]); st = JSON.parse(run("JSON.stringify(planState(__p[0],'2026-12-16'))"));
  assert.equal(st.rows.length, 0); assert.equal(st.target.date, '2026-12-20');
  setMoney([]); setPlans([]);
});

test('planPay / planSkip / plansAutoPost / plansDue', () => {
  const t = run('today()'), d = n => run(`add('${t}',${n})`);
  setMoney([]); setPlans([plan({ start: d(-14), id: 'w' }), plan({ id: 'auto', name: 'Auto saver', auto: true, start: d(-7), every: '1w', amt: 250 }), plan({ id: 'later', start: d(30) })]);
  const get = id => s.ctx.__p.find(p => p.id === id);
  s.ctx.__w = get('w');
  const e = JSON.parse(run(`JSON.stringify(planPay(__w,'${d(-14)}'))`));
  assert.equal(e.rid, 'w'); assert.equal(e.due, d(-14)); assert.equal(e.date, t); assert.equal(e.amt, 500); assert.equal(e.note, 'Savings trust'); assert.equal(e.acc, 'main');
  assert.equal(run(`planPay(__w,'${d(-14)}')`), null);                                    // the same occurrence cannot be paid twice
  run(`planSkip(__w,'${d(-7)}')`); run(`planSkip(__w,'${d(-7)}')`); assert.deepEqual([...get('w').skips], [d(-7)]);
  assert.equal(run('plansDue().length'), 3);                                              // w: today's; auto: d(-7) and today's (not yet posted)
  assert.equal(run('plansAutoPost()'), 2);                                                // only the auto plan posts itself, on the due dates
  const auto = JSON.parse(run("JSON.stringify(db.money.filter(e=>e.rid==='auto').map(e=>[e.due,e.date]))"));
  assert.deepEqual(auto, [[d(-7), d(-7)], [t, t]]);
  assert.equal(run('plansAutoPost()'), 0);                                                // running again adds nothing
  assert.deepEqual(JSON.parse(run('JSON.stringify(plansDue().map(x=>x.plan.id))')), ['w']);
  run(`planSkipOverdue(__w,'${t}')`); run('db.plans.forEach(p=>planSkipOverdue(p))');
  assert.equal(run("planState(__w).overdue.length"), 0);
  setMoney([]); setPlans([]);
});

test('planState: a month-end plan keeps its rhythm and monthly steps do not drift', () => {
  setMoney([]); setPlans([plan({ every: '1m', start: '2026-01-31' })]);
  assert.deepEqual(JSON.parse(run("JSON.stringify(planDates(__p[0],'2026-04-30'))")), ['2026-01-31', '2026-02-28', '2026-03-31', '2026-04-30']);
  setPlans([]);
});

test('moneyFmt: negative amounts put the minus before the currency', () => {
  run("db.currency='Rs.'");
  assert.equal(run('moneyFmt(-40)'), '−Rs.40'); assert.equal(run('moneyFmt(-1250.5)'), '−Rs.1,250.50'); assert.equal(run('moneyFmt(0)'), 'Rs.0');
  assert.equal(run('moneyShort(-40)'), '−Rs.40'); assert.equal(run('moneyShort(-125000)'), '−Rs.1.25L');
});

test('planPay: a different amount for one occurrence leaves the usual amount alone', () => {
  run("db.money=[];db.plans=[{id:'rent',name:'Rent',type:'out',amt:1000,cat:'Bills',via:'UPI',acc:'main',every:'1m',start:'2026-01-05',auto:false,skips:[]}]");
  const e = JSON.parse(run("JSON.stringify(planPay(db.plans[0],'2026-03-05','2026-03-05','main',1450))"));
  assert.equal(e.amt, 1450); assert.equal(e.rid, 'rent'); assert.equal(e.due, '2026-03-05');
  assert.equal(run('db.plans[0].amt'), 1000);
  assert.equal(run("planPay(db.plans[0],'2026-04-05','2026-04-05','main').amt"), 1000);                // later months use the usual amount
  run('db.money=[];db.plans=[]');
});

test('passcode: only a salted hash is stored and 4 digits are required', () => {
  run("db.lock=makeLock('1234')");
  const lock = JSON.parse(run('JSON.stringify(db.lock)'));
  assert.match(lock.h, /^[0-9a-f]{16}$/); assert.ok(!JSON.stringify(lock).includes('1234'));
  assert.equal(run("lockCheck('1234')"), true); assert.equal(run("lockCheck('1235')"), false);
  assert.equal(run("lockCheck('12345')"), false); assert.equal(run("lockCheck('')"), false); assert.equal(run('lockCheck(1234)'), false);
  assert.notEqual(run("lockHash('1234','aaaa')"), run("lockHash('1234','bbbb')"));                       // the salt changes the hash
  run('db.lock=null'); assert.equal(run("lockCheck('1234')"), false);
});

test('passcode: sanitize keeps a valid lock and drops a damaged one', () => {
  const ok = JSON.parse(run("JSON.stringify(sanitize({items:[],lock:makeLock('0000')}).data.lock)"));
  assert.ok(ok && ok.s && ok.h);
  for (const bad of ['null', '"x"', '{s:"a",h:"zz"}', '{s:"../",h:"0123456789abcdef"}', '[]'])
    assert.equal(run(`sanitize({items:[],lock:${bad}}).data.lock`), null, bad);
});

test('clearData: each kind removes only its own data and keeps settings', () => {
  const seed = () => run(`db.items=[{id:'h',repeat:'daily',title:'H'},{id:'t',repeat:'once',title:'T'},{id:'s',repeat:'once',slot:true,title:'S'},{id:'n',repeat:'once',note:true,title:'N'}];
   db.archive=[{id:'z'}];db.sessions=[{id:'x'}];db.timer={running:true};db.currency='$';db.lock=makeLock('1111');
   db.accounts=[{id:'main',name:'Main',icon:'x',open:0},{id:'b',name:'B',icon:'y',open:0}];
   db.plans=[{id:'p',name:'P',type:'out',amt:5,cat:'c',via:'v',acc:'main',every:'1w',start:'2026-01-01',auto:false,skips:[]}];
   db.money=[{id:'1',type:'out',amt:5,acc:'main',date:'2026-01-01',rid:'p',due:'2026-01-01'},{id:'2',type:'out',amt:7,acc:'b',date:'2026-01-02'}]`);
  const ids = () => run("db.items.map(i=>i.id).join('')");
  seed(); run("clearData('habits')"); assert.equal(ids(), 'tsn');
  seed(); run("clearData('tasks')"); assert.equal(ids(), 'hsn');
  seed(); run("clearData('plan')"); assert.equal(ids(), 'ht');
  seed(); run("clearData('archive')"); assert.equal(run('db.archive.length'), 0); assert.equal(ids(), 'htsn');
  seed(); run("clearData('sessions')"); assert.equal(run('db.sessions.length+"|"+db.timer'), '0|null');
  seed(); run("clearData('money','b')"); assert.equal(run("db.money.map(e=>e.id).join('')"), '1');   // one account only
  seed(); run("clearData('money','main')"); assert.equal(run("db.money.map(e=>e.id).join('')"), '2');
  assert.deepEqual(JSON.parse(run('JSON.stringify(db.plans[0].skips)')), ['2026-01-01']);               // its recurring payment does not turn "overdue"
  seed(); run("clearData('money')"); assert.equal(run('db.money.length'), 0); assert.equal(run('db.accounts.length'), 2);
  seed(); run("clearData('plans')"); assert.equal(run('db.plans.length'), 0);
  seed(); run("clearData('all')");
  assert.equal(run('db.items.length+db.money.length+db.plans.length+db.sessions.length+db.archive.length'), 0);
  assert.equal(run('db.accounts.length+"|"+db.accounts[0].id'), '1|main');
  assert.equal(run('db.currency'), '$'); assert.equal(run("lockCheck('1111')"), true);                  // settings and passcode stay
  const c = JSON.parse(run('(seed=>JSON.stringify(clearCounts()))()')); assert.equal(c.habits, 0);
});

test('clearCounts counts per account', () => {
  run("db.items=[{id:'h',repeat:'daily'}];db.accounts=[{id:'main',name:'M',icon:'x',open:0},{id:'b',name:'B',icon:'y',open:0}];db.money=[{id:'1',acc:'main'},{id:'2',acc:'b'},{id:'3',acc:'b'}]");
  const c = JSON.parse(run('JSON.stringify(clearCounts())'));
  assert.equal(c.habits, 1); assert.equal(c.money, 3); assert.deepEqual(c.acc, { main: 1, b: 2 });
});

test('storageInfo: size, counts and warning levels', () => {
  run("db.items=[{id:'a'}];db.sessions=[];db.plans=[];db.money=[{id:'1'}]");
  const s = JSON.parse(run('JSON.stringify(storageInfo())'));
  assert.equal(s.level, 'ok'); assert.equal(s.money, 1); assert.equal(s.items, 1); assert.ok(s.bytes > 50 && s.fill > 0 && s.fill < 0.01);
  run('db.money=Array.from({length:16000},(_,n)=>({id:String(n)}))'); assert.equal(run('storageInfo().level'), 'warn');   // 80% of the entry limit
  run('db.money=Array.from({length:20000},(_,n)=>({id:String(n)}))'); assert.equal(run('storageInfo().level'), 'full');
  run("db.money=[{id:'1',note:'x'.repeat(2.2*1024*1024)}]"); assert.equal(run('storageInfo().level'), 'warn');            // a big document warns too
  run("db.money=[{id:'1',note:'x'.repeat(4.2*1024*1024)}]"); assert.equal(run('storageInfo().level'), 'full');
  assert.equal(run('sizeText(500)'), '500 B'); assert.equal(run('sizeText(2048)'), '2 KB'); assert.equal(run('sizeText(1572864)'), '1.5 MB');
  run('db.items=[];db.money=[]');
});

test('plans: the starting amount is kept, cleaned and counted in the total', () => {
  run("db.money=[];db.plans=[]");
  const mk = init => `JSON.stringify(cleanPlan({id:'p',name:'Trust',type:'out',amt:500,init:${init},every:'1w',start:'2026-01-01'},new Set(),new Set(['main']),'main').init)`;
  assert.equal(run(mk(1500)), '1500'); assert.equal(run(mk(0)), '0'); assert.equal(run(mk('-5')), '0'); assert.equal(run(mk("'abc'")), '0'); assert.equal(run(mk('12.345')), '12.35');
  run("db.plans=[{id:'p',name:'Trust',type:'out',amt:500,init:1500,cat:'Savings',via:'UPI',acc:'main',every:'1w',start:'2026-01-01',auto:false,skips:[]}]");
  run("planPay(db.plans[0],'2026-01-01','2026-01-01','main')");
  assert.equal(run("planState(db.plans[0],'2026-01-01').total"), 2000); assert.equal(run("planState(db.plans[0],'2026-01-01').paidTotal"), 500);
  run('db.plans=[];db.money=[]');
});

// ---- habits to avoid ----
const avoidItem = (o = {}) => ({ id: 'av', title: 'Fast food', icon: 'i:no_fastfood', color: '#f47c7c', type: 'check', repeat: 'daily', date: '2026-03-01', target: 1, unit: '', multi: '', days: [], times: 1, log: {}, sd: {}, subs: [], skips: [], pauses: [], avoid: true, ...o });
const withToday = (d, code) => { run(`__D=Date;Date=class extends __D{constructor(...a){if(a.length===0){super('${d}T12:00:00')}else super(...a)}static now(){return new __D('${d}T12:00:00').getTime()}}`); try { return run(code) } finally { run('Date=__D') } };

test('avoid habits: a day is on track until something is logged', () => {
  run(`db.items=[${JSON.stringify(avoidItem({ log: { '2026-03-04': 1 } }))}]`);
  const ok = d => withToday('2026-03-10', `done(db.items[0],'${d}')`);
  assert.equal(ok('2026-03-03'), true); assert.equal(ok('2026-03-04'), false);      // a slip
  assert.equal(ok('2026-03-10'), true);                                             // today counts while nothing is logged
  assert.equal(ok('2026-02-28'), false);                                            // before it started
  assert.equal(ok('2026-03-11'), false);                                            // not yet
  assert.equal(withToday('2026-03-10', 'streakOf(db.items[0]).n'), 6);              // clean since the slip: Mar 5 to Mar 10
  run(`db.items=[${JSON.stringify(avoidItem({ log: { '2026-03-10': 1 } }))}]`);
  assert.equal(withToday('2026-03-10', 'streakOf(db.items[0]).n'), 0);              // a slip today ends the streak straight away
  run('db.items=[]');
});

test('avoid habits: measurable and multiple-a-day habits allow up to the limit', () => {
  run(`db.items=[${JSON.stringify(avoidItem({ type: 'measure', target: 3, log: { '2026-03-02': 3, '2026-03-03': 4 } }))}]`);
  const ok = d => withToday('2026-03-10', `done(db.items[0],'${d}')`);
  assert.equal(ok('2026-03-02'), true); assert.equal(ok('2026-03-03'), false); assert.equal(ok('2026-03-05'), true);
  run(`db.items=[${JSON.stringify(avoidItem({ multi: '1', target: 2, log: { '2026-03-02': 2, '2026-03-03': 3 } }))}]`);
  assert.equal(ok('2026-03-02'), true); assert.equal(ok('2026-03-03'), false);
  run('db.items=[]');
});

test('avoid habits: weekly goal counts clean days and the habit stays out of the "done" count', () => {
  run(`db.items=[${JSON.stringify(avoidItem({ repeat: 'week', times: 5, log: { '2026-03-03': 1, '2026-03-05': 1 } }))}]`);   // week of Mon Mar 2
  assert.equal(withToday('2026-03-08', "count(db.items[0],'2026-03-08')"), 5);        // 7 days, 2 slips
  assert.equal(withToday('2026-03-08', 'streakOf(db.items[0]).n'), 1);                // the week met its goal
  run(`db.items=[${JSON.stringify(avoidItem())}, ${JSON.stringify(avoidItem({ id: 'b', avoid: false, title: 'Read' }))}]`);
  const h = JSON.parse(withToday('2026-03-10', 'JSON.stringify(habitsToday())'));
  assert.equal(h.total, 1);                                                          // only the ordinary habit
  run('db.items=[]');
});

test('cleanItem and sanitize keep avoid habits, but never for tasks', () => {
  const keep = o => JSON.parse(run(`JSON.stringify(sanitize({items:[${JSON.stringify(o)}]}).data.items[0])`));
  const a = keep(avoidItem({ cravings: { '2026-03-02': 2, bad: 3 } }));
  assert.equal(a.avoid, true); assert.deepEqual(a.cravings, { '2026-03-02': 2 });
  assert.equal(keep(avoidItem({ repeat: 'once' })).avoid, false);
  assert.equal(keep(avoidItem({ avoid: 'yes' })).avoid, false);
});

test('quit habits from the earlier version become avoid habits', () => {
  const q = { id: 'q1', title: 'Smoking', mode: 'free', start: '2026-03-01', slips: { '2026-03-05': 2 }, cravings: { '2026-03-06': 1 }, reason: 'Health', remind: '21:00' };
  const l = { id: 'q2', title: 'Sugar', mode: 'limit', limit: 3, unit: 'sweets', start: '2026-03-01', slips: {} };
  const items = JSON.parse(run(`JSON.stringify(sanitize({items:[],quits:${JSON.stringify([q, l, { title: '' }, null])}}).data.items)`));
  assert.equal(items.length, 2);
  const [s, g] = items;
  assert.equal(s.avoid, true); assert.equal(s.type, 'check'); assert.equal(s.repeat, 'daily'); assert.equal(s.date, '2026-03-01');
  assert.deepEqual(s.log, { '2026-03-05': 2 }); assert.deepEqual(s.cravings, { '2026-03-06': 1 }); assert.equal(s.notes, 'Health'); assert.equal(s.time, '21:00'); assert.equal(s.remind, '0');
  assert.equal(g.type, 'measure'); assert.equal(g.target, 3); assert.equal(g.unit, 'sweets');
  run("db.items=[];db.archive=[];db.quits=[{id:'q1',title:'X',mode:'free',start:'2026-03-01'}];repair()");      // loaded data is converted too
  assert.equal(run('db.items.length'), 1); assert.equal(run("'quits' in db"), false); run('db.items=[]');
});

test('upcoming: an avoid habit still gets its reminder while it is on track', () => {
  run(`db.snoozes=[];db.items=[${JSON.stringify(avoidItem({ time: '21:00', remind: '0' }))}]`);
  const n = JSON.parse(run("JSON.stringify(upcoming(new Date('2026-03-10T08:00:00')).slice(0,2).map(x=>[x.title,x.body,x.actionTypeId||null]))"));
  assert.equal(n.length, 2); assert.equal(n[0][1], 'Check in: how is it going?'); assert.equal(n[0][2], null);
  run('db.items=[]');
});

test('custom repeat: every N days follows the date, not the calendar month', () => {
  run("db.money=[];db.plans=[{id:'r',name:'Recharge',type:'out',amt:299,init:0,cat:'Bills',via:'UPI',acc:'main',every:'90d',start:'2026-09-18',auto:false,skips:[]}]");
  assert.deepEqual(JSON.parse(run("JSON.stringify(planDates(db.plans[0],'2027-03-31'))")), ['2026-09-18', '2026-12-17', '2027-03-17']);   // 90 days, not "3 months" (Dec 18)
  assert.equal(run("freqText('90d')"), 'Every 90 days'); assert.equal(run("freqText('1m')"), 'Monthly');
  assert.equal(run("sanitize({items:[],plans:[{id:'r',name:'Recharge',type:'out',amt:299,every:'90d',start:'2026-09-18'}]}).data.plans.length"), 1);
  assert.equal(run("sanitize({items:[],plans:[{id:'r',name:'x',type:'out',amt:299,every:'1000d',start:'2026-09-18'}]}).data.plans.length"), 0);
  run('db.plans=[]');
});

test('streak wording is singular for one', () => {
  assert.equal(run("unitName({n:1,unit:'days'})"), 'day');
  assert.equal(run("unitName({n:1,unit:'weeks'})"), 'week');
  assert.equal(run("unitName({n:2,unit:'days'})"), 'days');
  assert.equal(run("unitName({n:0,unit:'days'})"), 'days');
});

test('Settings: new options survive sanitize and bad values fall back', () => {
  const o = JSON.parse(run(`JSON.stringify(sanitize({items:[],mweeks:5,startTab:'Plan',startSub:'Tick',remindDefault:'30',planSide:false,todayAvoid:false,cheer:false}).data)`));
  assert.deepEqual([o.mweeks, o.startTab, o.startSub, o.remindDefault, o.planSide, o.todayAvoid, o.cheer], [5, 'Plan', 'Tick', '30', false, false, false]);
  const b = JSON.parse(run(`JSON.stringify(sanitize({items:[],mweeks:9,startTab:'x',remindDefault:'7'}).data)`));
  assert.deepEqual([b.mweeks, b.startTab, b.remindDefault, b.planSide], [7, 'Habits', '', true]);
});

test('every script in www parses (a syntax slip would leave a blank app)', () => {
  const fs = require('fs'), path = require('path'), vm = require('node:vm'), dir = path.join(__dirname, '..', 'www');
  for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.js'))) new vm.Script(fs.readFileSync(path.join(dir, f), 'utf8'), { filename: f });
});
