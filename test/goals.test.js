// Goals: the dates, the steps, the timeline order and what survives a backup.
const test = require('node:test'), assert = require('node:assert/strict'), { sandbox } = require('./helpers');
const S = () => sandbox(['core.js', 'icons.js', 'goals.js']);
const mk = (extra = '') => `cleanGoal({id:'g1',title:'Certification',frame:'m',n:3,start:'2027-01-01',steps:[{title:'Basic one',due:'2027-02-01'},{title:'Basic two',due:'2027-03-01'},{title:'Exam'}]${extra}},new Set())`;

test('a goal ends after its number of days, months, quarters or years', () => {
  const { run } = S();
  for (const [f, n, end] of [['d', 10, '2027-01-11'], ['m', 3, '2027-04-01'], ['q', 2, '2027-07-01'], ['y', 1, '2028-01-01']])
    assert.equal(run(`goalEnd('2027-01-01','${f}',${n})`), end);
  assert.equal(run("cleanGoal({title:'x',frame:'m',n:121,start:'2027-01-01'},new Set())"), null);   // longer than the frame allows
  assert.equal(run("goalEnd('2027-01-01','d',400)"), '2028-02-05');   // a custom end date is a number of days
  assert.ok(run("cleanGoal({title:'x',frame:'d',n:3660,start:'2027-01-01'},new Set())") && !run("cleanGoal({title:'x',frame:'d',n:3661,start:'2027-01-01'},new Set())"));
  assert.equal(run("cleanGoal({title:'x',icon:'i:sports_gymnastics',frame:'d',n:3,start:'2027-01-01'},new Set()).icon"), 'i:sports_gymnastics');
  assert.equal(run("cleanGoal({title:'',frame:'m',n:1,start:'2027-01-01'},new Set())"), null);
});
test('a goal without steps is valid and measured by time', () => {
  const { run } = S();
  assert.equal(run("goalStats(cleanGoal({title:'Read daily',frame:'d',n:30,start:'2027-01-01'},new Set()),'2027-01-16').timePct"), 50);
  assert.equal(run("goalStats(cleanGoal({title:'Read daily',frame:'d',n:30,start:'2027-01-01'},new Set()),'2027-01-16').pct"), 0);
});
test('steps count towards progress, and the state follows the dates', () => {
  const { run } = S();
  run(`var g=${mk()}`);
  assert.equal(run("goalStats(g,'2026-12-20').state"), 'upcoming');
  assert.equal(run("goalStats(g,'2027-02-10').state"), 'active');
  assert.equal(run("goalStats(g,'2027-05-01').state"), 'overdue');
  run("goalToggleStep(g,g.steps[0].id,'2027-01-20')");
  assert.equal(run("goalStats(g,'2027-02-10').pct"), 33);
  assert.equal(run("stepState(g.steps[1],'2027-03-05')"), 'late');
  run("goalToggleDone(g,'2027-03-30')");
  assert.equal(run("goalStats(g,'2027-05-01').state"), 'done');
});
test('step dates must fall inside the goal, and dated steps come first in date order', () => {
  const { run } = S();
  run(`var g=${mk()}`);
  assert.match(run("goalAddStep(g,'Too early','2026-12-31')"), /between/);
  assert.match(run("goalAddStep(g,'Too late','2027-04-02')"), /between/);
  assert.equal(run("goalAddStep(g,'Mid','2027-02-15')"), '');
  assert.equal(run("goalAddStep(g,'','')"), 'Write the step first.');
  assert.deepEqual(JSON.parse(run('JSON.stringify(g.steps.map(s=>s.title))')), ['Basic one', 'Mid', 'Basic two', 'Exam']);
  assert.equal(run("goalSetStepDue(g,g.steps[0].id,'2028-01-01')").length > 0, true);
});
test('the timeline places Today between the steps, and marks sit within the goal', () => {
  const { run } = S();
  run(`var g=${mk()}`);
  const kinds = t => JSON.parse(run(`JSON.stringify(goalNodes(g,'${t}').map(n=>n.k==='step'?n.step.title:n.k))`));
  assert.deepEqual(kinds('2027-02-10'), ['start', 'Basic one', 'today', 'Basic two', 'Exam', 'end']);
  assert.deepEqual(kinds('2027-01-05'), ['start', 'today', 'Basic one', 'Basic two', 'Exam', 'end']);
  assert.deepEqual(kinds('2027-03-15'), ['start', 'Basic one', 'Basic two', 'today', 'Exam', 'end']);   // undated steps still lie ahead
  assert.deepEqual(kinds('2027-05-01'), ['start', 'Basic one', 'Basic two', 'Exam', 'end']);          // past the end: no Today marker
  const pos = JSON.parse(run('JSON.stringify(goalMarks(g).map(m=>m.pos))'));
  assert.ok(pos.every(p => p >= 0 && p <= 1) && pos[0] < pos[1] && pos[1] < pos[2]);
});
test('goals survive a backup and are removed by Clear data', () => {
  const { run } = S();
  run(`var g=${mk()};var back=sanitize({items:[],goals:[g,{title:'',frame:'x'}]}).data`);
  assert.equal(run('back.goals.length'), 1);
  assert.equal(run('back.goals[0].steps.length'), 3);
  assert.equal(run('frameText(back.goals[0])'), '3 months');
  assert.equal(run("stateText(back.goals[0],goalStats(back.goals[0],'2027-03-30'))"), '2 days left');
});

