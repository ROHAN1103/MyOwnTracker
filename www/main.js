// main.js: page-level event handling, sharing, back button, swipe between tabs, and startup.
async function share(name,text,file){try{if(!P)return alert(text);if(!file)return await P.Share.share({text});const r=await P.Filesystem.writeFile({path:name,data:text,directory:'CACHE',encoding:'utf8'});await P.Share.share({files:[r.uri]});if(/backup/.test(name)){db.backedUp=today();save()}}catch(e){if(!/cancel/i.test(e.message))alert('Sharing failed.')}}

document.onclick=e=>{const b=e.target.closest('[data-a]');if(!b)return;const {a,id,d,t,n,v}=b.dataset,i=db.items.find(x=>x.id===id);
 if(b.closest('#drawer'))$('#drawer').close();
 if(a==='new')return open(null,t,v);if(a==='edit')return open(i);if(a==='close')return $('#dlg').close();if(a==='shut')return $('#set').close();
 if(a==='settings'){if(typeof settingsRefresh==='function')settingsRefresh();$('#start').value=db.start;$('#wake').value=db.wake;$('#sleep').value=db.sleep;$('#currency').value=db.currency;$('#swipeR').value=db.swipeR;$('#swipeL').value=db.swipeL;const tv=$('#themeval');if(tv)tv.textContent=(themeById(db.theme)||THEMES[0]).name+' ›';$('#week').value=db.week||0;enhance();return $('#set').showModal()}
 if(a==='backup')return share('daytrack-backup.json',JSON.stringify(db),true);
 if(a==='share')return dayCardSheet(sel);
 if(a==='del'){const it=editing;return ask('Delete this?',`"${it.title}" and all its history will be removed.`,'Delete',true).then(ok=>{if(!ok)return;$('#dlg').close();undoable('Deleted',()=>{db.items=db.items.filter(x=>x!==it)})})}
 if(a==='tab')tab=v;else if(a==='sub')sub=v;else if(a==='view')view=v;else if(a==='cat')cat=cat===v?'':v;else if(a==='day')sel=v;
 else if(a==='fold'){i.fold=!i.fold;save()}
 else if(a==='foldall'){const l=habitList(),open=l.some(x=>!x.fold);l.forEach(x=>x.fold=open);save()}
 else if(a==='anchor'){db.anchors[v]=!db.anchors[v];save()}
 else if(a==='move'){const l=db.items.filter(x=>x.repeat==='once'&&!x.slot&&!x.note&&x.date===v&&!done(x,v));   // the same tasks the timeline shows for that day
  if(!l.length)return toast('No unfinished tasks to move');
  return undoable(`Moved ${l.length} task${l.length>1?'s':''} to ${fmt(add(v,1))}`,()=>l.forEach(x=>rescheduleTo(x,add(v,1))),10000)}
 else{if(d>today())return alert('That day has not arrived yet.');
  if(a==='tick'&&isRecurring(i)&&!done(i,d))return undoable('Done. Next: '+fmt(nextDate(i)),()=>complete(i,d));
  if(a==='tick')i.log[d]=done(i,d)?0:val(i,d)+1;if(a==='minus')i.log[d]=Math.max(0,val(i,d)-1);
  if(a==='box')i.sd[d+'|'+i.subs[n]]=b.checked;save()}
 render();if(a==='tick'||a==='minus')celebrate()};
document.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.matches?.('[data-a=fold]')){e.preventDefault();e.target.click()}});
document.oninput=e=>{if(e.target.id==='q'){q=e.target.value;$('#list').innerHTML=list()}};
document.onchange=e=>{const x=e.target;
 if(x.id==='week'){db.week=+x.value;save();render();return}
 if(x.id==='xfrom'||x.id==='xto'){xr[x.id==='xfrom'?'from':'to']=x.value;exportSheet();return}
 if(x.id==='pfdate'){pf.start=x.value;planEditSheet();return}
 if(x.id==='pfauto'){pf.auto=x.checked;pfRead();planEditSheet();return}
 if(x.id==='currency'){db.currency=x.value;save();render();return}
 if(x.id==='mdate'){mf.date=x.value;moneyRender();return}
 if(x.id==='cardhabits'){cardOpts.habits=x.checked;dayCardSheet(cardDay);return}
 if(x.id==='swipeR'||x.id==='swipeL'){db[x.id]=x.value;save();render();return}
 if(x.id==='mbdate'){const i=db.items.find(z=>z.id===x.dataset.id);if(!i)return;const err=moveBackError(i,x.value);if(err)return alert(err);$('#pop').close();return undoable('Moved back to '+fmt(x.value),()=>rescheduleTo(i,x.value))}
 if(x.form?.id==='form')return sync();
 if(x.id==='jump'&&x.value){sel=x.value;render()}
 if(['start','wake','sleep'].includes(x.id)&&x.value){db[x.id]=x.value;save();render()}
 if(x.id==='restore'&&x.files[0])x.files[0].text().then(async s=>{const {data,skipped}=sanitize(JSON.parse(s));if(!await ask('Replace all data?',`This backup has ${data.items.length} items. Your current data will be replaced.`,'Replace',true))return;const prev=JSON.stringify(db),keepLock=db.lock;db=data;if(!db.lock)db.lock=keepLock;broken=false;save();theme();render();toast(skipped?`Restored. Skipped ${skipped} invalid item${skipped>1?'s':''}.`:'Backup restored',{label:'Undo',fn:()=>{db=JSON.parse(prev);save();theme();render()}})}).catch(()=>alert('Not a Daytrack backup.'))};

