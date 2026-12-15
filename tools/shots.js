// Screenshots of the main screens at phone size with seeded data. Usage: node tools/shots.js outDir [dark|light]
const fs = require('fs'), path = require('path'), cp = require('child_process'), os = require('os');
const www = path.join(__dirname, '..', 'www'), out = path.resolve(process.argv[2] || 'shots'), theme = process.argv[3] || 'dark';
const CHROME = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(fs.existsSync);
fs.mkdirSync(out, { recursive: true });
const seedSrc = fs.readFileSync(path.join(__dirname, 'snapshot.js'), 'utf8').match(/const seed = `([\s\S]*?)`;\nconst snap/)[1];
const html = fs.readFileSync(path.join(www, 'index.html'), 'utf8').replace(/<meta http-equiv="Content-Security-Policy"[^>]*>/, '');
const scenes = {
  habits_today: "tab='Habits';sub='Today';render()", habits_folded: "tab='Habits';sub='Weekly';db.items.forEach(i=>i.fold=true);render()", habits_measure: "tab='Habits';sub='Measure';render()", habits_tick: "tab='Habits';sub='Tick';render()", habits_weekly: "tab='Habits';sub='Weekly';render()",
  plan: "tab='Plan';render()", tasks: "tab='Tasks';view='Timeline';render()", tasks_all: "tab='Tasks';view='All tasks';render()",
  form_task: "tab='Tasks';render();open(null)", form_habit: "tab='Habits';render();open(null)", settings: "render();$('#set').showModal();enhance()",
  onboarding: "db.items=[];db.onboarded=false;render();firstRun()", empty: "db.items=[];render()",
  stats: "tab='Habits';sub='Measure';render();document.querySelector('[data-x=menu]').click();document.querySelector('#pop [data-x=stats]').click()", plan_next: "tab='Plan';sel=add(today(),1);render()",
  themes: "render();themesSheet()",
  edit_habit: "tab='Habits';render();open(db.items.find(x=>x.id==='h1'))",
  subtasks: "tab='Tasks';render();open(db.items.find(x=>x.id==='t1'));document.querySelector('.sublist').scrollIntoView({block:'center'})",
  task_menu: "tab='Tasks';view='Timeline';db.items.find(x=>x.id==='t3').date=add(today(),1);db.items.find(x=>x.id==='t3').notes='Bring the charger';render();document.querySelector('[data-id=t3][data-x=menu]').click()",
  moveback: "tab='Tasks';view='Timeline';render();backSheet(Object.assign(db.items.find(x=>x.id==='t3'),{date:add(today(),1)}))",
  swipe_mid: "tab='Tasks';view='Timeline';render();const w=document.querySelector('.swipe');w.dataset.dir='right';w.classList.add('ready');w.querySelector('.tcard').style.transform='translateX(130px)';const w2=document.querySelectorAll('.swipe')[1];w2.dataset.dir='left';w2.querySelector('.tcard').style.transform='translateX(-70px)'",
  menu: "tab='Habits';sub='Measure';render();document.querySelector('[data-x=menu]').click()", icons: "render();open(null);picker();$('#icons').showModal()",
};
const only = process.argv[4];
for (const [name, code] of Object.entries(scenes)) {
  if (only && name !== only) continue;
  const page = html.replace('<script src="', seedSrc.replace(/^/, '') + '<script src="').replace('</body>',
    `<style>*{animation:none!important;transition:none!important}</style><script>try{db.theme='${theme}';${code}}catch(e){document.body.insertAdjacentHTML('afterbegin','<pre style="color:red">'+e+'</pre>')}</script></body>`);
  const tmp = path.join(www, `_shot_${name}.html`), wrap = path.join(www, `_wrap_${name}.html`); fs.writeFileSync(tmp, page);
  fs.writeFileSync(wrap, `<!doctype html><body style="margin:0;background:#555"><iframe src="_shot_${name}.html" style="width:412px;height:915px;border:0;display:block"></iframe></body>`);
  try {
    cp.spawnSync(CHROME, ['--headless=new', '--disable-gpu', '--no-sandbox', '--hide-scrollbars', '--user-data-dir=' + path.join(os.tmpdir(), 'dt-shot-' + Date.now()), '--window-size=520,915', '--force-device-scale-factor=1', '--virtual-time-budget=2500',
      '--screenshot=' + path.join(out, `${name}_${theme}.png`), 'file:///' + wrap.split(path.sep).join('/')], { encoding: 'utf8' });
  } finally { fs.rmSync(tmp, { force: true }); fs.rmSync(wrap, { force: true }) }
}
console.log('done', out);