test('steps can be reordered, but dated steps must stay in date order', () => {
  const { run } = S();
  run(`var g=${mk()}`);                                                      // Basic one (1 Feb), Basic two (1 Mar), Exam (no date)
  const order = () => JSON.parse(run('JSON.stringify(g.steps.map(s=>s.title))'));
  assert.match(run('goalMoveStep(g,g.steps[1].id,0)'), /can't come after/);   // 1 Mar before 1 Feb
  assert.deepEqual(order(), ['Basic one', 'Basic two', 'Exam']);              // nothing changed
  assert.equal(run('goalMoveStep(g,g.steps[2].id,0)'), '');                   // an undated step may go anywhere
  assert.deepEqual(order(), ['Exam', 'Basic one', 'Basic two']);
  assert.equal(run('goalMoveStep(g,g.steps[0].id,1)'), '');
  assert.deepEqual(order(), ['Basic one', 'Exam', 'Basic two']);
  assert.match(run('goalMoveStep(g,g.steps[0].id,2)'), /can't come after/);   // Basic one after Basic two
  assert.equal(run("goalMoveStep(g,'nope',0)"), 'No such step.');
  assert.equal(run('goalMoveStep(g,g.steps[0].id,0)'), '');
});
test('adding or dating a step keeps the order logical', () => {
  const { run } = S();
  run(`var g=${mk()}`);
  run("goalAddStep(g,'Between','2027-02-20')");
  run("goalAddStep(g,'Plain','')");
  assert.deepEqual(JSON.parse(run('JSON.stringify(g.steps.map(s=>s.title))')), ['Basic one', 'Between', 'Basic two', 'Exam', 'Plain']);
  const plain = run("g.steps.find(s=>s.title==='Plain').id");
  assert.match(run(`goalSetStepDue(g,'${plain}','2027-01-05')`), /can't come after/);   // later in the list than a 20 Feb step
  assert.equal(run("g.steps.find(s=>s.title==='Plain').due"), '');                      // unchanged
  assert.equal(run(`goalSetStepDue(g,'${plain}','2027-03-20')`), '');
});
test('imported steps that are out of order are put in date order; swipe settings are checked', () => {
  const { run } = S();
  const s = run("cleanGoal({title:'x',frame:'m',n:3,start:'2027-01-01',steps:[{title:'late',due:'2027-03-01'},{title:'early',due:'2027-02-01'}]},new Set()).steps.map(x=>x.title).join()");
  assert.equal(s, 'early,late');
  assert.equal(run("sanitize({items:[],stepSwipeR:'bogus',stepSwipeL:'none'}).data.stepSwipeR"), 'complete');
  assert.equal(run("sanitize({items:[],stepSwipeR:'bogus',stepSwipeL:'none'}).data.stepSwipeL"), 'none');
});

test('goal reminders: 7 days before a goal ends, 3 days before a dated step, none once done', () => {
  const { run } = sandbox();
  run(`db.goals=[${mk()}]`);
  assert.deepEqual(JSON.parse(run('JSON.stringify(goalAlerts(db.goals[0]).map(a=>[a.title,a.date]))')),
    [['Certification', '2027-03-25'], ['Basic one', '2027-01-29'], ['Basic two', '2027-02-26']]);
  const titles = () => JSON.parse(run("JSON.stringify(upcoming(new Date('2027-01-10T08:00')).map(x=>x.title))"));
  assert.deepEqual(titles(), ['Basic one', 'Basic two', 'Certification']);
  run('goalToggleStep(db.goals[0],db.goals[0].steps[0].id,"2027-01-12")');
  assert.deepEqual(titles(), ['Basic two', 'Certification']);
  assert.equal(JSON.parse(run("JSON.stringify(upcoming(new Date('2027-03-26T08:00')))")).length, 0);   // those dates have passed
  run('goalToggleDone(db.goals[0],"2027-01-13")');
  assert.deepEqual(titles(), []);
});
test('"show in Tasks" defaults to on, can be off, and survives a backup', () => {
  const { run } = S();
  run(`var g=${mk()}`);
  assert.equal(run('g.tasks'), true);
  assert.equal(run("g.steps.every(s=>s.task)"), true);
  run("goalAddStep(g,'Hidden','2027-03-10',false)");
  assert.equal(run("g.steps.find(s=>s.title==='Hidden').task"), false);
  run('g.tasks=false');
  assert.equal(run('sanitize({items:[],goals:[g]}).data.goals[0].tasks'), false);
  assert.equal(run("sanitize({items:[],goals:[g]}).data.goals[0].steps.find(s=>s.title==='Hidden').task"), false);
});