// A small, once-a-day acknowledgement when every habit due today is finished.
function celebrate(){const t=today(),h=habitsToday(t);if(h.total&&h.done===h.total&&db.celebrated!==t){db.celebrated=t;save();toast('All done for today 🎉')}}

// Swipe sideways to move between Today / Measure / Tick / Weekly (Habits) and Timeline / All tasks (Tasks).
// On a task card the swipe belongs to the card's own action (Settings), unless that direction has no action.
const TABS=['Today','Measure','Tick','Weekly'],VIEWS=['Timeline','All tasks'];let x0=null,y0=0,onCard=false,moved=false;
$('#main').addEventListener('pointerdown',e=>{x0=e.clientX;y0=e.clientY;onCard=!!e.target.closest?.('.swipe');moved=false});
$('#main').addEventListener('pointermove',e=>{if(dragActive)moved=true});
$('#main').addEventListener('pointerup',e=>{if(x0===null)return;const dx=e.clientX-x0,dy=e.clientY-y0,cardSwipe=onCard,wasDrag=moved||dragActive;x0=null;if(Math.abs(dx)<60||Math.abs(dx)<2*Math.abs(dy)||wasDrag)return;
 if(tab==='Habits'){const n=TABS.indexOf(sub)+(dx<0?1:-1);if(TABS[n]){sub=TABS[n];render()}return}
 if(tab==='Tasks'){if(cardSwipe){const a=dx>0?db.swipeR:db.swipeL;if(a&&a!=='none')return}const n=VIEWS.indexOf(view)+(dx<0?1:-1);if(VIEWS[n]){view=VIEWS[n];render()}}});

// Back button: close the top-most sheet, step back through the wizard, return to Habits, then double-tap to exit.
let quit=0;const App=P&&Capacitor.Plugins.App;
function goBack(){for(const id of ['#ask','#opt','#icons','#wheel','#pop','#share','#timer','#money','#drawer','#set'])if($(id).open)return $(id).close();
 if(dlg.open){if(dlg.classList.contains('expand'))return dlg.classList.remove('expand');if(wizard&&step){step--;return steps()}
  if(F().title.value&&shot()!==snap)return void ask('Discard changes?','What you entered will be lost.','Discard',true).then(ok=>ok&&dlg.close());return dlg.close()}
 if(tab!=='Habits'){tab='Habits';return render()}if(sub!=='Today'){sub='Today';return render()}
 if(Date.now()-quit<2000)return App?.exitApp();quit=Date.now();toast('Swipe back again to exit')}
App?.addListener('backButton',goBack);
document.addEventListener('click',e=>{if(e.target.closest('[data-nav]')){e.stopPropagation();goBack()}},true);

// Re-render when the date changes while the app stays open.
let day=today();
const newDay=()=>{const t=today();if(t===day)return;if(sel===day)sel=t;day=t;render();autoPostPlans()};
document.addEventListener('visibilitychange',()=>{if(!document.hidden){newDay();scheduleReminders(2000)}});setInterval(newDay,60000);

// ---- startup ----
$('#add').innerHTML=svg('add');
$('#menubtn').innerHTML=svg('menu');
const gear=$('[data-a=settings]');gear.className='icon';gear.innerHTML=svg('settings');
// Once a week at most, remind people with data who have not backed it up for a month.
function backupNudge(){const age=db.backedUp?(date(today())-date(db.backedUp))/864e5:Infinity,seen=db.nudged?(date(today())-date(db.nudged))/864e5:Infinity;
 if(!P||!db.items.length||age<30||seen<7)return;db.nudged=today();save();
 toast('You have not backed up your data in a while.',{label:'Back up',fn:()=>share('daytrack-backup.json',JSON.stringify(db),true)})}
load().then(()=>{autoPostPlans();timerTick();scheduleReminders(1000);setTimeout(backupNudge,2500);firstRun()});
