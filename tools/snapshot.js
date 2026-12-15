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
R.errs=errs;document.getElementById('__out').textContent=JSON.stringify(R)})()</script>`;
const page = html.replace('<script src="', seed + '<script src="').replace(/<meta http-equiv="Content-Security-Policy"[^>]*>/,'').replace('</body>', snap + '</body>');
const tmp = path.join(www, '_snap.html'); fs.writeFileSync(tmp, page);
try {
  const r = cp.spawnSync(CHROME, ['--headless=new', '--disable-gpu', '--no-sandbox', '--user-data-dir=' + path.join(require('os').tmpdir(), 'dt-snap-' + Date.now()), '--virtual-time-budget=40000', '--dump-dom', 'file:///' + tmp.split(path.sep).join('/')], { encoding: 'utf8', maxBuffer: 1 << 28 });
  const m = /<pre id="__out">([\s\S]*?)<\/pre>/.exec(r.stdout || '');
  if (!m) throw new Error('no output: ' + (r.stderr || '').slice(0, 500));
  const txt = m[1].replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&');
  const o = JSON.parse(txt); if (o.ERROR) throw new Error(o.ERROR);
  fs.writeFileSync(out, JSON.stringify(o, null, 1)); console.log('wrote', out, Object.keys(o).length, 'snapshots');
} finally { fs.rmSync(tmp, { force: true }) }
