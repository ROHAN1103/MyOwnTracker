// Renders every view/dialog in headless Chrome from seeded data and writes the HTML to a JSON file.
// Usage: node tools/snapshot.js out.json   (use it to diff behaviour before/after a refactor)
const fs = require('fs'), path = require('path'), cp = require('child_process');
const www = process.env.WWW || path.join(__dirname, '..', 'www'), out = process.argv[2] || 'snapshot.json';
const CHROME = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(fs.existsSync);
const html = fs.readFileSync(path.join(www, 'index.html'), 'utf8');
const seed = `<script>(()=>{const D=Date;globalThis.Date=class extends D{constructor(...a){if(a.length===0){super();this.setHours(12,0,0,0)}else super(...a)}static now(){return new D().setHours(12,0,0,0)}};const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'),ad=n=>{const d=new Date();d.setDate(d.getDate()+n);return iso(d)};
const log={};for(let n=0;n<30;n+=1)if(n%3!==2)log[ad(-n)]=1+(n%4);
const base={start:ad(-60),wake:'07:00',sleep:'22:30',anchors:{},week:0,items:[
{id:'h1',title:'Run',icon:'i:star',color:'#f47c7c',type:'measure',repeat:'daily',date:ad(-40),target:3,unit:'km',log,sd:{},days:[],subs:[],cat:'Fitness'},
{id:'h2',title:'Read',icon:'📘',color:'#9B9B9B',type:'check',repeat:'daily',date:ad(-40),target:1,log,sd:{},days:[],subs:[]},
{id:'h3',title:'Water',icon:'💧',color:'#78b0ff',type:'check',multi:'1',repeat:'daily',date:ad(-20),target:4,log,sd:{},days:[],subs:[]},
{id:'h4',title:'Gym',icon:'🏋️',color:'#78d8a0',type:'check',repeat:'week',times:3,date:ad(-30),target:1,log,sd:{},days:[],subs:[]},
{id:'h5',title:'Walk',icon:'🏃',color:'#a18cff',type:'check',repeat:'days',days:[0,2,4],date:ad(-30),target:1,log,sd:{},days2:1,subs:[]},
{id:'t1',title:'Call mum',icon:'i:star',color:'#9B9B9B',type:'check',repeat:'once',date:ad(0),time:'09:30',dur:'30',priority:'3',target:1,log:{},sd:{},days:[],subs:['a','b'],notes:'hi'},
{id:'t2',title:'Write report',icon:'⭐',color:'#d28aff',type:'check',repeat:'once',date:ad(0),time:'14:00',dur:'90',remind:'5',target:1,log:{},sd:{},days:[],subs:[],list:'Work',slot:true},
{id:'t3',title:'Buy milk',icon:'⭐',color:'#9B9B9B',type:'check',repeat:'once',date:ad(1),target:1,log:{},sd:{},days:[],subs:[],priority:'1'},
{id:'t4',title:'Done thing',icon:'⭐',color:'#9B9B9B',type:'check',repeat:'once',date:ad(0),target:1,log:{[ad(0)]:1},sd:{},days:[],subs:[],note:false}]};
localStorage.setItem('daytrack',JSON.stringify(base))})()</script>`;
const snap = `<pre id="__out"></pre><script>(async()=>{const R={},errs=[],put=(k,v)=>R[k]=v,_e=(window.onerror=m=>errs.push(String(m)),window.onunhandledrejection=e=>errs.push('rej:'+(e.reason&&e.reason.stack||e.reason))),main=()=>$('#main').innerHTML;
try{
for(const [t,s,v] of [['Habits','Measure'],['Habits','Tick'],['Habits','Weekly'],['Plan'],['Tasks',null,'Timeline'],['Tasks',null,'All tasks']]){tab=t;if(s)sub=s;if(v)view=v;render();put(t+'|'+s+'|'+v,$('#nav').innerHTML+main())}
tab='Habits';sub='Measure';cat='Fitness';render();put('catfilter',main());cat='';
sel=db.items[5].date;tab='Plan';render();put('plan-sel',main());
db.items[5].dur='';db.items[5].time='';render();put('plan-nodur',main());
db.items[5].time='09:30';db.items[5].dur='30';db.sleep='00:30';render();put('plan-overnight',main());db.sleep='22:30';
tab='Tasks';view='Timeline';q='milk';render();put('search',main());q='';
tab='Habits';render();open(null);put('dlg-newhabit',$('#dlg').outerHTML);
for(const st of [1,2]){step=st;steps();put('dlg-wiz'+st,$('#dlg').outerHTML)}
tab='Tasks';render();open(null);put('dlg-newtask',$('#dlg').outerHTML);
open(db.items[5]);put('dlg-edit-task',$('#dlg').outerHTML);open(db.items[0]);put('dlg-edit-habit',$('#dlg').outerHTML);
tab='Plan';render();slot('11:00');put('dlg-slot',$('#dlg').outerHTML);
document.querySelector('.pick')&&choose(document.querySelector('[name=repeat]'));put('opt-select',$('#opt').innerHTML);
choose(F().date);put('opt-date',$('#opt').innerHTML.replace(/data-v="[^"]*"/g,''));
picker();put('icons',$('#icons').innerHTML);
put('settings',$('#set').innerHTML);put('title',$('#title').textContent);
put('theme',document.documentElement.dataset.theme||'');
}catch(e){put('ERROR',String(e&&e.stack||e))}
try{
const clk=q=>{const e=document.querySelector(q);if(!e)throw new Error('no '+q);e.click()},t=today();
tab='Habits';sub='Tick';render();clk('[data-a=tick][data-id=h2][data-d="'+t+'"]');put('click-tick',main());
clk('[data-a=minus][data-id=h3]');put('click-minus',main());
sub='Measure';render();clk('[data-x=menu][data-id=h1]');put('menu',$('#pop').innerHTML);clk('#pop [data-x=close]');
sub='Measure';render();clk('[data-a=set][data-id=h1][data-d="'+t+'"]');put('logsheet',$('#pop').innerHTML);
clk('#pop [data-x=plus][data-v="5"]');clk('#pop [data-x=log]');put('after-log',main());
clk('[data-a=reset][data-id=h1]');put('after-reset',main());
sub='Weekly';render();clk('[data-x=menu][data-id=h5]');clk('#pop [data-x=archive]');tab='Habits';sub='Weekly';render();put('after-archive',main()+JSON.stringify(db.archive.map(x=>x.id)));
clk('[data-a=settings]');clk('[data-x=archived]');put('archived',$('#pop').innerHTML);clk('#pop [data-x=restore]');put('after-restore',JSON.stringify(db.items.map(x=>x.id)));
clk('[data-x=themes]');put('themes-sheet',$('#pop').querySelectorAll('.tsw').length+'|sel='+$('#pop .tsw.sel').dataset.v);clk('[data-x=settheme][data-v=black]');const rd=document.documentElement.dataset;put('theme-black',rd.theme+'|'+rd.mode+'|'+db.theme+'|'+localStorage.getItem('daytrack.theme')+'|selNow='+$('#pop .tsw.sel').dataset.v+'|label='+$('#themeval').textContent);clk('[data-x=settheme][data-v=white]');put('theme-white',rd.theme+'|'+rd.mode+'|'+getComputedStyle(document.body).backgroundColor);clk('[data-x=settheme][data-v=system]');put('theme-system',rd.theme+'|'+rd.mode+'|'+db.theme);$('#pop').close();db.theme='system';
const wk=$('#week');wk.value='6';wk.dispatchEvent(new Event('change',{bubbles:true}));put('week-sun',db.week+'|'+$('#main').innerHTML.length);db.week=0;
tab='Habits';open(null);F().title.value='Zed';$('#form').requestSubmit();put('submit-habit',JSON.stringify(db.items.slice(-1).map(x=>({...x,id:'N'}))));
put('pre-slot',db.items.length+'|'+JSON.stringify(db.items.map(x=>x.id)));tab='Plan';sel=t;render();slot('16:00');put('slot-color',F().color.value);F().title.value='Slotty';F().what.value='note';$('#form').requestSubmit();render();put('submit-slot',main()+JSON.stringify(db.items.slice(-1).map(x=>({...x,id:'N'}))));
tab='Tasks';view='Timeline';render();clk('[data-a=move][data-v="'+t+'"]');put('after-move',main());
goBack();put('goback',tab+sub);
}catch(e){put('ERROR2',String(e&&e.stack||e))}
try{
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),clk2=q=>{const e=document.querySelector(q);if(!e)throw new Error('no '+q);e.click()};
document.querySelectorAll('dialog[open]').forEach(d=>d.close());const _ask=ask;let an=0;ask=(...a)=>{const k=++an;return _ask(...a).then(v=>{put('askres'+k,v);return v})};
tab='Habits';sub='Weekly';render();
clk2('[data-x=menu][data-id=h4]');clk2('#pop [data-x=delete]');
put('ask-open',$('#ask').open+'|'+$('#ask').textContent);
clk2('#ask button[value="0"]');await sleep(300);
put('ask-cancel','kept='+db.items.some(x=>x.id==='h4')+' askOpen='+$('#ask').open+' menuOpen='+$('#pop').open);
clk2('#pop [data-x=delete]');put('dbg1',$('#ask').open+'|'+$('#ask').textContent);clk2('#ask button[value="1"]');put('dbg2',$('#ask').open+'|'+$('#ask').returnValue);await sleep(300);await sleep(400);put('dbg3',an+'|'+db.items.length+'|'+$('#pop').open);
put('dbg4',JSON.stringify(db.items.map(x=>x.id))+'|'+JSON.stringify([...document.querySelectorAll('.toast')].map(t=>t.outerHTML)));put('deleted','gone='+!db.items.some(x=>x.id==='h4')+' undoToast='+!!document.querySelector('.toast.act button')+' cardGone='+!document.querySelector('[data-id=h4]'));
document.querySelector('.toast.act button').click();
put('undone','back='+db.items.some(x=>x.id==='h4')+' toast='+!!document.querySelector('.toast')+' card='+!!document.querySelector('[data-id=h4]'));
clk2('[data-x=menu][data-id=h3]');clk2('#pop [data-x=archive]');put('archived','inArchive='+db.archive.some(x=>x.id==='h3'));document.querySelector('.toast.act button').click();put('archive-undo','inItems='+db.items.some(x=>x.id==='h3')+' inArchive='+db.archive.some(x=>x.id==='h3'));
tab='Tasks';view='Timeline';render();const before=JSON.stringify(db.items.map(x=>x.date));clk2('[data-a=move][data-v="'+add(today(),1)+'"]');const mid=JSON.stringify(db.items.map(x=>x.date));document.querySelector('.toast.act button').click();
put('move-undo','changed='+(before!==mid)+' restored='+(JSON.stringify(db.items.map(x=>x.date))===before));
open(null);await sleep(100);F().title.value='Q';goBack();put('discard-ask',$('#ask').open+'|'+$('#dlg').open);clk2('#ask button[value="0"]');await sleep(300);put('discard-cancel','dlgOpen='+$('#dlg').open);
goBack();clk2('#ask button[value="1"]');await sleep(300);put('discard-ok','dlgOpen='+$('#dlg').open);
}catch(e){put('ERROR3',String(e&&e.stack||e))}
try{
const clk=q=>{const e=document.querySelector(q);if(!e)throw new Error('no '+q);e.click()};document.querySelectorAll('dialog[open]').forEach(d=>d.close());tab='Habits';sub='Measure';render();
clk('[data-x=menu][data-id=h1]');put('menu-has-stats',/data-x="stats"/.test($('#pop').innerHTML));
clk('#pop [data-x=stats]');put('stats-h1',$('#pop').textContent+'|bars='+$('#pop').querySelectorAll('.bars span').length);
$('#pop').close();sub='Tick';render();clk('[data-x=menu][data-id=h2]');clk('#pop [data-x=stats]');put('stats-h2',$('#pop').textContent);
$('#pop').close();sub='Weekly';render();clk('[data-x=menu][data-id=h4]');clk('#pop [data-x=stats]');put('stats-h4-weekly',$('#pop').textContent);
$('#pop').close()
}catch(e){put('ERROR4',String(e&&e.message||e))}
try{
const c3=q=>{const e=document.querySelector(q);if(!e)throw new Error('no '+q);e.click()},sl=ms=>new Promise(r=>setTimeout(r,ms)),it=id=>db.items.find(x=>x.id===id);
document.querySelectorAll('dialog[open]').forEach(d=>d.close());
tab='Habits';sub='Weekly';render();c3('[data-x=menu][data-id=h2]');put('menu-items',[...$('#pop').querySelectorAll('button')].map(b=>b.dataset.x).join(','));
c3('#pop [data-x=skip]');put('skipped','saved='+((it('h2').skips||[]).join()===today())+'|shown='+/skipped today/.test($('#main').innerHTML)+'|undo='+!!document.querySelector('.toast.act'));
document.querySelector('.toast.act button').click();put('skip-undo',(it('h2').skips||[]).length);
c3('[data-x=menu][data-id=h2]');c3('#pop [data-x=pause]');put('pause-sheet',$('#pop').textContent);c3('#pop [data-x=pausefor][data-v="7"]');
const card=()=>$('#main').innerHTML.split('class="card').filter(x=>x.includes('data-id="h2"'))[0]||'';
put('paused',/paused until/.test($('#main').innerHTML)+'|'+/^ paused/.test(card())+'|skipCells='+(card().match(/ skip"/g)||[]).length);
c3('[data-x=menu][data-id=h2]');put('menu-resume',/data-x="resume"/.test($('#pop').innerHTML));c3('#pop [data-x=resume]');put('resumed',!/paused/.test($('#main').innerHTML));
tab='Habits';open(null);put('habit-form-recur',F().recur.closest('label').style.display+'|'+F().repeat.closest('label').style.display);$('#dlg').close();
tab='Tasks';view='Timeline';render();open(null);const f=F();
put('task-form-recur','recur='+f.recur.closest('label').style.display+'|rep='+f.repeat.closest('label').style.display+'|from.hidden='+f.recurfrom.closest('label').hidden);
f.title.value='Water plants';f.date.value=today();f.recur.value='1w';f.recur.dispatchEvent(new Event('change',{bubbles:true}));put('from-visible',!f.recurfrom.closest('label').hidden);
$('#form').requestSubmit();await sl(50);const w=db.items.find(x=>x.title==='Water plants');w.id='rt1';render();
put('recur-saved',w.recur+'|'+w.repeat+'|dateOk='+(w.date===today())+'|label='+/↻ Every week/.test($('#main').innerHTML));
c3('[data-a=tick][data-id="rt1"]');put('recur-done','date+7='+(it('rt1').date===add(today(),7))+'|undo='+!!document.querySelector('.toast.act')+'|log='+JSON.stringify(it('rt1').log));
document.querySelector('.toast.act button').click();put('recur-undo','date='+(it('rt1').date===today())+'|logged='+(it('rt1').log[today()]||0));
await onNotification('snooze',{id:'h2',d:today()});put('snoozed',db.snoozes.length+'|'+db.snoozes[0].id+'|inFuture='+(db.snoozes[0].at>Date.now()));
await onNotification('done',{id:'rt1',d:today()});put('notif-done','date+7='+(it('rt1').date===add(today(),7)));
await onNotification('tap',{id:'h2',d:add(today(),1)});put('notif-tap',tab+'|'+sel);
}catch(e){put('ERROR5',String(e&&e.stack||e))}
try{
const c6=q=>{const e=document.querySelector(q);if(!e)throw new Error('no '+q);e.click()},sl=ms=>new Promise(r=>setTimeout(r,ms));
document.querySelectorAll('dialog[open]').forEach(d=>d.close());
const keep=db.items;
// first run: onboarding sheet, add three, never shown again
db.items=[];db.archive=[];db.onboarded=false;tab='Habits';sub='Measure';render();firstRun();
put('onboard-open',$('#pop').open+'|boxes='+$('#pop').querySelectorAll('[name=tpl]').length+'|flag='+db.onboarded);
c6('#pop [data-x=addtemplates]');put('onboard-none-picked','items='+db.items.length+'|stillOpen='+$('#pop').open);
[...$('#pop').querySelectorAll('[name=tpl]')].slice(0,3).forEach(x=>x.checked=true);c6('#pop [data-x=addtemplates]');
put('onboard-added','items='+db.items.length+'|'+db.items.map(x=>x.title+':'+x.repeat+':'+x.type).join()+'|undoToast='+!!document.querySelector('.toast.act'));
document.querySelector('.toast.act button').click();put('onboard-undo',db.items.length);
$('#pop').close();firstRun();put('onboard-once',$('#pop').open);
// empty-state buttons
render();put('empty-state',/data-x="templates"/.test($('#main').innerHTML));
// celebration: finish the last pending habit of the day, once
const t=today(),mk=(id,log)=>({id,title:id,icon:'i:star',color:'#9B9B9B',type:'check',repeat:'daily',date:add(t,-3),target:1,log,sd:{},days:[],subs:[],cat:''});
db.items=[mk('c1',{[t]:1}),mk('c2',{})];db.celebrated='';render();
put('aria',/aria-pressed="true"/.test($('#main').innerHTML)+'|'+/aria-pressed="false"/.test($('#main').innerHTML)+'|tablist='+/role="tablist"/.test($('#main').innerHTML)+'|current='+/aria-current="page"/.test($('#nav').innerHTML));
sub='Weekly';render();put('cell-label',(document.querySelector('#main [data-a=tick][aria-label]')||{}).getAttribute('aria-label'));
document.querySelectorAll('.toast').forEach(x=>x.remove());
c6('[data-a=tick][data-id=c2][data-d="'+t+'"]');put('celebrate-1',(document.querySelector('.toast')||{}).textContent+'|flag='+(db.celebrated===t));
document.querySelectorAll('.toast').forEach(x=>x.remove());
c6('[data-a=tick][data-id=c2][data-d="'+t+'"]');c6('[data-a=tick][data-id=c2][data-d="'+t+'"]');put('celebrate-2-none',(document.querySelector('.toast')||{}).textContent||'no toast');
db.items=keep;
}catch(e){put('ERROR6',String(e&&e.stack||e))}
try{
const c7=q=>{const e=document.querySelector(q);if(!e)throw new Error('no '+q);e.click()},sl=ms=>new Promise(r=>setTimeout(r,ms)),vis=q=>{const e=document.querySelector(q);return e?!e.hidden&&getComputedStyle(e).display!=='none':'missing'};
document.querySelectorAll('dialog[open]').forEach(d=>d.close());
const keep=db.items,t=today();db.items=[];db.onboarded=true;tab='Habits';sub='Measure';sel=t;render();put('sel-before-habit',sel);
// W1 new yes/no habit through the wizard
open(null);F().title.value='Wiz1';c7('[data-w=next]');c7('[data-w=next]');put('W1-footer','ok='+vis('#ok')+' next='+vis('#dlg [data-w=next]')+' cancel='+vis('#dlg [data-a=close]')+' del='+vis('#del'));
c7('#ok');await sl(50);const w1=db.items.find(x=>x.title==='Wiz1');put('W1-saved',w1?[w1.type,w1.repeat,w1.target,'startsToday='+(w1.date===t),w1.date,db.start].join('|'):'NOT SAVED');
sel=add(t,5);open(null);F().title.value='WizFuture';c7('[data-w=next]');c7('[data-w=next]');c7('#ok');await sl(50);put('W1b-start-when-plan-on-other-day',(db.items.find(x=>x.title==='WizFuture')||{}).date+' (today='+t+', plan day='+sel+')');sel=t;
// W2 measurable habit
open(null);F().title.value='Wiz2';c7('[data-w=next]');c7('[data-t7=measure]');F().target.value='5';F().unit.value='km';c7('[data-w=next]');c7('#ok');await sl(50);
const w2=db.items.find(x=>x.title==='Wiz2');put('W2-saved',w2?[w2.type,w2.repeat,w2.target,w2.unit].join('|'):'NOT SAVED');
// W3 editing a habit: what does the dialog show?
sub='Measure';render();open(w1);put('W3-edit-habit','class='+dlg.className+'|title='+$('#ft').textContent+'|ok='+vis('#ok')+'|next='+vis('#dlg [data-w=next]')+'|del='+vis('#del')+'|name='+F().title.value);
put('W3b-edit-parts','goal='+!!$('#goal').children.length+'|pw='+vis('#pw')+'|repSelect='+vis('[name=repeat]')+'|typeSelect='+vis('[name=type]')+'|cancel='+vis('#dlg [data-a=close]')+'|del='+vis('#del')+'|date='+vis('[name=date]'));F().title.value='Wiz1 renamed';c7('#ok');await sl(50);put('W4-edit-saved',w1.title+'|sameIdCount='+(db.items.filter(x=>x.id===w1.id).length)+'|count='+db.items.length+'|logKept='+JSON.stringify(w1.log));
// W5 weekday habit with none picked -> blocked
open(null);F().title.value='Wiz5';c7('[data-w=next]');c7('[data-g=days]');document.querySelectorAll('[name=wd]').forEach(x=>x.checked=false);c7('[data-w=next]');c7('#ok');await sl(50);
put('W5-nodays',(db.items.some(x=>x.title==='Wiz5')?'saved(!)':'blocked')+'|toast='+(document.querySelector('.toast')||{}).textContent);
$('#dlg').close();
// W6 task edit
tab='Tasks';render();const tk=Object.assign({id:'tk1',title:'Task one',icon:'i:star',color:'#9B9B9B',type:'check',repeat:'once',date:t,target:1,log:{},sd:{},days:[],subs:[],cat:''});db.items.push(tk);render();
open(tk);put('W6-edit-task','class='+dlg.className+'|ok='+vis('#ok')+'|del='+vis('#del')+'|recur='+vis('[name=recur]')+'|repLabel='+F().repeat.closest('label').style.display);
F().title.value='Task renamed';F().date.value=add(t,2);c7('#ok');await sl(50);put('W6-saved',tk.title+'|dateMoved='+(tk.date===add(t,2))+'|date='+tk.date+'|expected='+add(t,2));
// W7 delete from edit form
open(tk);c7('#del');await sl(100);c7('#ask button[value="1"]');await sl(100);put('W7-delete',db.items.some(x=>x.id==='tk1')?'still there':'deleted');
db.items=keep;
}catch(e){put('ERROR7',String(e&&e.stack||e))}
try{
document.querySelectorAll('dialog[open]').forEach(d=>d.close());
const keep=db.items,t=today(),big=[];
for(let h=0;h<30;h++){const log={};for(let n=0;n<1100;n++)if((n+h)%3)log[add(t,-n)]=h%2?1:2+(n%3);big.push({id:'p'+h,title:'Habit '+h,icon:'i:star',color:'#78b0ff',type:h%2?'check':'measure',repeat:h%5===0?'week':'daily',times:3,target:2,unit:'km',date:add(t,-1100),log,sd:{},days:[],subs:[],cat:''})}
for(let k=0;k<300;k++)big.push({id:'q'+k,title:'Task '+k,icon:'i:star',color:'#9B9B9B',type:'check',repeat:'once',date:add(t,k%40-20),target:1,log:{},sd:{},days:[],subs:[],cat:''});
db.items=big;
const tm=(label,fn)=>{const a=performance.now();for(let i=0;i<5;i++)fn();put('perf-'+label,((performance.now()-a)/5).toFixed(0)+' ms')};
sub='Tick';tab='Habits';tm('habits-tick',()=>render());sub='Measure';tm('habits-measure',()=>render());sub='Weekly';tm('habits-weekly',()=>render());tab='Plan';tm('plan',()=>render());tab='Tasks';view='Timeline';tm('tasks-timeline',()=>render());view='All tasks';tm('tasks-all',()=>render());
const a=performance.now();JSON.stringify(db);put('perf-stringify',(performance.now()-a).toFixed(0)+' ms for '+(JSON.stringify(db).length/1024|0)+' KB');
db.items=keep;
}catch(e){put('ERROR8',String(e&&e.stack||e))}
try{
const c9=q=>{const e=document.querySelector(q);if(!e)throw new Error('no '+q);e.click()},sl=ms=>new Promise(r=>setTimeout(r,ms));
document.querySelectorAll('dialog[open]').forEach(d=>d.close());
const t=today(),task={id:'st1',title:'Plan trip',icon:'i:star',color:'#9B9B9B',type:'check',repeat:'once',date:t,target:1,log:{},sd:{},days:[],subs:['a','b'],cat:''};
db.items=[task];tab='Tasks';view='Timeline';render();open(task);
const L=()=>subs().join(',');
put('ST-initial',L()+'|count='+$('.subhead .count').textContent);
F().subs.value;$('#newsub').value='c';c9('[data-q=sub]');put('ST-add',L());
const dt=new DataTransfer();dt.setData('text',['d','e','','  f  '].join(String.fromCharCode(10)));$('#newsub').dispatchEvent(new ClipboardEvent('paste',{clipboardData:dt,bubbles:true,cancelable:true}));put('ST-multi-line-paste',L());$('#newsub').value='';const d2=new DataTransfer();d2.setData('text','typed text');const ev=new ClipboardEvent('paste',{clipboardData:d2,bubbles:true,cancelable:true});$('#newsub').dispatchEvent(ev);put('ST-single-line-paste-not-hijacked','prevented='+ev.defaultPrevented+'|'+L());
c9('[data-q=editsub][data-v="1"]');put('ST-edit-open','input='+!!$('#editsub')+'|value='+$('#editsub').value);
$('#editsub').value='B2';$('#editsub').dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}));put('ST-edit-enter',L()+'|editing='+!!$('#editsub'));
c9('[data-q=subup][data-v="2"]');put('ST-move-up',L());
c9('[data-q=unsub][data-v="0"]');put('ST-remove',L());
c9('[data-q=editsub][data-v="0"]');$('#editsub').value='SHOULD NOT STICK';$('#editsub').dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}));put('ST-escape',L());
c9('[data-q=editsub][data-v="1"]');$('#editsub').value='blurred';$('#editsub').dispatchEvent(new FocusEvent('focusout',{bubbles:true,relatedTarget:null}));put('ST-blur-commits',L());
c9('[data-q=editsub][data-v="1"]');$('#editsub').value='  ';c9('[data-q=subsave]');put('ST-empty-deletes',L());
c9('[data-q=editsub][data-v="0"]');c9('[data-q=unsub][data-v="1"]');put('ST-click-other-while-editing',L()+'|editing='+!!$('#editsub'));
c9('#ok');await sl(80);put('ST-saved',JSON.stringify(task.subs));
render();const card=$('#main').innerHTML;put('ST-card','prog='+/class="prog"/.test(card)+'|labels='+(card.match(/class="row sub"/g)||[]).length+'|count='+card.includes('0/2'));
c9('#main [data-a=box][data-n="0"]');put('ST-tick-sub','sd='+JSON.stringify(task.sd)+'|progress='+(($('#main .prog i')||{}).style||{}).width);
db.items=[];
}catch(e){put('ERROR9',String(e&&e.stack||e))}
try{
const c10=q=>{const e=document.querySelector(q);if(!e)throw new Error('no '+q);e.click()};
document.querySelectorAll('dialog[open]').forEach(d=>d.close());document.querySelectorAll('.toast').forEach(x=>x.remove());
const t=today(),mk=(id,o)=>Object.assign({id,title:id,icon:'i:star',color:'#9B9B9B',type:'check',repeat:'once',date:t,target:1,log:{},sd:{},days:[],subs:[],cat:''},o);
const keep=db.items;db.items=[mk('m1',{}),mk('m2',{subs:['x'],sd:{[t+'|x']:true}}),mk('mslot',{slot:true,time:'10:00'}),mk('mnote',{note:true}),mk('mdone',{log:{[t]:1}})];
tab='Tasks';view='Timeline';render();c10('[data-a=move][data-v="'+t+'"]');
const dates=()=>Object.fromEntries(db.items.map(x=>[x.id,x.date===t?'today':x.date===add(t,1)?'tomorrow':x.date]));
put('MV-moved',JSON.stringify(dates())+'|toast='+document.querySelector('.toast span').textContent+'|sdMoved='+db.items[1].sd[add(t,1)+'|x']);
put('MV-undo-offered','undo='+!!document.querySelector('.toast.act button'));
document.querySelector('.toast.act button').click();put('MV-undo',JSON.stringify(dates()));
c10('[data-a=move][data-v="'+add(t,3)+'"]');put('MV-nothing-to-move',(document.querySelector('.toast span')||{}).textContent+'|undoButton='+!!document.querySelector('.toast.act button'));
db.items=keep;
}catch(e){put('ERROR10',String(e&&e.stack||e))}
try{
const c11=q=>{const e=document.querySelector(q);if(!e)throw new Error('no '+q);e.click()},sl=ms=>new Promise(r=>setTimeout(r,ms)),txt=q=>(document.querySelector(q)||{}).textContent;
document.querySelectorAll('dialog[open]').forEach(d=>d.close());document.querySelectorAll('.toast').forEach(x=>x.remove());
const t=today(),keep=db.items;
const mk=(id,o)=>Object.assign({id,title:'H '+id,icon:'i:star',color:'#78b0ff',type:'check',repeat:'daily',date:add(t,-20),target:1,log:{},sd:{},days:[],subs:[],cat:'',skips:[],pauses:[]},o);
db.items=[mk('a',{}),mk('b',{log:{[t]:1}}),mk('m',{type:'measure',target:5,unit:'km',log:{[t]:2}}),mk('w',{multi:'1',target:3}),mk('p',{pauses:[{from:add(t,-2),to:''}]}),mk('f',{date:add(t,5)}),mk('t1',{repeat:'once',date:t})];
sub='Today';tab='Habits';render();
put('TD-default-tab','sub='+sub+'|selectedTab='+document.querySelector('[role=tab][aria-selected=true]').textContent);
put('TD-header',txt('.todayhead b')+'|rows='+document.querySelectorAll('.trow').length+'|offRows='+document.querySelectorAll('.trow.isoff').length+'|sechead='+txt('.sechead'));
put('TD-no-future-or-tasks',!/H f|H t1/.test($('#main').textContent));
c11('.trow [data-a=tick][data-id=a]');put('TD-tick',txt('.todayhead b')+'|a done='+(db.items[0].log[t]===1)+'|btn.ok='+document.querySelector('.trow [data-id=a].ok')+'');
c11('.trow [data-a=tick][data-id=a]');put('TD-untick',txt('.todayhead b')+'|a log='+db.items[0].log[t]);
c11('.trow [data-a=tick][data-id=w]');c11('.trow [data-a=tick][data-id=w]');put('TD-multi',txt('.trow:has([data-id=w]) .amt')+'|log='+db.items[3].log[t]);
c11('.trow [data-a=minus][data-id=w]');put('TD-multi-minus',db.items[3].log[t]);
c11('.trow [data-a=set][data-id=m]');put('TD-measure-opens-log-sheet','open='+$('#pop').open+'|'+(txt('#pop h2')||''));$('#pop').close();
c11('.trow .tmain[data-id=a]');put('TD-title-opens-menu','open='+$('#pop').open+'|'+(txt('#pop h3')||''));$('#pop').close();
// finish the day -> celebration + header
db.items.find(x=>x.id==='a').log[t]=1;db.items.find(x=>x.id==='w').log[t]=3;db.items.find(x=>x.id==='m').log[t]=5;db.celebrated='';render();put('TD-all-done',txt('.todayhead b'));
// nothing due
db.items=[mk('z',{pauses:[{from:add(t,-2),to:''}]})];render();put('TD-nothing-due',txt('.todayhead b')+'|paused rows='+document.querySelectorAll('.trow.isoff').length);
db.items=[];render();put('TD-empty-state',/data-x="templates"/.test($('#main').innerHTML));
// folding
db.items=[mk('a',{}),mk('b',{}),mk('c',{type:'measure',target:2,unit:'km'})];sub='Weekly';render();
const cardsBody=()=>document.querySelectorAll('.card .g').length;
put('FD-initial','cards='+document.querySelectorAll('.card').length+'|grids='+cardsBody()+'|label='+txt('[data-a=foldall]'));
c11('.card [data-a=fold][data-id=a]');put('FD-one','folded='+!!document.querySelector('.card.folded')+'|fold='+db.items[0].fold+'|aria='+document.querySelector('[data-a=fold][data-id=a]').getAttribute('aria-expanded')+'|grids='+cardsBody()+'|ctlShownInWeekly='+!!document.querySelector('.card.folded [data-a=tick]'));
c11('[data-a=foldall]');put('FD-all-collapsed','folded='+document.querySelectorAll('.card.folded').length+'|grids='+cardsBody()+'|label='+txt('[data-a=foldall]'));
c11('[data-a=foldall]');put('FD-all-expanded','folded='+document.querySelectorAll('.card.folded').length+'|grids='+cardsBody()+'|label='+txt('[data-a=foldall]'));
c11('.card [data-a=fold][data-id=a]');sub='Tick';render();put('FD-shared-across-tabs','a folded in Tick='+!!document.querySelector('.card.folded [data-id=a]'));
const saved=JSON.parse(localStorage.getItem('daytrack'));put('FD-persisted',saved.items.find(x=>x.id==='a').fold);
goBack();put('goback-to-today',sub);
const k=document.querySelector('[data-a=fold]');sub='Measure';render();const el=document.querySelector('[data-a=fold]');el.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true,cancelable:true}));put('FD-keyboard','toggled='+(db.items.find(x=>x.id==='c').fold===true));
db.items=keep;sub='Today';render();
// page opacity must settle (enter animation is only a short fade)
await sl(800);put('opacity-settled',getComputedStyle($('#main')).opacity);
}catch(e){put('ERROR11',String(e&&e.stack||e))}
try{
const c12=q=>{const e=document.querySelector(q);if(!e)throw new Error('no '+q);e.click()},sl=ms=>new Promise(r=>setTimeout(r,ms)),txt=q=>(document.querySelector(q)||{}).textContent;
document.querySelectorAll('dialog[open]').forEach(d=>d.close());document.querySelectorAll('.toast').forEach(x=>x.remove());
const t=today(),keep=db.items,keepR=db.swipeR,keepL=db.swipeL;
const mk=(id,o)=>Object.assign({id,title:'T '+id,icon:'i:star',color:'#9B9B9B',type:'check',repeat:'once',date:t,target:1,log:{},sd:{},days:[],subs:[],cat:'',skips:[],pauses:[]},o);
const get=id=>db.items.find(x=>x.id===id);
const ptr=(el,type,x,y)=>el.dispatchEvent(new PointerEvent(type,{bubbles:true,cancelable:true,clientX:x,clientY:y,pointerId:7,pointerType:'touch',isPrimary:true}));
const swipe=async(id,dx,dy=0)=>{const el=document.querySelector('.swipe[data-id="'+id+'"]');if(!el)throw new Error('no swipe '+id);ptr(el,'pointerdown',200,300);for(const k of [.25,.5,.75,1])ptr(el,'pointermove',200+dx*k,300+dy*k);const mid=el.querySelector('.tcard').style.transform+'|ready='+el.classList.contains('ready')+'|dir='+el.dataset.dir;ptr(el,'pointerup',200+dx,300+dy);await sl(260);return mid};
const setup=(items)=>{db.items=items;db.swipeR='complete';db.swipeL='next';tab='Tasks';view='Timeline';sel=t;render()};

// ---- settings ----
c12('[data-a=settings]');put('SW-settings-rows','R='+$('#swipeR').value+'|L='+$('#swipeL').value+'|options='+[...$('#swipeR').options].map(o=>o.value).join(','));
const sr=$('#swipeL');sr.value='delete';sr.dispatchEvent(new Event('change',{bubbles:true}));put('SW-settings-saved','db.swipeL='+db.swipeL+'|label='+document.querySelector('#swipeL').nextElementSibling.textContent);
sr.value='next';sr.dispatchEvent(new Event('change',{bubbles:true}));$('#set').close();

// ---- wrapper: tasks yes, habits no ----
setup([mk('a',{}),mk('hab',{repeat:'daily',date:add(t,-5)})]);
put('SW-wrap','taskWrapped='+!!document.querySelector('.swipe[data-id=a]')+'|habitWrapped='+!!document.querySelector('.swipe[data-id=hab]')+'|layers='+document.querySelectorAll('.swipe[data-id=a] .swl,.swipe[data-id=a] .swr').length);
tab='Plan';render();put('SW-plan-anytime','wrapped='+!!document.querySelector('.swipe[data-id=a]'));tab='Tasks';render();

// ---- gestures ----
setup([mk('a',{})]);let m=await swipe('a',120);put('SW-right-complete','mid='+m+'|done='+done(get('a'),t)+'|toast='+txt('.toast span'));
setup([mk('a',{})]);m=await swipe('a',-120);put('SW-left-next','date='+(get('a').date===add(t,1)?'tomorrow':get('a').date)+'|toast='+txt('.toast span'));
setup([mk('a',{})]);m=await swipe('a',50);put('SW-short-swipe-does-nothing','mid='+m+'|date='+(get('a').date===t)+'|done='+done(get('a'),t)+'|transformReset='+(document.querySelector('.swipe[data-id=a] .tcard').style.transform===''));
setup([mk('a',{})]);db.swipeR='none';render();m=await swipe('a',140);put('SW-none-does-nothing','done='+done(get('a'),t)+'|mid='+m);
setup([mk('a',{})]);m=await swipe('a',100,90);put('SW-vertical-ignored','done='+done(get('a'),t)+'|date='+(get('a').date===t)+'|mid='+m);
setup([mk('a',{date:add(t,1)})]);m=await swipe('a',120);put('SW-right-on-tomorrows-task','date='+(get('a').date===t)+'|done='+done(get('a'),t)+'|toast='+txt('.toast span'));
setup([mk('a',{log:{[t]:1}})]);m=await swipe('a',120);put('SW-right-on-done-task','done='+done(get('a'),t)+'|toast='+txt('.toast span'));
setup([mk('a',{})]);db.swipeL='archive';render();m=await swipe('a',-120);put('SW-left-archive','inItems='+!!get('a')+'|inArchive='+db.archive.some(x=>x.id==='a')+'|undo='+!!document.querySelector('.toast.act button'));
document.querySelector('.toast.act button').click();put('SW-archive-undo','inItems='+!!get('a')+'|inArchive='+db.archive.some(x=>x.id==='a'));
setup([mk('a',{})]);db.swipeL='delete';render();m=await swipe('a',-120);put('SW-left-delete','gone='+!get('a')+'|undo='+!!document.querySelector('.toast.act button'));
document.querySelector('.toast.act button').click();put('SW-delete-undo','back='+!!get('a'));
setup([mk('a',{recur:'1w'})]);m=await swipe('a',120);put('SW-right-on-repeating','date+7='+(get('a').date===add(t,7))+'|toast='+txt('.toast span'));
// a drag must not open the menu; a later tap does
setup([mk('a',{})]);await swipe('a',50);document.querySelector('.swipe[data-id=a] [data-x=menu]').click();put('SW-drag-then-click-swallowed','menuOpen='+$('#pop').open);
await sl(400);document.querySelector('.swipe[data-id=a] [data-x=menu]').click();put('SW-tap-opens-menu','menuOpen='+$('#pop').open+'|items='+[...$('#pop').querySelectorAll('button')].map(b=>b.textContent.trim()).join(' / '));$('#pop').close();

// ---- menu on a task planned for tomorrow ----
setup([mk('f',{date:add(t,1),notes:'remember the charger'})]);document.querySelector('[data-id=f][data-x=menu]').click();
put('MN-future-task-menu',[...$('#pop').querySelectorAll('button')].map(b=>b.textContent.trim()).join(' / '));
c12('#pop [data-x=done]');put('MN-done-today','date='+(get('f').date===t)+'|done='+done(get('f'),t)+'|notesKept='+get('f').notes+'|toast='+txt('.toast span'));
document.querySelector('.toast.act button').click();put('MN-done-today-undo','date='+(get('f').date===add(t,1)?'tomorrow':get('f').date)+'|done='+done(get('f'),add(t,1)));
// move back
document.querySelector('[data-id=f][data-x=menu]').click();c12('#pop [data-x=back]');
put('MB-sheet',(txt('#pop p')||'').replace(/\s+/g,' ')+'|buttons='+[...$('#pop').querySelectorAll('button')].map(b=>b.textContent.trim()).join(' / '));
c12('#pop [data-x=backto][data-v="'+t+'"]');put('MB-to-today','date='+(get('f').date===t)+'|done='+done(get('f'),t)+'|toast='+txt('.toast span'));
// validation: a task for today cannot move "back" to today or later
document.querySelectorAll('.toast').forEach(x=>x.remove());document.querySelector('[data-id=f][data-x=menu]').click();c12('#pop [data-x=back]');
put('MB-today-task-options',[...$('#pop').querySelectorAll('[data-x=backto]')].map(b=>b.textContent.trim()).join(' / '));
c12('#pop [data-x=backpick]');put('MB-calendar-open',$('#opt').open);
const mb=$('#mbdate');mb.value=add(t,3);mb.dispatchEvent(new Event('change',{bubbles:true}));put('MB-reject-later','date='+(get('f').date===t)+'|toast='+txt('.toast span'));
mb.value=t;mb.dispatchEvent(new Event('change',{bubbles:true}));put('MB-reject-same-day','date='+(get('f').date===t)+'|toast='+txt('.toast span'));
mb.value=add(t,-400);mb.dispatchEvent(new Event('change',{bubbles:true}));put('MB-reject-too-old','date='+(get('f').date===t)+'|toast='+txt('.toast span'));
mb.value=add(t,-2);mb.dispatchEvent(new Event('change',{bubbles:true}));put('MB-accept-earlier','date='+(get('f').date===add(t,-2))+'|toast='+txt('.toast span')+'|sheetClosed='+!$('#pop').open);
document.querySelectorAll('dialog[open]').forEach(d=>d.close());
db.items=keep;db.swipeR=keepR;db.swipeL=keepL;tab='Habits';sub='Today';render();
}catch(e){put('ERROR12',String(e&&e.stack||e))}
try{
const c13=q=>{const e=document.querySelector(q);if(!e)throw new Error('no '+q);e.click()},sl=ms=>new Promise(r=>setTimeout(r,ms));
document.querySelectorAll('dialog[open]').forEach(d=>d.close());document.querySelectorAll('.toast').forEach(x=>x.remove());
const t=today(),keep=db.items;
const mk=(id,o)=>Object.assign({id,title:'T '+id,icon:'i:star',color:'#9B9B9B',type:'check',repeat:'once',date:t,target:1,log:{},sd:{},days:[],subs:[],cat:'',skips:[],pauses:[]},o);
const ids=()=>db.items.map(x=>x.id).join('');
const get=id=>db.items.find(x=>x.id===id);
const setup=()=>{db.items=[mk('a',{}),mk('b',{}),mk('c',{}),mk('x',{date:add(t,1)})];tab='Tasks';view='Timeline';sel=t;window.scrollTo(0,0);render()};
const sw=id=>document.querySelector('.swipe[data-id="'+id+'"]');
const ptr=(el,type,x,y)=>el.dispatchEvent(new PointerEvent(type,{bubbles:true,cancelable:true,clientX:x,clientY:y,pointerId:9,pointerType:'touch',isPrimary:true}));
const mid=el=>{const r=el.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]};
// press and hold on a card, then drag to (x,y) and release
const drag=async(id,toFn,{hold=520,release=true}={})=>{const el=sw(id),[x,y]=mid(el);ptr(el,'pointerdown',x,y);await sl(hold);const lifted=el.classList.contains('lifting');
  if(lifted){const [tx,ty]=toFn();for(const k of [.3,.6,1])ptr(el,'pointermove',x+(tx-x)*k,y+(ty-y)*k);}
  const state={lifted,line:!!document.querySelector('.dropline'),droptarget:!!document.querySelector('.rail.droptarget'),transform:el.style.transform};
  if(release){ptr(el,'pointerup',...(lifted?toFn():[x,y]));await sl(120)}return state};

// ---- Move up / Move down buttons ----
setup();document.querySelector('[data-id=b][data-x=menu]').click();
const duo=()=>[...$('#pop').querySelectorAll('.duo button')].map(b=>b.textContent.trim()+(b.disabled?'(off)':''));
put('RO-menu-duo-row',duo().join(' | ')+'|sameRow='+($('#pop .duo').children.length===2));
c13('#pop [data-x=up]');put('RO-up',ids()+'|menuStillOpen='+$('#pop').open+'|'+duo().join(' | '));
c13('#pop [data-x=up]');put('RO-up-at-top',ids());   // already first: disabled button does nothing
c13('#pop [data-x=down]');c13('#pop [data-x=down]');put('RO-down-twice',ids()+'|'+duo().join(' | '));
$('#pop').close();
// the buttons are only offered on the Tasks timeline
view='All tasks';render();document.querySelector('[data-id=a][data-x=menu]').click();put('RO-no-duo-in-all-tasks',!$('#pop .duo'));$('#pop').close();view='Timeline';

// ---- long-press and drag: within the day ----
setup();let st=await drag('c',()=>{const r=sw('a').getBoundingClientRect();return [r.left+r.width/2,r.top+6]});
put('RO-drag-state',JSON.stringify(st));put('RO-drag-reorder',ids()+'|toast='+(document.querySelector('.toast span')||{}).textContent+'|undo='+!!document.querySelector('.toast.act button')+'|stillLifting='+!!document.querySelector('.lifting'));
document.querySelector('.toast.act button').click();put('RO-drag-undo',ids());
// ---- drag to tomorrow, before tomorrow's task ----
setup();put('RO-geometry','innerHeight='+innerHeight+'|innerWidth='+innerWidth+'|a.top='+Math.round(sw('a').getBoundingClientRect().top)+'|x.top='+Math.round(sw('x').getBoundingClientRect().top)+'|x.bottom='+Math.round(sw('x').getBoundingClientRect().bottom));st=await drag('a',()=>{const r=sw('x').getBoundingClientRect();return [r.left+r.width/2,r.top+6]});
put('RO-drag-tomorrow','a.date='+(get('a').date===add(t,1)?'tomorrow':get('a').date)+'|order='+ids()+'|toast='+(document.querySelector('.toast span')||{}).textContent);
document.querySelector('.toast.act button').click();put('RO-drag-tomorrow-undo','a.date='+(get('a').date===t?'today':get('a').date)+'|order='+ids());
// ---- and the other way: tomorrow's task onto today ----
setup();st=await drag('x',()=>{const r=sw('b').getBoundingClientRect();return [r.left+r.width/2,r.top+r.height-6]});
put('RO-drag-from-tomorrow','x.date='+(get('x').date===t?'today':get('x').date)+'|order='+ids());
// ---- drop on the day's empty area (end of that day) ----
setup();const tomorrowRail=document.querySelector('.rail[data-day="'+add(t,1)+'"] .glass p');
st=await drag('a',()=>{const r=tomorrowRail.getBoundingClientRect();return [r.left+r.width/2+80,r.top+r.height/2]});
put('RO-drop-end-of-day','a.date='+(get('a').date===add(t,1)?'tomorrow':get('a').date)+'|order='+ids());
// ---- moving before the hold time is a swipe, not a drag ----
setup();{const el=sw('b'),[x,y]=mid(el);ptr(el,'pointerdown',x,y);await sl(100);ptr(el,'pointermove',x+60,y);await sl(500);const lifted=el.classList.contains('lifting');ptr(el,'pointerup',x+60,y);await sl(300);put('RO-early-move-is-not-a-drag','lifted='+lifted+'|order='+ids());}
// ---- a long press with no movement changes nothing and does not open the menu ----
setup();st=await drag('b',()=>[0,0],{hold:520});put('RO-hold-without-moving','order='+ids()+'|menuOpen='+$('#pop').open+'|lifted='+st.lifted);
// ---- Escape cancels ----
setup();{const el=sw('c'),[x,y]=mid(el);ptr(el,'pointerdown',x,y);await sl(520);const r=sw('a').getBoundingClientRect();ptr(el,'pointermove',r.left+40,r.top+5);document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true,cancelable:true}));ptr(el,'pointerup',r.left+40,r.top+5);await sl(100);put('RO-escape-cancels','order='+ids()+'|lifting='+!!document.querySelector('.lifting')+'|line='+!!document.querySelector('.dropline'));}
// ---- finished tasks cannot be dragged ----
setup();get('b').log[t]=1;render();{const el=document.querySelector('.swipe[data-id=b]');put('RO-done-not-draggable',el?('open='+el.dataset.open):'not in list');}
// ---- the grip handle drags at once, no hold ----
setup();{const g=sw('c').querySelector('[data-grip]'),el=sw('c'),[x,y]=mid(g);ptr(g,'pointerdown',x,y);const lifted=el.classList.contains('lifting');const r=sw('a').getBoundingClientRect();for(const k of [.5,1])ptr(el,'pointermove',x,y+(r.top+6-y)*k);ptr(el,'pointerup',x,r.top+6);await sl(120);put('RO-grip-instant','grip='+!!g+'|lifted='+lifted+'|order='+ids());}
// ---- a finger that drifts 10px while holding still drags ----
setup();{const el=sw('c'),[x,y]=mid(el);ptr(el,'pointerdown',x,y);ptr(el,'pointermove',x+6,y+8);await sl(520);put('RO-jitter-ok','lifted='+el.classList.contains('lifting'));ptr(el,'pointerup',x,y);await sl(100);}
// ---- swipes still work after all of this ----
setup();{const el=sw('b'),[x,y]=mid(el);ptr(el,'pointerdown',x,y);for(const k of [.3,.6,1])ptr(el,'pointermove',x+120*k,y);ptr(el,'pointerup',x+120,y);await sl(300);put('RO-swipe-still-works',done(get('b'),t));}
db.items=keep;tab='Habits';sub='Today';render();
}catch(e){put('ERROR13',String(e&&e.stack||e))}
try{
const sl=ms=>new Promise(r=>setTimeout(r,ms));
document.querySelectorAll('dialog[open]').forEach(d=>d.close());document.querySelectorAll('.toast').forEach(x=>x.remove());
const t=today(),keep=db.items,keepA=db.anchors;
db.anchors={[t+'wake']:true};
const R=(id,o)=>Object.assign({id,title:id,icon:'i:star',color:'#78b0ff',type:'check',repeat:'once',date:t,target:1,log:{},sd:{},days:[],subs:[],cat:'',skips:[],pauses:[]},o);
db.items=[R('r1',{title:'Morning run',icon:'i:directions_run',color:'#f47c7c',time:'07:30',dur:'45',log:{[t]:1}}),
 R('r2',{title:'Team stand-up',icon:'💻',color:'#78b0ff',time:'09:30',dur:'30',log:{[t]:1}}),
 R('r3',{title:'Write the quarterly report and send it to the finance team for review before the deadline',icon:'i:edit',color:'#d28aff',time:'11:00',dur:'120',subs:['Outline','Draft','Review'],sd:{[t+'|Outline']:true,[t+'|Draft']:true}}),
 R('r4',{title:'Lunch with Priya',icon:'🥗',color:'#78d8a0',time:'13:15',dur:'60'}),
 R('r5',{title:'Dentist',icon:'i:medical_services',color:'#66d9e0',time:'17:00',dur:'45'}),
 R('r6',{title:'Buy groceries',icon:'i:shopping_cart',color:'#ffa06b',subs:['Milk','Eggs'],sd:{[t+'|Milk']:true}}),
 R('r7',{title:'Call the bank',icon:'i:call',color:'#a18cff',log:{[t]:1}}),
 R('r8',{title:'Ideas for the weekend',icon:'📝',note:true}),
 R('h1',{title:'Read',icon:'i:menu_book',color:'#a18cff',repeat:'daily',date:add(t,-30),type:'measure',target:10,unit:'pages',log:{[t]:4}}),
 R('h2',{title:'Drink water',icon:'i:water_drop',color:'#78b0ff',repeat:'daily',date:add(t,-30),multi:'1',target:8,log:{[t]:8}}),
 R('h3',{title:'Meditate',icon:'i:self_improvement',color:'#d28aff',repeat:'daily',date:add(t,-30)})];
tab='Plan';sel=t;render();
document.querySelector('[data-a=share]').click();await sl(1500);
put('DC-sheet','open='+$('#share').open+'|img='+!!$('#cardimg')+'|src='+(($('#cardimg')||{}).src||'').slice(0,22)+'|buttons='+[...$('#share').querySelectorAll('button')].map(b=>b.textContent.trim()).filter(Boolean).join(' / '));
const c=await renderDayCard(t,{theme:'current',habits:true});put('DC-size',c.width+'x'+c.height);
put('DC-png-current',c.toDataURL('image/png').split(',')[1]);
const c2=await renderDayCard(t,{theme:'light',habits:true});put('DC-png-light',c2.toDataURL('image/png').split(',')[1]);
const c3=await renderDayCard(t,{theme:'black',habits:false});put('DC-png-black',c3.toDataURL('image/png').split(',')[1]);
put('DC-text',dayText(t));
// option buttons re-draw the card
const before=cardUrl;document.querySelector('[data-x=cardtheme][data-v=light]').click();await sl(1500);put('DC-theme-switch','changed='+(cardUrl!==before)+'|selected='+document.querySelector('[data-x=cardtheme].sel').dataset.v);
const cb=$('#cardhabits');cb.checked=false;cb.dispatchEvent(new Event('change',{bubbles:true}));await sl(1500);put('DC-habits-off','opts='+JSON.stringify(cardOpts)+'|checkbox='+$('#cardhabits').checked);
$('#share').close();db.items=keep;db.anchors=keepA;
}catch(e){put('ERROR14',String(e&&e.stack||e))}
try{
const c15=q=>{const e=document.querySelector(q);if(!e)throw new Error('no '+q);e.click()},sl=ms=>new Promise(r=>setTimeout(r,ms)),txt=q=>(document.querySelector(q)||{}).textContent;
document.querySelectorAll('dialog[open]').forEach(d=>d.close());document.querySelectorAll('.toast').forEach(x=>x.remove());
const t=today(),keep=db.items;
tab='Habits';sub='Today';render();
// ---- drawer ----
c15('#menubtn');put('DR-open','open='+$('#drawer').open+'|groups='+[...document.querySelectorAll('#drawer .dgroup summary')].map(x=>x.textContent).join('/')+'|items='+[...document.querySelectorAll('#drawer .ditem')].map(x=>x.textContent.trim()).join('/'));
const tools=document.querySelector('#drawer .dgroup[data-g=tools]'),plan=document.querySelector('#drawer .dgroup[data-g=plan]');
put('DR-defaults','toolsOpen='+tools.open+'|planOpen='+plan.open);
plan.open=true;await sl(50);put('DR-collapsible-remembered',localStorage.getItem('daytrack.drawer'));
$('#drawer').close();c15('#menubtn');put('DR-state-kept','planOpen='+document.querySelector('#drawer .dgroup[data-g=plan]').open);
c15('#drawer [data-x=d-timer]');put('DR-opens-timer','drawerClosed='+!$('#drawer').open+'|timerOpen='+$('#timer').open);$('#timer').close();
c15('#menubtn');c15('#drawer [data-x=d-money]');put('DR-opens-money','drawerClosed='+!$('#drawer').open+'|moneyOpen='+$('#money').open);$('#money').close();
c15('#menubtn');c15('#drawer [data-a=settings]');put('DR-opens-settings','drawerClosed='+!$('#drawer').open+'|settingsOpen='+$('#set').open);$('#set').close();
c15('#menubtn');c15('#drawer [data-x=d-card]');await sl(1200);put('DR-opens-card','shareOpen='+$('#share').open+'|img='+!!$('#cardimg'));$('#share').close();
// ---- timer ----
db.timer=null;db.sessions=[];tab='Tasks';view='Timeline';
const T={id:'tt1',title:'Write report',icon:'i:edit',color:'#d28aff',type:'check',repeat:'once',date:t,target:1,log:{},sd:{},days:[],subs:[],cat:'',skips:[],pauses:[]};
db.items=[T];sel=t;render();
document.querySelector('[data-id=tt1][data-x=menu]').click();put('TM-menu-has-timer',/Start timer/.test($('#pop').textContent));
c15('#pop [data-x=starttimer]');put('TM-started','timerOpen='+$('#timer').open+'|db.timer='+JSON.stringify({label:db.timer.label,taskId:db.timer.taskId,running:db.timer.running})+'|chipVisible='+!$('#timerchip').hidden+'|chip='+$('#timerchip').textContent);
c15('#timer [data-x=tpause]');put('TM-paused','running='+db.timer.running+'|chip='+$('#timerchip').textContent+'|button='+txt('#timer [data-x=tpause]').trim());
c15('#timer [data-x=tpause]');put('TM-resumed','running='+db.timer.running);
// a second timer cannot be started from another task while one runs
$('#timer').close();db.items.push(Object.assign({},T,{id:'tt2',title:'Other'}));render();document.querySelector('[data-id=tt2][data-x=menu]').click();c15('#pop [data-x=starttimer]');put('TM-one-at-a-time','label='+db.timer.label+'|toast='+txt('.toast span'));
// pretend 5 minutes passed, stop and mark the task done
db.timer.accum=300000;db.timer.running=false;
c15('#timer [data-x=tstopdone]');put('TM-stop-and-done','timer='+db.timer+'|sessions='+db.sessions.length+'|ms='+(db.sessions[0]||{}).ms+'|taskDone='+done(db.items[0],t)+'|toast='+txt('.toast span'));
c15('#menubtn');c15('#drawer [data-x=d-timer]');put('TM-sessions-listed',/Write report/.test($('#timer').textContent)+'|today='+txt('#timer .tstats b'));
put('TM-task-shows-tracked',/⏱ 5m/.test($('#main').textContent));
c15('#timer [data-x=tdel]');put('TM-delete-session','left='+db.sessions.length+'|undo='+!!document.querySelector('.toast.act button'));document.querySelector('.toast.act button').click();put('TM-delete-undo',db.sessions.length);
// idle start from scratch with a typed label; discard needs confirmation
$('#tlabel').value='Quick call';$('#tlabel').dispatchEvent(new Event('input',{bubbles:true}));c15('#timer [data-x=tstart]');put('TM-typed-label',db.timer.label+'|taskId='+db.timer.taskId);
c15('#timer [data-x=tdiscard]');await sl(150);put('TM-discard-asks',$('#ask').open);c15('#ask button[value="0"]');await sl(150);put('TM-discard-cancel','still running='+!!db.timer);
c15('#timer [data-x=tdiscard]');await sl(150);c15('#ask button[value="1"]');await sl(300);put('TM-discard-confirm','timer='+db.timer+'|sessions='+db.sessions.length);
$('#timer').close();
// ---- expenses ----
db.money=[];db.currency='Rs.';db.moneyPeriod='month';
c15('#menubtn');c15('#drawer [data-x=d-money]');
put('EX-opens','open='+$('#money').open+'|tiles='+document.querySelectorAll('#money .mtile').length+'|tabs='+[...document.querySelectorAll('#money [data-x=mtab]')].map(b=>b.textContent+(b.classList.contains('sel')?'*':'')).join('/')+'|period='+db.moneyPeriod+'|form='+!!$('#mamt')+'|chartsOnAddTab='+!!document.querySelector('#money .hbar')+'|type='+document.querySelector('#money [data-x=mtype].sel').dataset.v);
// the example from the request: Breakfast Rs.100 paid via cash
$('#mamt').value='100';$('#mamt').dispatchEvent(new Event('input',{bubbles:true}));$('#mnote').value='Breakfast';$('#mnote').dispatchEvent(new Event('input',{bubbles:true}));
c15('#money [data-x=mcat][data-v=Food]');c15('#money [data-x=mvia][data-v=Cash]');c15('#money [data-x=madd]');
put('EX-added',JSON.stringify((({type,amt,note,cat,via,date})=>({type,amt,note,cat,via,today:date===t}))(db.money[0]))+'|toast='+txt('.toast span')+'|formCleared='+($('#mamt').value===''));
put('EX-tiles-update','today='+[...document.querySelectorAll('#money .mtile')[0].querySelectorAll('b')].map(b=>b.textContent).join(',')+'|month='+[...document.querySelectorAll('#money .mtile')[1].querySelectorAll('b')].map(b=>b.textContent).join(','));
// two more entries + money received
const add=async(type,amt,note,cat,via)=>{c15('#money [data-x=mtype][data-v='+type+']');$('#mamt').value=amt;$('#mamt').dispatchEvent(new Event('input',{bubbles:true}));$('#mnote').value=note;$('#mnote').dispatchEvent(new Event('input',{bubbles:true}));c15('#money [data-x=mcat][data-v='+cat+']');c15('#money [data-x=mvia][data-v='+via+']');c15('#money [data-x=madd]')};
await add('out','1,250.50','Groceries','Shopping','UPI');await add('out','60','Tea','Food','Cash');await add('in','25000','Salary','Salary','Bank');
c15('#money [data-x=mtab][data-v=stats]');put('EX-totals','month stats: '+[...document.querySelectorAll('#money .mtot b')].map(b=>b.textContent).join(' | '));
put('EX-breakdowns','category='+[...document.querySelectorAll('#money .hbar .hl')].map(x=>x.textContent.trim()).join(' ; '));
c15('#money [data-x=mtab][data-v=entries]');put('EX-entries','count='+document.querySelectorAll('#money .mtx').length+'|first='+txt('#money .mtx').trim());
// suggestions remember category and method
c15('#money [data-x=mtab][data-v=add]');c15('#money [data-x=mtype][data-v=out]');
// typing a reason must not add anything that looks like a category: no suggestion chips, the category list is fixed
const catsBefore=[...document.querySelectorAll('#money [data-x=mcat]')].map(b=>b.dataset.v).join();$('#mnote').value='Breakfast';$('#mnote').dispatchEvent(new Event('input',{bubbles:true}));
put('EX-no-suggestion-chips','chips='+document.querySelectorAll('#money [data-x=msug]').length+'|categoriesUnchanged='+([...document.querySelectorAll('#money [data-x=mcat]')].map(b=>b.dataset.v).join()===catsBefore)+'|categories='+catsBefore);
// validation
$('#mamt').value='';$('#mamt').dispatchEvent(new Event('input',{bubbles:true}));c15('#money [data-x=madd]');put('EX-validation-empty',txt('.toast span')+'|count='+db.money.length);
$('#mamt').value='abc';$('#mamt').dispatchEvent(new Event('input',{bubbles:true}));c15('#money [data-x=madd]');put('EX-validation-letters',txt('.toast span'));
// periods
c15('#money [data-x=mtab][data-v=stats]');for(const p of ['day','week','month']){c15('#money [data-x=mperiod][data-v='+p+']');put('EX-period-'+p,db.moneyPeriod+'|label='+txt('#money .pnav b')+'|spent='+document.querySelector('#money .mtot b').textContent+'|chart='+!!document.querySelector('#money .dchart'));}
c15('#money [data-x=mprev]');put('EX-prev-month','label='+txt('#money .pnav b')+'|spent='+document.querySelector('#money .mtot b').textContent+'|nextEnabled='+!document.querySelector('#money [data-x=mnext]').disabled);
c15('#money [data-x=mnow]');put('EX-now','label='+txt('#money .pnav b'));
c15('#money [data-x=mbar]');put('EX-bar-tap',txt('#mhover'));
// edit and delete
c15('#money [data-x=mtab][data-v=entries]');c15('#money .mtx');put('EX-edit-loads','tabAfter='+document.querySelector('#money [data-x=mtab].sel').dataset.v+'|'+'edit='+mf.edit+'|note='+$('#mnote').value+'|button='+txt('#money [data-x=madd]').trim());
$('#mamt').value='65';$('#mamt').dispatchEvent(new Event('input',{bubbles:true}));c15('#money [data-x=madd]');put('EX-edit-saved','amt='+db.money.find(m=>m.note==='Breakfast').amt+'|edit='+mf.edit+'|toast='+txt('.toast span'));
c15('#money [data-x=mtab][data-v=entries]');c15('#money .mtx');c15('#money [data-x=mdel]');put('EX-deleted','count='+db.money.length+'|undo='+!!document.querySelector('.toast.act button'));document.querySelector('.toast.act button').click();put('EX-delete-undo',db.money.length);
// currency
$('#money').close();c15('[data-a=settings]');const cu=$('#currency');cu.value='$';cu.dispatchEvent(new Event('change',{bubbles:true}));put('EX-currency',db.currency+'|'+moneyFmt(1234.5));$('#set').close();db.currency='Rs.';
put('EX-persisted','money='+JSON.parse(localStorage.getItem('daytrack')).money.length+'|period='+JSON.parse(localStorage.getItem('daytrack')).moneyPeriod);
db.items=keep;tab='Habits';sub='Today';render();
}catch(e){put('ERROR15',String(e&&e.stack||e))}
try{
const c16=q=>{const e=document.querySelector(q);if(!e)throw new Error('no '+q);e.click()},sl=ms=>new Promise(r=>setTimeout(r,ms)),txt=q=>(document.querySelector(q)||{}).textContent;
const type=(sel,v)=>{const e=$(sel);e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}))};
document.querySelectorAll('dialog[open]').forEach(d=>d.close());document.querySelectorAll('.toast').forEach(x=>x.remove());
const t=today();
// ---------------- laps ----------------
db.timer=null;db.sessions=[];tab='Habits';sub='Today';render();timerStart('Interval run','');timerSheet();
put('LP-controls','mark='+!!$('#tmark')+'|lap='+!!$('#timer [data-x=tlap]')+'|noLapsYet='+!$('#timer .laps'));
db.timer.accum=65000;db.timer.running=false;timerSheet();                    // 1:05 on the clock, paused
type('#tmark','warm-up done');c16('#timer [data-x=tlap]');
put('LP-first-lap','laps='+JSON.stringify(db.timer.laps)+'|markCleared='+($('#tmark').value===''));
db.timer.accum=130000;c16('#timer [data-x=tlap]');                            // a second lap, no note
db.timer.accum=250000;type('#tmark','sprint');$('#tmark').dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true,cancelable:true}));   // Enter adds a lap too
put('LP-list',[...document.querySelectorAll('#timer .lap')].map(r=>r.textContent).join(' | '));
put('LP-fast-slow',document.querySelectorAll('#timer .lap em').length+' tags: '+[...document.querySelectorAll('#timer .lap em')].map(e=>e.textContent).join(','));
c16('#timer [data-x=tstop]');
put('LP-saved','laps='+JSON.stringify(db.sessions[0].laps)+'|timer='+db.timer);
put('LP-session-listed',txt('#timer .srow2 small')+'|details='+!!$('#timer .slaps')+'|rows='+document.querySelectorAll('#timer .slaps .lap').length);
db.sessions=[];$('#timer').close();
// ---------------- export ----------------
const yr=+t.slice(0,4),ent=(id,date,type,amt,note,cat,via)=>({id,type,amt,note,cat,via,date,ts:Date.parse(date)});
db.currency='Rs.';db.week=0;db.money=[ent('a',t,'out',100,'Breakfast','Food','Cash'),ent('b',t,'in',25000,'Salary, "May"','Salary','Bank'),ent('c',add(t,-1),'out',60,'Tea','Food','Cash'),
 ent('d',add(t,-8),'out',1250.5,'=SUM(A1)','Shopping','UPI'),ent('e',yr+'-01-15','out',700,'January bill','Bills','Bank'),ent('f',(yr-1)+'-12-20','out',999,'Last year','Other','Cash')];
const saved=[];const realSave=saveText;saveText=async(n,tx)=>{saved.push({n,tx})};
c16('#menubtn');c16('#drawer [data-x=d-export]');
put('XP-sheet','open='+$('#pop').open+'|title='+txt('#pop h2')+'|options='+[...document.querySelectorAll('#pop .xopt')].map(b=>b.querySelector('b').textContent+':'+b.querySelectorAll('small')[1].textContent).join(' ; ')+'|custom='+!!document.querySelector('#pop [data-v=custom]'));
const rows=csv=>csv.slice(1).split(String.fromCharCode(13,10)).filter(Boolean).slice(1);
for(const id of ['today','week','month','year']){c16('#pop [data-x=xdo][data-v='+id+']');await sl(60);const last=saved[saved.length-1];put('XP-'+id,'file='+last.n+'|rows='+rows(last.tx).length+'|toast='+txt('.toast span'));c16('#menubtn');c16('#drawer [data-x=d-export]')}
put('XP-year-contents',rows(saved[3].tx).join(' || '));
put('XP-bom-eol','bom='+(saved[0].tx.charCodeAt(0)===65279)+'|crlf='+saved[0].tx.includes(String.fromCharCode(13,10))+'|header='+saved[0].tx.slice(1).split(String.fromCharCode(13,10))[0]);
// custom range: from the 1st of this month to today by default, then edited through the calendar fields
put('XP-custom-default',txt('#pop [data-x=xfrom]').trim()+' / '+txt('#pop [data-x=xto]').trim());
const setDate=(id,v)=>{const e=$(id);e.value=v;e.dispatchEvent(new Event('change',{bubbles:true}))};
setDate('#xfrom',add(t,-9));c16('#pop [data-x=xdo][data-v=custom]');await sl(60);put('XP-custom-ok','file='+saved[saved.length-1].n+'|rows='+rows(saved[saved.length-1].tx).length);
c16('#menubtn');c16('#drawer [data-x=d-export]');setDate('#xfrom',add(t,5));c16('#pop [data-x=xdo][data-v=custom]');await sl(60);put('XP-custom-reversed','exports='+saved.length+'|toast='+txt('.toast span'));
setDate('#xfrom','2020-01-01');setDate('#xto','2020-01-31');c16('#pop [data-x=xdo][data-v=custom]');await sl(60);put('XP-custom-empty','exports='+saved.length+'|toast='+txt('.toast span'));
$('#pop').close();
// the Export button on the Expenses screen opens the same sheet
db.timer=null;moneyOpen();c16('#money [data-x=mexport]');put('XP-from-expenses-screen','sheet='+(txt('#pop h2'))+'|popOpen='+$('#pop').open);$('#pop').close();$('#money').close();
// nothing to export at all
db.money=[];c16('#menubtn');c16('#drawer [data-x=d-export]');c16('#pop [data-x=xdo][data-v=year]');await sl(60);put('XP-nothing','exports='+saved.length+'|toast='+txt('.toast span'));$('#pop').close();
// the browser download path runs without error (a file is created and clicked)
saveText=realSave;let clicked=0;const oc=HTMLAnchorElement.prototype.click;HTMLAnchorElement.prototype.click=function(){clicked++;put('XP-download','name='+this.download+'|href='+this.href.slice(0,5))};await saveText('test.csv','a,b');HTMLAnchorElement.prototype.click=oc;put('XP-download-clicked',clicked);
db.money=[];
}catch(e){put('ERROR16',String(e&&e.stack||e))}
try{
const c17=q=>{const e=document.querySelector(q);if(!e)throw new Error('no '+q);e.click()},sl=ms=>new Promise(r=>setTimeout(r,ms)),txt=q=>(document.querySelector(q)||{}).textContent;
const setv=(sel,v)=>{const e=$(sel);e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}))};
document.querySelectorAll('dialog[open]').forEach(d=>d.close());document.querySelectorAll('.toast').forEach(x=>x.remove());
const t=today();
const reset=()=>{db.money=[];db.plans=[];db.accounts=[{id:'main',name:'Main account',icon:'💰',open:0}];db.moneyAcc='all';db.lastAcc='main';db.currency='Rs.'};
reset();
// ---------------- accounts ----------------
moneyOpen();put('AC-single-no-popup','popOpen='+$('#pop').open+'|bar='+txt('.accbar b.grow')+'|noAccountRow='+!document.querySelector('#money [data-x=mformacc]'));
c17('#money [data-x=macc]');put('AC-sheet','open='+$('#pop').open+'|rows='+document.querySelectorAll('#pop .accpick').length+'|hasAll='+/All accounts/.test($('#pop').textContent)+'|new='+!!document.querySelector('#pop [data-v=new]'));
c17('#pop [data-x=accedit][data-v=new]');setv('#afname','HDFC savings');setv('#afopen','5,000');c17('#pop [data-x=accicon][data-v="🏦"]');
put('AC-editor','name='+$('#afname').value+'|open='+$('#afopen').value+'|icon='+document.querySelector('#pop .chipb.sel').textContent);
c17('#pop [data-x=accsave]');
put('AC-created','accounts='+db.accounts.map(a=>a.icon+a.name+':'+a.open).join(',')+'|scope='+(accById(db.moneyAcc)||{}).name+'|bar='+txt('.accbar').replace(/s+/g,' ').trim());
// entries go to the account you are working in; no account row when one is selected
setv('#mamt','100');setv('#mnote','Breakfast');c17('#money [data-x=madd]');
put('AC-add-to-selected','acc='+accName(db.money[0].acc)+'|accountRow='+!!document.querySelector('#money [data-x=mformacc]')+'|balance='+accBalance(db.accounts[1].id)+'|bar='+txt('.accbar .bal'));
// All accounts: an account row appears and picks where it goes
c17('#money [data-x=macc]');c17('#pop [data-x=accpick][data-v=all]');
put('AC-all-accounts','scope='+db.moneyAcc+'|row='+document.querySelectorAll('#money [data-x=mformacc]').length+' chips|bar='+txt('.accbar b.grow'));
c17('#money [data-x=mformacc][data-v=main]');setv('#mamt','40');setv('#mnote','Tea');c17('#money [data-x=madd]');
put('AC-add-to-chosen','acc='+accName(db.money[1].acc)+'|lastAcc='+accName(db.lastAcc));
put('AC-balances','main='+accBalance('main')+'|hdfc='+accBalance(db.accounts[1].id)+'|all='+totalBalance());
// scope filters tiles, stats and entries
c17('#money [data-x=macc]');c17('#pop [data-x=accpick][data-v="'+db.accounts[1].id+'"]');
put('AC-scoped-tiles','today='+[...document.querySelectorAll('#money .mtile')[0].querySelectorAll('b')].map(b=>b.textContent).join(','));
c17('#money [data-x=mtab][data-v=entries]');put('AC-scoped-entries','count='+document.querySelectorAll('#money .mtx').length+'|first='+txt('#money .mtx b'));
c17('#money [data-x=mtab][data-v=add]');
// opening Expenses with several accounts asks which one
$('#money').close();moneyOpen();put('AC-popup-on-open','popOpen='+$('#pop').open+'|title='+txt('#pop h2')+'|balances='+[...document.querySelectorAll('#pop .accpick')].map(b=>b.textContent.replace(/s+/g,' ').trim()).join(' ; '));
c17('#pop [data-x=accpick][data-v=all]');
// export follows the account
const saved=[];const realSave=saveText;saveText=async(n,tx)=>{saved.push({n,tx})};
c17('#money [data-x=macc]');c17('#pop [data-x=accpick][data-v="'+db.accounts[1].id+'"]');c17('#money [data-x=mexport]');
put('AC-export-sheet','accountChips='+[...document.querySelectorAll('#pop [data-x=xall]')].map(b=>b.textContent+(b.classList.contains('sel')?'*':'')).join('/'));
c17('#pop [data-x=xdo][data-v=today]');await sl(60);const rowsOf=tx=>tx.slice(1).split(String.fromCharCode(13,10)).filter(Boolean).slice(1);
put('AC-export-scoped','rows='+rowsOf(saved[0].tx).length+'|'+rowsOf(saved[0].tx)[0]);
c17('#money [data-x=mexport]');c17('#pop [data-x=xall][data-v="1"]');c17('#pop [data-x=xdo][data-v=today]');await sl(60);put('AC-export-all','rows='+rowsOf(saved[1].tx).length);saveText=realSave;
// rename, duplicate names, delete (entries move) and undo
c17('#money [data-x=macc]');c17('#pop [data-x=accedit][data-v="'+db.accounts[1].id+'"]');setv('#afname','Main account');c17('#pop [data-x=accsave]');put('AC-duplicate-name',txt('.toast span')+'|names='+db.accounts.map(a=>a.name).join(','));
setv('#afname','HDFC Bank');c17('#pop [data-x=accsave]');put('AC-renamed',db.accounts[1].name);
const hid=db.accounts[1].id;c17('#money [data-x=macc]');c17('#pop [data-x=accedit][data-v="'+hid+'"]');c17('#pop [data-x=accdel]');await sl(150);
put('AC-delete-asks',$('#ask').open+'|'+txt('#ask p'));c17('#ask button[value="1"]');await sl(300);
put('AC-deleted','accounts='+db.accounts.length+'|entriesOnMain='+db.money.filter(e=>e.acc==='main').length+'|of='+db.money.length+'|scope='+db.moneyAcc+'|undo='+!!document.querySelector('.toast.act button'));
document.querySelector('.toast.act button').click();put('AC-delete-undo','accounts='+db.accounts.length+'|hdfcEntries='+db.money.filter(e=>e.acc===hid).length);
$('#money').close();
// ---------------- tiles never overflow ----------------
reset();db.money=[{id:'big1',type:'out',amt:12345678.9,note:'Land',cat:'Other',via:'Bank',date:t,ts:1,acc:'main',rid:'',due:''},{id:'big2',type:'in',amt:987654321.5,note:'Sale',cat:'Other',via:'Bank',date:t,ts:2,acc:'main',rid:'',due:''}];
moneyOpen();const clipped=sel=>[...document.querySelectorAll(sel)].filter(b=>b.scrollWidth>b.clientWidth+1||b.getBoundingClientRect().right>b.closest('.mtile,.mtot>div').getBoundingClientRect().right+1).length;
put('TL-tiles-fit','texts='+[...document.querySelectorAll('#money .mtile b')].map(b=>b.textContent).join(',')+'|clipped='+clipped('#money .mtile b')+'|symbols='+[...document.querySelectorAll('#money .mtile .sym')].map(i=>i.getAttribute('aria-label')).join(',')+'|noWords='+!/Spent|Received/.test(txt('#money .mtiles')));
c17('#money [data-x=mtab][data-v=stats]');put('TL-stats-fit','texts='+[...document.querySelectorAll('#money .mtot b')].map(b=>b.textContent).join(',')+'|clipped='+clipped('#money .mtot b')+'|symbols='+[...document.querySelectorAll('#money .mtot .sym')].map(i=>i.getAttribute('aria-label')).join(','));
$('#money').close();
// ---------------- recurring payments ----------------
reset();moneyOpen();c17('#money [data-x=mtab][data-v=plans]');put('RC-empty','tab='+document.querySelector('#money [data-x=mtab].sel').textContent+'|hint='+/repeat/.test(txt('#money .mstats'))+'|new='+!!document.querySelector('#money [data-x=plan-new]'));
c17('#money [data-x=plan-new]');
put('RC-editor','title='+txt('#pop h2')+'|freqs='+[...document.querySelectorAll('#pop [data-x=pffreq]')].map(b=>b.textContent).join('/')+'|cat='+document.querySelector('#pop [data-x=pfcat].sel').dataset.v+'|via='+document.querySelector('#pop [data-x=pfvia].sel').dataset.v+'|freq='+document.querySelector('#pop [data-x=pffreq].sel').dataset.v);
c17('#pop [data-x=pfsave]');put('RC-validate-name',txt('.toast span'));
setv('#pfname','Savings trust');c17('#pop [data-x=pfsave]');put('RC-validate-amount',txt('.toast span'));
setv('#pfamt','500');const pd=$('#pfdate');pd.value=add(t,-14);pd.dispatchEvent(new Event('change',{bubbles:true}));put('RC-start-set',txt('#pop [data-x=pfdatepick]'));
c17('#pop [data-x=pfsave]');await sl(100);
put('RC-saved','plans='+db.plans.length+'|'+JSON.stringify((({name,amt,every,start,cat,via,auto})=>({name,amt,every,startOk:start===add(t,-14),cat,via,auto}))(db.plans[0]))+'|tab='+mv.tab+'|popClosed='+!$('#pop').open);
put('RC-card','text='+txt('#money .plan').replace(/s+/g,' ').trim()+'|isdue='+!!document.querySelector('#money .plan.isdue'));
c17('#money [data-x=mtab][data-v=add]');put('RC-banner','text='+txt('#money .dueban b')+'|rows='+document.querySelectorAll('#money .duerow').length+'|seeAll='+!!document.querySelector('#money .dueban .linkbtn'));
c17('#money .duerow [data-x=plan-pay]');
put('RC-paid-banner','entries='+db.money.length+'|e='+JSON.stringify((({amt,note,cat,via,rid,due,date})=>({amt,note,cat,via,ridOk:rid===db.plans[0].id,due:due===add(t,-14),paidToday:date===t}))(db.money[0]))+'|toast='+txt('.toast span')+'|bannerNow='+txt('#money .dueban b'));
put('RC-counts-in-stats','spent='+moneyStats(t.slice(0,7)+'-01',t.slice(0,7)+'-31').out);
c17('#money [data-x=mtab][data-v=plans]');c17('#money [data-x=plan-open]');
put('RC-detail','open='+$('#pop').open+'|totals='+[...document.querySelectorAll('#pop .mtot b')].map(b=>b.textContent).join(',')+'|rows='+[...document.querySelectorAll('#pop .occ')].map(o=>o.className.replace('occ ','')).join(','));
c17('#pop .occ.due [data-x=plan-skip]');put('RC-skip','states='+[...document.querySelectorAll('#pop .occ')].map(o=>o.className.replace('occ ','')).join(',')+'|skips='+db.plans[0].skips.length);
c17('#pop .occ.skipped [data-x=plan-unskip]');put('RC-unskip','states='+[...document.querySelectorAll('#pop .occ')].map(o=>o.className.replace('occ ','')).join(','));
c17('#pop .occ.paid [data-x=plan-unpay]');put('RC-unpay','entries='+db.money.length+'|states='+[...document.querySelectorAll('#pop .occ')].map(o=>o.className.replace('occ ','')).join(','));
c17('#pop [data-x=plan-skipall]');put('RC-skip-overdue','states='+[...document.querySelectorAll('#pop .occ')].map(o=>o.className.replace('occ ','')).join(',')+'|nextShown='+/Next|Fri|Mon|Tue|Wed|Thu|Sat|Sun/.test(txt('#pop .mtot')));
// pay the coming one early
c17('#pop .occ.upcoming [data-x=plan-pay]');put('RC-pay-early','entries='+db.money.length+'|due='+(db.money[db.money.length-1]||{}).due+'|isFuture='+((db.money[db.money.length-1]||{}).due>t));
// automatic plan records itself on the due dates
$('#pop').close();c17('#money [data-x=plan-new]');setv('#pfname','Auto saver');setv('#pfamt','250');const pd2=$('#pfdate');pd2.value=add(t,-7);pd2.dispatchEvent(new Event('change',{bubbles:true}));
const ac=$('#pfauto');ac.checked=true;ac.dispatchEvent(new Event('change',{bubbles:true}));put('RC-auto-hint',txt('#pop .muted'));c17('#pop [data-x=pfsave]');await sl(150);
const au=db.money.filter(e=>e.note==='Auto saver');put('RC-auto-posted','entries='+au.map(e=>e.due===add(t,-7)?'d-7':e.due===t?'today':e.due).join(',')+'|dated on due dates='+au.every(e=>e.date===e.due)+'|toast='+txt('.toast span'));
autoPostPlans();put('RC-auto-idempotent',db.money.filter(e=>e.note==='Auto saver').length);
// scoped to an account, and deleting keeps the history
const before=db.money.length;c17('#money [data-x=mtab][data-v=plans]');
const pid=db.plans[0].id;$('#money').close();c17('[data-a=settings]');$('#set').close();
db.plans[0].acc='main';moneyOpen();c17('#money [data-x=mtab][data-v=plans]');
const delId=db.plans[0].id;moneyAct('plan-del','',delId);await sl(150);c17('#ask button[value="1"]');await sl(300);
put('RC-delete-keeps-history','plans='+db.plans.length+'|entries='+db.money.length+'|same='+(db.money.length===before));
$('#money').close();db.money=[];reset();
}catch(e){put('ERROR17',String(e&&e.stack||e))}
try{
const c18=q=>{const e=document.querySelector(q);if(!e)throw new Error('no '+q);e.click()},sl=ms=>new Promise(r=>setTimeout(r,ms)),txt=q=>(document.querySelector(q)||{}).textContent;
document.querySelectorAll('dialog[open]').forEach(d=>d.close());document.querySelectorAll('.toast').forEach(x=>x.remove());
const t=today(),keep=db.items,keepSR=db.swipeR,keepSL=db.swipeL;
const mk=(id,o)=>Object.assign({id,title:'T '+id,icon:'i:star',color:'#9B9B9B',type:'check',repeat:'once',date:t,target:1,log:{},sd:{},days:[],subs:[],cat:'',skips:[],pauses:[]},o);
const seedItems=()=>[mk('h1',{repeat:'daily',title:'Hab'}),mk('t1',{}),mk('t2',{}),mk('s1',{slot:true,time:'10:00',dur:'30'}),mk('n1',{note:true})];
db.items=seedItems();
const ptr=(el,type,x,y)=>el.dispatchEvent(new PointerEvent(type,{bubbles:true,cancelable:true,clientX:x,clientY:y,pointerId:5,pointerType:'touch',isPrimary:true}));
const swipe=(el,dx)=>{ptr(el,'pointerdown',300,300);ptr(el,'pointermove',300+dx/2,302);ptr(el,'pointermove',300+dx,304);ptr(el,'pointerup',300+dx,304)};
// ---------------- swipe between Timeline and All tasks ----------------
tab='Tasks';view='Timeline';render();
swipe($('#main .tabs'),-200);put('SN-left-on-header','view='+view);
swipe($('#main .tabs'),-200);put('SN-left-at-end','view='+view);
swipe($('#main .tabs'),200);put('SN-right-back','view='+view);
swipe($('#main .tabs'),-30);put('SN-short-swipe-ignored','view='+view);
db.swipeR='none';db.swipeL='none';render();swipe(document.querySelector('.swipe')||$('#main .tabs'),-200);put('SN-card-no-action-navigates','view='+view+'|cardFound='+!!document.querySelector('.swipe'));
view='Timeline';db.swipeL='next';render();const ci=db.items.length;const card=document.querySelector('.swipe');if(card){swipe(card,-200);await sl(400)}put('SN-card-with-action-keeps-view','view='+view);
db.swipeR=keepSR;db.swipeL=keepSL;db.items=keep;view='Timeline';tab='Habits';sub='Today';render();
sub='Today';swipe($('#main'),-200);put('SN-habits-still-swipe','sub='+sub);sub='Today';render();
// ---------------- clear data ----------------
db.items=seedItems();render();c18('[data-a=settings]');c18('[data-x=clearsheet]');
put('CL-sheet',[...document.querySelectorAll('#pop .clrow')].map(b=>b.textContent.split(' ').join('_')+(b.disabled?'(off)':'')).join(' | '));
const hab=db.items.filter(i=>i.repeat!=='once').length;c18('#pop [data-x=clear][data-v=habits]');await sl(60);
put('CL-ask','open='+$('#ask').open+'|title='+txt('#ask h3'));c18('#ask button[value=""]');await sl(60);put('CL-cancel-keeps',db.items.filter(i=>i.repeat!=='once').length===hab);
c18('[data-x=clearsheet]');c18('#pop [data-x=clear][data-v=habits]');await sl(60);c18('#ask button[value="clear"]');await sl(120);
put('CL-habits-cleared','habits='+db.items.filter(i=>i.repeat!=='once').length+'|tasksKept='+db.items.filter(i=>i.repeat==='once').length+'|toast='+txt('.toast span'));
c18('.toast.act button');put('CL-undo','habits='+db.items.filter(i=>i.repeat!=='once').length);
// expenses per account
db.accounts=[{id:'main',name:'Main account',icon:'💰',open:0},{id:'hd',name:'HDFC',icon:'🏦',open:0}];db.money=[{id:'m1',type:'out',amt:10,note:'a',cat:'Food',via:'Cash',date:t,ts:1,acc:'main'},{id:'m2',type:'out',amt:20,note:'b',cat:'Food',via:'Cash',date:t,ts:2,acc:'hd'},{id:'m3',type:'out',amt:30,note:'c',cat:'Food',via:'Cash',date:t,ts:3,acc:'hd'}];
c18('[data-x=clearsheet]');put('CL-account-rows',[...document.querySelectorAll('#pop .clrow')].filter(b=>/money/.test(b.dataset.v)).map(b=>b.dataset.v+'='+b.querySelector('b').textContent).join(','));
c18('#pop [data-x=clear][data-v="money:hd"]');await sl(60);put('CL-ask-account',txt('#ask h3'));c18('#ask button[value="clear"]');await sl(120);
put('CL-account-cleared','left='+db.money.map(e=>e.id).join(',')+'|accounts='+db.accounts.length);
c18('.toast.act button');put('CL-account-undo','entries='+db.money.length);
c18('[data-x=clearsheet]');c18('#pop [data-x=clear][data-v=all]');await sl(60);put('CL-all-ask',txt('#ask h3'));c18('#ask button[value="clear"]');await sl(120);
put('CL-all-cleared','items='+db.items.length+'|money='+db.money.length+'|accounts='+db.accounts.length+'|currencyKept='+db.currency);c18('.toast.act button');put('CL-all-undo','items>0='+(db.items.length>0)+'|money='+db.money.length);
document.querySelectorAll('dialog[open]').forEach(d=>d.close());
// ---------------- storage and backup-before-clear ----------------
db.items=seedItems();db.money=[{id:'m1',type:'out',amt:10,note:'a',cat:'Food',via:'Cash',date:t,ts:1,acc:'main'}];render();c18('[data-a=settings]');c18('[data-x=storage]');
put('ST-sheet','title='+txt('#pop h2')+'|bar='+!!$('#pop .sbar')+'|rows='+[...document.querySelectorAll('#pop .srow2')].map(r=>r.textContent.split(' ').join('_')).join(',')+'|msg='+txt('#pop p.muted:nth-of-type(2)'));
put('ST-label','val='+txt('#storval')+'|level='+storageInfo().level);
db.money=Array.from({length:17000},(_,n)=>({id:'x'+n,type:'out',amt:1,note:'',cat:'Food',via:'Cash',date:t,ts:n,acc:'main'}));c18('[data-x=close]');c18('[data-x=storage]');
put('ST-warn','level='+storageInfo().level+'|warnText='+!!document.querySelector('#pop p.warn')+'|bar='+document.querySelector('#pop .sbar').className);
db.money=Array.from({length:20000},(_,n)=>({id:'x'+n,type:'out',amt:1,note:'',cat:'Food',via:'Cash',date:t,ts:n,acc:'main'}));put('ST-full','level='+storageInfo().level);
db.money=[{id:'m1',type:'out',amt:10,note:'a',cat:'Food',via:'Cash',date:t,ts:1,acc:'main'}];db.backedUp='';
c18('[data-x=storebackup]');await sl(150);put('ST-backup-now','backedUp='+(db.backedUp===t)+'|toast='+txt('.toast span'));
c18('[data-x=clearsheet]');c18('#pop [data-x=clear][data-v=tasks]');await sl(60);put('CB-choices',[...document.querySelectorAll('#ask button')].map(x=>x.textContent).join(' | '));
db.backedUp='';c18('#ask button[value=backup]');await sl(300);put('CB-backup-then-clear','backedUp='+(db.backedUp===t)+'|tasks='+db.items.filter(i=>i.repeat==="once"&&!i.slot&&!i.note).length+'|toast='+txt('.toast span'));
document.querySelectorAll('dialog[open]').forEach(d=>d.close());
// ---------------- passcode ----------------
const key=s=>{for(const ch of s)c18('#pop [data-x=kpkey][data-v="'+ch+'"]')};
c18('[data-a=settings]');put('PC-label-off',txt('#lockval'));c18('[data-x=lockmenu]');put('PC-menu-off',txt('#pop h2')+'|'+!!$('#pop [data-x=lockon]'));
c18('#pop [data-x=lockon]');put('PC-keypad','keys='+document.querySelectorAll('#pop .key').length+'|dots='+document.querySelectorAll('#pop .pindots i').length+'|title='+txt('#pop h2'));
key('12');put('PC-two-dots',document.querySelectorAll('#pop .pindots i.on').length);key('34');put('PC-confirm-step',txt('#pop .muted'));
key('1239');put('PC-mismatch',txt('#pop .muted')+'|lock='+!!db.lock);
key('1234');key('1234');put('PC-set','lock='+!!db.lock+'|plain='+(JSON.stringify(db.lock).indexOf('1234')<0)+'|label='+txt('#lockval')+'|persisted='+!!JSON.parse(localStorage.getItem('daytrack')).lock+'|toast='+txt('.toast span'));
$('#set').close();$('#pop').close();
db.money=[{id:'m1',type:'out',amt:10,note:'a',cat:'Food',via:'Cash',date:t,ts:1,acc:'main'}];db.accounts=[{id:'main',name:'Main account',icon:'💰',open:0}];
moneyOpen();put('PC-locked','money='+$('#money').open+'|keypad='+!!$('#pop .kp'));
key('0000');put('PC-wrong',txt('#pop .muted')+'|money='+$('#money').open);
key('1234');put('PC-unlocks','money='+$('#money').open+'|keypad='+!!$('#pop .kp'));
$('#money').close();await sl(30);moneyOpen();put('PC-relocks','money='+$('#money').open+'|keypad='+!!$('#pop .kp'));$('#pop').close();
put('PC-drawer-hides-amount',(()=>{drawerSheet();const r=document.querySelector('#drawer').textContent.indexOf('Today Rs')<0;$('#drawer').close();return 'hidden='+r})());
const b=document.createElement('button');b.dataset.x='d-export';document.body.append(b);b.click();put('PC-export-locked','keypad='+!!$('#pop .kp')+'|exportOpen='+!!$('#pop #xfrom'));key('1234');put('PC-export-after-pin','exportOpen='+!!$('#pop #xfrom'));b.remove();$('#pop').close();
// change and turn off (before the lock-out test: a lock-out would refuse even the right code)
db.lock=makeLock('4321');c18('[data-a=settings]');c18('[data-x=lockmenu]');put('PC-menu-on',[...document.querySelectorAll('#pop > button')].map(x=>x.textContent.trim()).join(' | '));
c18('#pop [data-x=lockoff]');key('4321');put('PC-turned-off','lock='+db.lock+'|label='+txt('#lockval'));$('#set').close();$('#pop').close();
db.lock=makeLock('1234');
for(let n=0;n<5;n++){moneyOpen();key('9999')}put('PC-lockout',txt('#pop .muted'));key('1234');put('PC-lockout-blocks-correct','money='+$('#money').open);$('#pop').close();
// the lock-out wears off (virtual time moves on), so use the forgot path to recover
moneyOpen();c18('#pop [data-x=kpforgot]');await sl(60);put('PC-forgot-ask',txt('#ask h3'));c18('#ask button[value="1"]');await sl(120);
put('PC-forgot-result','lock='+db.lock+'|money='+db.money.length+'|accounts='+db.accounts.length+'|items='+(db.items.length>0)+'|toast='+txt('.toast span'));$('#pop').close();
// ---------------- a different amount for one payment ----------------
db.items=keep;db.money=[];db.plans=[{id:'rent',name:'Rent',type:'out',amt:1000,cat:'Bills',via:'UPI',acc:'main',every:'1m',start:add(t,-62),auto:false,skips:[]}];
moneyOpen();planSheet('rent');const occ=[...document.querySelectorAll('#pop [data-x=plan-amt]')].map(x=>x.dataset.v);put('PA-buttons','n='+occ.length);
c18('#pop [data-x=plan-amt]');put('PA-sheet','input='+$('#pamt').value+'|choices='+document.querySelectorAll('#pop [data-x=plan-payamt]').length);
$('#pamt').value='1450';c18('#pop [data-x=plan-payamt][data-v$="|once"]');await sl(80);
put('PA-once','entry='+db.money.map(e=>e.amt+':'+e.rid).join(',')+'|usual='+db.plans[0].amt);
planSheet('rent');c18('#pop [data-x=plan-amt]');$('#pamt').value='1200';c18('#pop [data-x=plan-payamt][data-v$="|always"]');await sl(80);
put('PA-always','amts='+db.money.map(e=>e.amt).join(',')+'|usual='+db.plans[0].amt);
planSheet('rent');c18('#pop [data-x=plan-amt]');$('#pamt').value='0';c18('#pop [data-x=plan-payamt][data-v$="|once"]');await sl(60);put('PA-zero-rejected','entries='+db.money.length+'|toast='+txt('.toast span'));
$('#money').close();db.plans=[];db.money=[];db.lock=null;document.querySelectorAll('dialog[open]').forEach(d=>d.close());tab='Habits';sub='Today';render();
}catch(e){put('ERROR18',String(e&&e.stack||e))}
try{
const c19=q=>{const e=document.querySelector(q);if(!e)throw new Error('no '+q);e.click()},sl=ms=>new Promise(r=>setTimeout(r,ms)),txt=q=>(document.querySelector(q)||{}).textContent;
document.querySelectorAll('dialog[open]').forEach(d=>d.close());document.querySelectorAll('.toast').forEach(x=>x.remove());
const vis=q=>{const e=document.querySelector(q);return !!e&&e.offsetParent!==null&&getComputedStyle(e).display!=='none'};
const keepItems=db.items;
// ---------------- recurring payment: starting amount ----------------
db.plans=[];db.money=[];moneyOpen();mv.tab='plans';moneyRender();c19('[data-x=plan-new]');
put('IN-field','value='+$('#pfinit').value+'|label='+txt('#pop .lbl:nth-of-type(2)'));
$('#pfname').value='Trust';$('#pfamt').value='500';$('#pfinit').value='1500';$('#pfinit').dispatchEvent(new Event('input',{bubbles:true}));c19('[data-x=pfsave]');await sl(80);
put('IN-saved','init='+(db.plans[0]||{}).init+'|amt='+(db.plans[0]||{}).amt);
planSheet(db.plans[0].id);put('IN-total-detail',txt('#pop .mtot div:nth-child(2) b')+'|'+(txt('#pop p.muted')||'').slice(0,40));$('#pop').close();
c19('[data-x=plan-new]');$('#pfname').value='Bad';$('#pfamt').value='5';$('#pfinit').value='-3';c19('[data-x=pfsave]');put('IN-negative-rejected','plans='+db.plans.length+'|toast='+txt('.toast span'));$('#pop').close();
db.plans=[];$('#money').close();
// ---------------- Plan this slot: Note shows the notes box ----------------
db.items=[];tab='Plan';render();slot('08:00');
put('SL-before','notes='+vis('#extras textarea[name=notes]')+'|noteonly='+vis('input[name=note]'));
c19('#what input[value=note]');put('SL-note-chosen','notes='+vis('#extras textarea[name=notes]')+'|subs='+vis('#extras .sublist')+'|placeholder='+$('#form [name=title]').placeholder);
c19('#what input[value=task]');put('SL-task-chosen','notes='+vis('#extras textarea[name=notes]'));
c19('#what input[value=note]');$('#form [name=title]').value='Went for a walk';$('#form [name=notes]').value='Felt great, 5 km';$('#form').requestSubmit?.();await sl(120);
const ni=db.items.find(i=>i.title==='Went for a walk');put('SL-note-saved',ni?('note='+ni.note+'|notes='+ni.notes+'|slot='+ni.slot):'not saved');
// editing it: the note-only switch is offered
if(ni){open(ni);put('SL-edit-switch','visible='+vis('input[name=note]')+'|checked='+$('#form [name=note]').checked+'|isSwitch='+$('#form [name=note]').classList.contains('tg'));dlg.close()}
db.items=[{id:'z',title:'Z',icon:'i:star',color:'#9B9B9B',type:'check',repeat:'once',date:today(),target:1,log:{},sd:{},days:[],subs:[],cat:'',skips:[],pauses:[]}];render();open(db.items[0]);put('SL-edit-task-no-switch','visible='+vis('input[name=note]'));dlg.close();
db.items=keepItems;tab='Habits';sub='Today';render();
}catch(e){put('ERROR19',String(e&&e.stack||e))}
try{
// ---------------- fuzz: click every visible control on every screen, look for exceptions ----------------
const sl=ms=>new Promise(r=>setTimeout(r,ms)),t=today();
document.querySelectorAll('dialog[open]').forEach(d=>d.close());document.querySelectorAll('.toast').forEach(x=>x.remove());
const rich=()=>{db.accounts=[{id:'main',name:'Main account',icon:'💰',open:500},{id:'hd',name:'HDFC savings',icon:'🏦',open:5000}];
 db.money=[];const cats=['Food','Travel','Bills'];for(let n=0;n<14;n++)db.money.push({id:'f'+n,type:n%5===4?'in':'out',amt:50+n*13,note:'n'+n,cat:cats[n%3],via:'UPI',date:add(t,-n),ts:n,acc:n%2?'hd':'main'});
 db.plans=[{id:'pr',name:'Rent',type:'out',amt:1000,init:200,cat:'Bills',via:'UPI',acc:'main',every:'1m',start:add(t,-45),auto:false,skips:[]},{id:'pw',name:'Week',type:'out',amt:300,cat:'Savings',via:'UPI',acc:'hd',every:'1w',start:add(t,-10),auto:true,skips:[]}];db.moneyAcc='all';db.lastAcc='main';
 db.items.push(mkf('fa1',{repeat:'daily',avoid:true,title:'Fast food',log:{[add(t,-2)]:1}}),mkf('fa2',{repeat:'daily',type:'measure',avoid:true,target:3,unit:'cups',title:'Coffee',log:{[t]:2,[add(t,-1)]:4},cravings:{[t]:1}}))};
const mkf=(id,o)=>Object.assign({id,title:'F '+id,icon:'i:star',color:'#78b0ff',type:'check',repeat:'once',date:t,target:1,log:{},sd:{},days:[],subs:['a','b'],cat:'',skips:[],pauses:[],notes:'some notes',priority:'2'},o);
const lg={};for(let n=0;n<20;n++)lg[add(t,-n)]=1+n%3;
db.items=[mkf('fh1',{repeat:'daily',type:'measure',target:3,unit:'km',log:lg,title:'Run'}),mkf('fh2',{repeat:'daily',log:lg,title:'Read'}),mkf('fh3',{repeat:'week',times:3,log:lg,title:'Gym'}),mkf('fh4',{repeat:'days',days:[0,2,4],title:'Walk'}),mkf('ft1',{time:'10:00',dur:'30',remind:'5'}),mkf('ft2',{date:add(t,1)}),mkf('ft3',{date:add(t,-2)}),mkf('fs1',{slot:true,time:'12:00',dur:'60'}),mkf('fn1',{note:true,time:'15:00'}),mkf('ft4',{recur:'1w',date:t,title:'Weekly'})];db.archive=[mkf('fa1',{title:'Old'})];
const base=JSON.stringify(db);
const reset=()=>{db=JSON.parse(base);rich();document.querySelectorAll('dialog[open]').forEach(d=>d.close());document.querySelectorAll('.toast').forEach(x=>x.remove());mf.plan='';mf.edit=null;q='';cat=''};
const anyItem=()=>db.items.find(i=>i.repeat==='once'&&!i.slot&&!i.note)||db.items[0],hab=()=>db.items.find(i=>i.repeat!=='once');
const states=[
 ['habits-today',()=>{tab='Habits';sub='Today';render()}],['habits-measure',()=>{tab='Habits';sub='Measure';render()}],['habits-tick',()=>{tab='Habits';sub='Tick';render()}],['habits-weekly',()=>{tab='Habits';sub='Weekly';render()}],
 ['plan',()=>{tab='Plan';render()}],['tasks-timeline',()=>{tab='Tasks';view='Timeline';render()}],['tasks-all',()=>{tab='Tasks';view='All tasks';render()}],
 ['settings',()=>{tab='Habits';render();$('#set').showModal()}],['drawer',()=>{tab='Habits';render();drawerSheet()}],
 ['money-add',()=>{moneyOpen();mv.tab='add';moneyRender()}],['money-stats',()=>{moneyOpen();mv.tab='stats';moneyRender()}],['money-entries',()=>{moneyOpen();mv.tab='entries';moneyRender()}],['money-plans',()=>{moneyOpen();mv.tab='plans';moneyRender()}],
 ['acc-sheet',()=>{moneyOpen();accountSheet()}],['plan-detail',()=>{moneyOpen();planSheet('pr')}],['plan-edit',()=>{moneyOpen();planEditSheet('pr')}],['export',()=>{moneyOpen();exportSheet(true)}],
 ['timer',()=>{timerStart('Fuzz','');timerSheet()}],['task-menu',()=>{tab='Tasks';render();menuSheet(anyItem())}],['habit-menu',()=>{tab='Habits';render();menuSheet(hab())}],
 ['task-form',()=>{tab='Tasks';render();open(null,'once')}],['habit-form',()=>{tab='Habits';sub='Today';render();open(null)}],['edit-habit',()=>{tab='Habits';render();open(hab())}],['edit-task',()=>{tab='Tasks';render();open(anyItem())}],
 ['slot-form',()=>{tab='Plan';render();slot('09:00')}],['day-card',()=>{tab='Plan';render();dayCardSheet(t)}], ['clear',()=>{render();$('#set').showModal();clearSheet()}],['storage',()=>{render();$('#set').showModal();storageSheet()}],['lock-menu',()=>{render();$('#set').showModal();lockMenu()}],['themes',()=>{render();$('#set').showModal();themesSheet()}],
];
let clicks=0;const bad=[];
const desc=e=>e.tagName.toLowerCase()+[...e.attributes].filter(a=>/^data-/.test(a.name)).map(a=>'['+a.name+'='+a.value.slice(0,18)+']').join('')+':'+(e.textContent||'').trim().slice(0,14);
const skip=e=>e.matches('input[type=file],[data-x=kpforgot],[data-x=close],[data-a=shut]')||e.closest('.toast');
for(const [name,setup] of states){
 let n=0;
 for(let i=0;i<150;i++){
  reset();try{setup()}catch(e){bad.push(name+' setup: '+e.message);break}
  const els=[...document.querySelectorAll('[data-a],[data-x],[data-q],[data-w],#add,#menubtn,.tcard,.swipe,[data-grip]')].filter(e=>!skip(e)&&e.offsetParent!==null&&!e.disabled);
  if(i>=els.length)break;n++;
  const el=els[i],before=errs.length,d=desc(el);
  try{el.click()}catch(e){bad.push(name+' > '+d+' THROW '+e.message)}
  await sl(8);clicks++;
  if(errs.length>before)bad.push(name+' > '+d+' ERR '+errs.slice(before).join(' / ').slice(0,200));
 }
 put('FZ-'+name,n);
}
reset();document.querySelectorAll('dialog[open]').forEach(d=>d.close());tab='Habits';sub='Today';render();db=JSON.parse(base);
// a long random walk through the app without resetting, to catch bugs that need a particular sequence
let sd=12345;const rnd=()=>{sd=(sd*1664525+1013904223)>>>0;return sd/4294967296};
reset();tab='Habits';sub='Today';render();let steps=0;const wbad=[];
for(;steps<600;steps++){
 const els=[...document.querySelectorAll('[data-a],[data-x],[data-q],[data-w],#add,#menubtn,.tcard,[data-grip]')].filter(e=>!skip(e)&&e.offsetParent!==null&&!e.disabled);
 if(!els.length||rnd()<.12){document.querySelectorAll('dialog[open]').forEach(d=>d.close());if(rnd()<.4){tab=['Habits','Plan','Tasks'][Math.floor(rnd()*3)];render()}continue}
 const el=els[Math.floor(rnd()*els.length)],before=errs.length,d=desc(el);
 try{el.click()}catch(e){wbad.push('step '+steps+' > '+d+' THROW '+e.message)}
 await sl(5);if(errs.length>before)wbad.push('step '+steps+' > '+d+' ERR '+errs.slice(before).join(' / ').slice(0,200));
 if(steps%80===79){db.items.length||(db.items=JSON.parse(base).items);render()}
}
put('FZ-walk',wbad.length?wbad.join(' || '):'none after '+steps+' steps');
put('FZ-clicks',clicks);put('FZ-bad',bad.length?bad.join(' || '):'none');
}catch(e){put('ERROR20',String(e&&e.stack||e))}
try{
// ---------------- week strip: a dot on days that have a note ----------------
const t=today(),keepI=db.items;const mkn=(id,o)=>Object.assign({id,title:'N '+id,icon:'i:star',color:'#9B9B9B',type:'check',repeat:'once',date:t,target:1,log:{},sd:{},days:[],subs:[],cat:'',skips:[],pauses:[]},o);
db.items=[mkn('a1',{note:true,date:t,time:'09:00'}),mkn('a2',{date:add(t,1),notes:'remember this'}),mkn('a3',{date:add(t,2),notes:'   '}),mkn('a4',{date:add(t,3)}),mkn('h',{repeat:'daily',notes:'habit note'})];
sel=t;tab='Plan';render();
const dots=[...document.querySelectorAll('.g button[data-a=day]')].map(b=>b.dataset.v+':'+(b.querySelector('.ndot')?1:0)).filter(x=>true);
const dayDot=d=>{const b=document.querySelector('.g button[data-v="'+d+'"]');return b?(b.querySelector('.ndot')?1:0):'x'};
put('ND-dots','today='+dayDot(t)+'|plusOneWithNotes='+dayDot(add(t,1))+'|blankNotes='+dayDot(add(t,2))+'|noNotes='+dayDot(add(t,3))+'|label='+((document.querySelector('.g button[data-v="'+t+'"]')||{}).getAttribute('aria-label')||''));
db.items=keepI;tab='Habits';sub='Today';render();
}catch(e){put('ERROR21',String(e&&e.stack||e))}
try{
// ---------------- swipe: Plan days and Expenses tabs ----------------
const sl=ms=>new Promise(r=>setTimeout(r,ms)),t=today();
const ptr=(el,type,x,y)=>el.dispatchEvent(new PointerEvent(type,{bubbles:true,cancelable:true,clientX:x,clientY:y,pointerId:7,pointerType:'touch',isPrimary:true}));
const swipe=(el,dx,dy)=>{dy=dy||2;ptr(el,'pointerdown',300,300);ptr(el,'pointermove',300+dx/2,300+dy/2);ptr(el,'pointermove',300+dx,300+dy);ptr(el,'pointerup',300+dx,300+dy)};
document.querySelectorAll('dialog[open]').forEach(d=>d.close());
sel=t;tab='Plan';render();const hd=()=>$('#main');
swipe($('#main h3')||$('#main'),-200);put('SW-plan-next-day','sel='+(sel===add(t,1)?'tomorrow':sel));
swipe($('#main h3')||$('#main'),200);swipe($('#main h3')||$('#main'),200);put('SW-plan-prev-days','sel='+(sel===add(t,-1)?'yesterday':sel));
swipe($('#main h3')||$('#main'),-200,150);put('SW-plan-diagonal-ignored','sel='+(sel===add(t,-1)?'unchanged':sel));
sel=t;tab='Habits';sub='Today';render();
db.accounts=[{id:'main',name:'Main account',icon:'💰',open:0}];moneyOpen();mv.tab='add';moneyRender();
swipe($('#money .mtiles')||$('#money'),-200);put('SW-money-next','tab='+mv.tab);
swipe($('#money'),-200);swipe($('#money'),-200);swipe($('#money'),-200);put('SW-money-end','tab='+mv.tab);
swipe($('#money'),200);put('SW-money-back','tab='+mv.tab);
mv.tab='add';moneyRender();const inp=$('#money input');if(inp){swipe(inp,-200);put('SW-money-input-ignored','tab='+mv.tab)}
$('#money').close();tab='Habits';sub='Today';render();
}catch(e){put('ERROR22',String(e&&e.stack||e))}
try{
// ---------------- calendar picker dots and switches ----------------
const t=today(),keepI=db.items;
const mkc=(id,o)=>Object.assign({id,title:'C '+id,icon:'i:star',color:'#9B9B9B',type:'check',repeat:'once',date:t,target:1,log:{},sd:{},days:[],subs:[],cat:'',skips:[],pauses:[]},o);
document.querySelectorAll('dialog[open]').forEach(d=>d.close());
db.items=[mkc('c1',{note:true,date:add(t,3)}),mkc('c2',{date:add(t,5),notes:'text'}),mkc('c3',{date:add(t,6)})];
sel=t;tab='Plan';render();choose($('#jump'));
const cal=[...document.querySelectorAll('#opt .cal button')];const hasDot=d=>{const b=cal.find(x=>x.dataset.v===d);return b?(b.querySelector('.ndot')?1:0):'x'};
put('CAL-dots','n='+document.querySelectorAll('#opt .cal .ndot').length+'|d3='+hasDot(add(t,3))+'|d5='+hasDot(add(t,5))+'|d6='+hasDot(add(t,6))+'|dot is first corner='+(document.querySelector('#opt .cal .ndot')?getComputedStyle(document.querySelector('#opt .cal .ndot')).position:''));
$('#opt').close();
// the week-strip dot sits in a corner
const dt=document.querySelector('.g button[data-v="'+add(t,3)+'"] .ndot');put('CAL-strip-dot',dt?('pos='+getComputedStyle(dt).position+'|top='+getComputedStyle(dt).top+'|right='+getComputedStyle(dt).right):'none');
// switches: words left, switch right, pill-shaped
db.items=keepI;tab='Habits';render();open(null);const sw=$('#form [name=recurfrom]');const lab=sw.closest('label');
put('SWT-structure','label='+lab.className+'|firstChild='+lab.firstElementChild.tagName+'|lastChild='+lab.lastElementChild.tagName+'|checkbox='+sw.type);
dlg.close();
db.items=keepI;tab='Habits';sub='Today';render();
}catch(e){put('ERROR23',String(e&&e.stack||e))}
try{
// ---------------- habits to avoid ----------------
const c24=q=>{const e=document.querySelector(q);if(!e)throw new Error('no '+q);e.click()},sl=ms=>new Promise(r=>setTimeout(r,ms)),txt=q=>(document.querySelector(q)||{}).textContent;
const t=today(),keepI=db.items;
const vis=q=>{const e=document.querySelector(q);return !!e&&e.offsetParent!==null};
document.querySelectorAll('dialog[open]').forEach(d=>d.close());document.querySelectorAll('.toast').forEach(x=>x.remove());
db.items=[];tab='Habits';sub='Today';render();
put('AV-empty-create',!!document.querySelector('[data-x=newhabit]'));
c24('[data-x=newhabit]');put('AV-chooser',[...document.querySelectorAll('#pop > button')].map(b=>b.textContent.split(String.fromCharCode(10))[0].slice(0,22)).join(' | '));
c24('#pop [data-q=kind][data-v=check]');put('AV-aim',txt('#pop h2')+'|'+[...document.querySelectorAll('#pop [data-x=aim]')].map(b=>b.dataset.v).join(','));
c24('#pop [data-x=aim][data-v=avoid]');put('AV-form-open','open='+$('#dlg').open+'|avoid='+F().avoid.checked+'|type='+F().type.value+'|title='+txt('#ft'));
F().title.value='Fast food';c24('#form [data-w=next]');
put('AV-goal-labels',[...document.querySelectorAll('#goal [data-g]')].filter(b=>b.dataset.g.length>1).map(b=>b.textContent).join(' | ')+'|switch='+vis('#form label.swrow input[name=avoid]'));
c24('#form [data-w=next]');c24('#ok');await sl(80);
const a1=db.items.find(i=>i.title==='Fast food');put('AV-saved',a1?('avoid='+a1.avoid+'|type='+a1.type+'|repeat='+a1.repeat):'none');
put('AV-today-clean','row='+txt('.trow .tmain small')+'|btn='+txt('.trow .slipb')+'|over='+!!document.querySelector('.trow.over')+'|head='+txt('.todayhead b'));
c24('.trow .slipb');await sl(30);put('AV-slipped','log='+a1.log[t]+'|btn='+txt('.trow .slipb')+'|over='+!!document.querySelector('.trow.over')+'|info='+txt('.trow .tmain small'));
c24('.trow .slipb');await sl(30);put('AV-undo-slip','log='+(a1.log[t]||0)+'|btn='+txt('.trow .slipb'));
// measurable avoid
c24('#add');c24('#pop [data-q=kind][data-v=measure]');c24('#pop [data-x=aim][data-v=avoid]');
F().title.value='Coffee';c24('#form [data-w=next]');put('AV-measure-label','label='+(F().target.closest('label').textContent.trim().slice(0,12))+'|goalBtns='+[...document.querySelectorAll('#goal [data-g]')].filter(b=>b.dataset.g.length>1).map(b=>b.textContent).join(','));
F().target.value='3';F().unit.value='cups';c24('#form [data-w=next]');c24('#ok');await sl(80);
const a2=db.items.find(i=>i.title==='Coffee');put('AV-measure-saved',a2?('avoid='+a2.avoid+'|target='+a2.target+'|unit='+a2.unit):'none');
const row2=()=>[...document.querySelectorAll('.trow')].find(r=>/Coffee/.test(r.textContent));
put('AV-measure-row',row2().querySelector('.amt').textContent+'|'+row2().querySelector('.tmain small').textContent);
for(let n=0;n<4;n++){row2().querySelector('[data-a=plus]').click();await sl(20)}
put('AV-over-limit','log='+a2.log[t]+'|amt='+row2().querySelector('.amt').textContent+'|over='+row2().classList.contains('over')+'|info='+row2().querySelector('.tmain small').textContent);
row2().querySelector('[data-a=minus]').click();await sl(20);put('AV-minus','log='+a2.log[t]+'|over='+row2().classList.contains('over'));
// build flow is unchanged
c24('#add');c24('#pop [data-q=kind][data-v=measure]');c24('#pop [data-x=aim][data-v=build]');put('AV-build','avoid='+F().avoid.checked+'|label='+F().target.closest('label').textContent.trim().slice(0,8));$('#dlg').close();
// selected days circles
c24('#add');c24('#pop [data-q=kind][data-v=check]');c24('#pop [data-x=aim][data-v=build]');F().title.value='Walk';c24('#form [data-w=next]');c24('#goal [data-g=days]');
const sp=document.querySelector('#wd span');put('AV-weekday-circles','count='+document.querySelectorAll('#wd span').length+'|w='+Math.round(sp.getBoundingClientRect().width)+'|h='+Math.round(sp.getBoundingClientRect().height));$('#dlg').close();
// editing
open(a1);put('AV-edit','switch='+vis('#form label.swrow input[name=avoid]')+'|checked='+F().avoid.checked);F().avoid.checked=false;$('#ok').click();await sl(60);put('AV-edit-off','avoid='+a1.avoid);open(a1);F().avoid.checked=true;$('#ok').click();await sl(60);put('AV-edit-on','avoid='+a1.avoid);
// the grids
sub='Tick';render();const cell=document.querySelector('.hm2 button[data-d="'+add(t,-1)+'"]');put('AV-tick-cell',cell?('done='+cell.classList.contains('done')):'none');
if(cell){cell.click();await sl(20);put('AV-tick-cell-slip','log='+a1.log[add(t,-1)]+'|done='+document.querySelector('.hm2 button[data-d="'+add(t,-1)+'"]').classList.contains('done'))}
sub='Today';render();
// craving
c24('.trow [data-x=menu]');put('AV-menu-craving',!!document.querySelector('#pop [data-x=craving]'));c24('#pop [data-x=craving]');put('AV-craving','timer='+txt('#qtimer')+'|logged='+JSON.stringify(a1.cravings));
c24('#pop [data-x=craving-done]');put('AV-craving-done',txt('.toast span'));
// icons
open(null);F().avoid.checked=true;picker();put('AV-icons','firstGroup='+(document.querySelector('#icons h3')||{}).textContent+'|count='+document.querySelectorAll('#icons .icons')[0].children.length);kind='e';picker();put('AV-emoji',document.querySelector('#icons').textContent.indexOf('🚬')>=0);kind='i';$('#icons').close();$('#dlg').close();
// only avoid habits: the header
db.items=[a1];render();put('AV-head-only-avoid',txt('.todayhead b'));
// old quit data is converted on load
db.items=[];db.quits=[{id:'oq',title:'Old quit',mode:'free',start:add(t,-5),slips:{}}];repair();put('AV-migrated','items='+db.items.map(i=>i.title+':'+i.avoid).join(',')+'|quits='+('quits' in db));
document.querySelectorAll('dialog[open]').forEach(d=>d.close());db.items=keepI;tab='Habits';sub='Today';render();
}catch(e){put('ERROR24',String(e&&e.stack||e))}
try{
// ---------------- the eye on cards with notes ----------------
const c25=q=>{const e=document.querySelector(q);if(!e)throw new Error('no '+q);e.click()},sl=ms=>new Promise(r=>setTimeout(r,ms)),txt=q=>(document.querySelector(q)||{}).textContent;
const t=today(),keepI=db.items;document.querySelectorAll('dialog[open]').forEach(d=>d.close());document.querySelectorAll('.toast').forEach(x=>x.remove());
const mke=(id,o)=>Object.assign({id,title:'E '+id,icon:'i:star',color:'#9B9B9B',type:'check',repeat:'once',date:t,target:1,log:{},sd:{},days:[],subs:[],cat:'',skips:[],pauses:[]},o);
db.items=[mke('e1',{note:true,notes:'Plain note text'}),mke('e2',{time:'09:00',dur:'30',notes:'Timed task note'}),mke('e3',{notes:'  '}),mke('e4',{})];sel=t;tab='Plan';render();
const eyes=[...document.querySelectorAll('#main [data-x=viewnote]')].map(b=>b.dataset.id);put('EY-eyes','ids='+eyes.join(',')+'|blankNotesNoEye='+(eyes.indexOf('e3')<0)+'|noNotesNoEye='+(eyes.indexOf('e4')<0));
c25('#main [data-x=viewnote][data-id=e1]');put('EY-sheet',txt('#pop h2')+'|'+txt('#pop .noteview')+'|edit='+!!document.querySelector('#pop [data-x=edit]'));
c25('#pop [data-x=edit]');put('EY-edit-opens','dlg='+$('#dlg').open+'|title='+F().title.value);$('#dlg').close();
// saving a note offers View
slot('08:00');F().title.value='Journal';c25('#what input[value=note]');F().notes.value='Dear diary';$('#ok').click();await sl(80);
put('EY-saved-toast',txt('.toast span')+'|action='+txt('.toast button'));c25('.toast button');put('EY-toast-view',txt('#pop h2')+'|'+txt('#pop .noteview'));
// no toast without a note
$('#pop').close();document.querySelectorAll('.toast').forEach(x=>x.remove());slot('11:00');F().title.value='No text';$('#ok').click();await sl(60);put('EY-no-toast',!document.querySelector('.toast'));
// tasks list also has the eye
db.items=[mke('e5',{notes:'On the task card'})];tab='Tasks';view='Timeline';render();put('EY-task-card',!!document.querySelector('.tcard [data-x=viewnote]'));
document.querySelectorAll('dialog[open]').forEach(d=>d.close());db.items=keepI;tab='Habits';sub='Today';render();
}catch(e){put('ERROR25',String(e&&e.stack||e))}
try{
// ---------------- choice buttons, limit per day, round minus, custom repeat ----------------
const c26=q=>{const e=document.querySelector(q);if(!e)throw new Error('no '+q);e.click()},sl=ms=>new Promise(r=>setTimeout(r,ms)),txt=q=>(document.querySelector(q)||{}).textContent;
const t=today(),keepI=db.items;document.querySelectorAll('dialog[open]').forEach(d=>d.close());document.querySelectorAll('.toast').forEach(x=>x.remove());
tab='Habits';sub='Today';render();c26('#add');
put('CH-opts',[...document.querySelectorAll('#pop .opt')].map(b=>b.querySelector('b').textContent+':'+b.querySelector('small').textContent+':'+b.style.getPropertyValue('--o')).join(' | ')+'|tiles='+document.querySelectorAll('#pop .otile').length);
c26('#pop [data-q=kind][data-v=check]');put('CH-aim',[...document.querySelectorAll('#pop .opt b')].map(b=>b.textContent).join(','));
c26('#pop [data-x=aim][data-v=avoid]');F().title.value='Soda';c26('#form [data-w=next]');
put('CH-avoid-yesno-goals',[...document.querySelectorAll('#goal [data-g]')].filter(b=>b.dataset.g.length>1).map(b=>b.textContent).join(' | '));
c26('#goal [data-t7=measure]');put('CH-avoid-measure-goals',[...document.querySelectorAll('#goal [data-g]')].filter(b=>b.dataset.g.length>1).map(b=>b.textContent).join(' | ')+'|atMost='+F().target.closest('label').textContent.trim().slice(0,8));$('#dlg').close();
// an old habit with a limit per day: switching "avoid" on drops it
db.items=[{id:'m1',title:'Water',icon:'i:star',color:'#78b0ff',type:'check',multi:'1',repeat:'daily',date:add(t,-3),target:4,log:{},sd:{},days:[],subs:[],cat:'',skips:[],pauses:[]}];render();
// round minus buttons
db.items.push({id:'m2',title:'Coffee',icon:'i:star',color:'#78b0ff',type:'measure',repeat:'daily',date:add(t,-3),target:3,unit:'cups',log:{},sd:{},days:[],subs:[],cat:'',skips:[],pauses:[],avoid:true});render();
const mins=[...document.querySelectorAll('[data-a=minus]')].map(b=>{const r=b.getBoundingClientRect();return Math.round(r.width)+'x'+Math.round(r.height)+':'+getComputedStyle(b).borderRadius});put('CH-minus-round',mins.join(','));
// custom repeat
db.items=keepI;db.plans=[];db.money=[];moneyOpen();mv.tab='plans';moneyRender();c26('[data-x=plan-new]');
put('CU-chips',[...document.querySelectorAll('#pop [data-x=pffreq]')].map(b=>b.textContent).join(','));
c26('#pop [data-x=pffreq][data-v=custom]');put('CU-row','input='+!!$('#pfcn')+'|value='+(($('#pfcn')||{}).value)+'|units='+[...document.querySelectorAll('#pop [data-x=pfcu]')].map(b=>b.textContent).join('/')+'|customSel='+txt('#pop [data-x=pffreq].sel'));
$('#pfname').value='Phone recharge';$('#pfamt').value='299';$('#pfcn').value='90';$('#pfcn').dispatchEvent(new Event('input',{bubbles:true}));
$('#pfdate').value=add(t,-90);$('#pfdate').dispatchEvent(new Event('change',{bubbles:true}));
put('CU-preview',txt('#pop .customrow + p')+'|every='+pf.every+'|start='+pf.start);
c26('#pop [data-x=pfcu][data-v=w]');put('CU-unit-weeks','every='+pf.every+'|value='+$('#pfcn').value);c26('#pop [data-x=pfcu][data-v=d]');
c26('#pop [data-x=pfsave]');await sl(80);const p0=db.plans[0];put('CU-saved',p0?('every='+p0.every+'|name='+p0.name):'none');
put('CU-card-text',txt('.plan .pmain small')+'|next='+txt('.plan .pmain small + small'));
c26('.plan [data-x=plan-edit]');put('CU-edit-reopens','customSel='+txt('#pop [data-x=pffreq].sel')+'|value='+$('#pfcn').value);
c26('#pop [data-x=pffreq][data-v="1m"]');put('CU-back-to-standard','sel='+txt('#pop [data-x=pffreq].sel')+'|row='+!!$('#pfcn')+'|every='+pf.every);
$('#pop').close();document.querySelectorAll('dialog[open]').forEach(d=>d.close());db.plans=[];db.items=keepI;tab='Habits';sub='Today';render();
}catch(e){put('ERROR26',String(e&&e.stack||e))}
R.errs=errs;document.getElementById('__out').textContent=JSON.stringify(R)})()</script>`;
const page = html.replace('<script src="', () => seed + '<script src="').replace(/<meta http-equiv="Content-Security-Policy"[^>]*>/,'').replace('</body>', () => snap + '</body>');
// Inline the scripts: errors from external file:// scripts are reported as a bare 'Script error.' with no message.
const inlined = page.replace(new RegExp('<script src="([^"]+)"></scr' + 'ipt>', 'g'), (m, f) => '<script>' + fs.readFileSync(path.join(www, f), 'utf8').split('</scr' + 'ipt').join('<\/scr' + 'ipt') + '</scr' + 'ipt>');
const tmp = path.join(www, '_snap.html'); fs.writeFileSync(tmp, inlined);
try {
  const r = cp.spawnSync(CHROME, ['--headless=new', '--disable-gpu', '--no-sandbox', '--user-data-dir=' + path.join(require('os').tmpdir(), 'dt-snap-' + Date.now()), '--window-size=520,1700', '--virtual-time-budget=200000', '--enable-logging=stderr', '--v=0', '--dump-dom', 'file:///' + tmp.split(path.sep).join('/')], { encoding: 'utf8', maxBuffer: 1 << 28 });
  const m = /<pre id="__out">([\s\S]*?)<\/pre>/.exec(r.stdout || '');
  if (!m) throw new Error('no output: ' + (r.stderr || '').slice(0, 500));
  const txt = m[1].replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&');
  if(!txt.trim()){console.error("page script produced no output. Console:");console.error((r.stderr||"").split(String.fromCharCode(10)).filter(l=>/CONSOLE|Uncaught/.test(l)).slice(0,6).join(String.fromCharCode(10)))}
  const o = JSON.parse(txt); if (o.ERROR) throw new Error(o.ERROR);
  fs.writeFileSync(out, JSON.stringify(o, null, 1)); console.log('wrote', out, Object.keys(o).length, 'snapshots');
} finally { if (!process.env.KEEP) fs.rmSync(tmp, { force: true }) }
