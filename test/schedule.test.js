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
