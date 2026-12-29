// safety.js: the passcode for the expenses and the "Clear data" sheet (both reached from Settings).
// The passcode is a screen lock: the data stays on the phone as usual, but the expenses will not open without the code.
Object.assign(ICONS,{storage:'<path d="M2 20h20v-4H2v4zm2-3h2v2H4v-2zM2 4v4h20V4H2zm4 3H4V5h2v2zm-4 7h20v-4H2v4zm2-3h2v2H4v-2z"/>',lock:'<path d="M18 8h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zm-6 9c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2zm3.1-9H8.9V6c0-1.71 1.39-3.1 3.1-3.1 1.71 0 3.1 1.39 3.1 3.1v2z"/>'});

// ---- the keypad ----
// kp.mode: 'check' (enter the code, then run kp.then), 'new' (choose a code), 'confirm' (type it again).
let kp=null,tries=0,until=0;const KP_TRIES=5,KP_WAIT=30000;   // tries and until survive closing the keypad, so cancelling does not reset the lock-out
function keypad(mode,title,hint,then,first=''){kp={mode,title,hint,then,first,buf:''};kpDraw()}
function kpDraw(msg=''){const dots=Array.from({length:LOCK_LEN},(_,i)=>`<i class="${i<kp.buf.length?'on':''}"></i>`).join(''),
  keys=['1','2','3','4','5','6','7','8','9','','0','del'].map(k=>k===''?'<span></span>':`<button type="button" class="key" data-x="kpkey" data-v="${k}" aria-label="${k==='del'?'Delete':k}">${k==='del'?'⌫':k}</button>`).join('');
 pop(`<div class="kp"><div class="row"><h2 class="grow">${esc(kp.title)}</h2><button data-x="kpcancel" class="icon sm" aria-label="Cancel">${svg('close')}</button></div><p class="muted">${esc(msg||kp.hint)}</p><div class="pindots" aria-label="${kp.buf.length} of ${LOCK_LEN} digits">${dots}</div><div class="keys">${keys}</div>${kp.mode==='check'&&kp.forgot!==false?'<button type="button" class="linkbtn" data-x="kpforgot">Forgot passcode?</button>':''}</div>`)}
// Asks for the code (when one is set), then runs fn.
function lockPrompt(title,hint,fn){keypad('check',title,hint,fn)}
function kpKey(k){if(!kp)return;const wait=until-Date.now();if(kp.mode==='check'&&wait>0)return kpDraw(`Too many tries. Wait ${Math.ceil(wait/1000)} seconds.`);
 if(k==='del')kp.buf=kp.buf.slice(0,-1);else if(/^[0-9]$/.test(k)&&kp.buf.length<LOCK_LEN)kp.buf+=k;
 if(kp.buf.length<LOCK_LEN)return kpDraw();
 const pin=kp.buf;
 if(kp.mode==='check'){if(lockCheck(pin)){tries=0;const fn=kp.then;kp=null;$('#pop').close();return fn()}
  tries++;kp.buf='';if(tries>=KP_TRIES){tries=0;until=Date.now()+KP_WAIT;return kpDraw('Too many tries. Wait 30 seconds.')}return kpDraw('Wrong passcode. '+(KP_TRIES-tries)+' tries left.')}
 if(kp.mode==='new')return keypad('confirm',kp.title,'Enter it again to confirm',kp.then,pin);
 if(kp.mode==='confirm'){if(pin!==kp.first)return keypad('new',kp.title,'The codes did not match. Choose a passcode again',kp.then);
  const fn=kp.then;kp=null;db.lock=makeLock(pin);save();$('#pop').close();lockLabel();return fn()}}
document.addEventListener('keydown',e=>{if(!kp||!$('#pop').open||!$('#pop .kp'))return;if(/^[0-9]$/.test(e.key)||e.key==='Backspace'){e.preventDefault();kpKey(e.key==='Backspace'?'del':e.key)}},true);
const lockLabel=()=>{const v=$('#lockval');if(v)v.textContent=(db.lock?'On':'Off')+' ›'};
const storageLabel=()=>{const v=$('#storval');if(v)v.textContent=sizeText(storageInfo().bytes)+' ›'};
function settingsRefresh(){lockLabel();storageLabel()}

function lockMenu(){pop(`<div class="row"><h2 class="grow">Passcode for expenses</h2><button data-x="close" class="icon sm" aria-label="Close">${svg('close')}</button></div>
 <p class="muted">${db.lock?'The expenses screen asks for your 4-digit passcode each time it opens.':'Ask for a 4-digit passcode before the expenses open. It is a screen lock for people who pick up your phone; it does not encrypt the data, and backups are not locked.'}</p>
 ${db.lock?`<button data-x="lockchange">${svg('edit')}Change passcode</button><button class="danger" data-x="lockoff">${svg('lock')}Turn off passcode</button>`:`<button class="btn-save" data-x="lockon">${svg('lock')}Set a passcode</button>`}`)}

// ---- Backup ----
// Saves a backup file (the Android share sheet, or a download in a browser). Resolves true when it went out, false when it was cancelled or failed.
async function backupNow(){const text=JSON.stringify(db);
 try{if(!P){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:'application/json'}));a.download='daytrack-backup.json';document.body.append(a);a.click();a.remove();db.backedUp=today();save();return true}
  const r=await P.Filesystem.writeFile({path:'daytrack-backup.json',data:text,directory:'CACHE',encoding:'utf8'});await P.Share.share({files:[r.uri]});db.backedUp=today();save();return true}
 catch(e){if(!/cancel/i.test(String(e&&e.message)))toast('Backup failed. Nothing was cleared.');return false}}
// A question with three answers: resolves 'backup', 'clear' or '' (cancel).
function clearChoice(title,text){return new Promise(res=>{const d=$('#ask');d.returnValue='';
 d.innerHTML=`<form method="dialog"><h3>${esc(title)}</h3><p>${esc(text)}</p><p class="muted">Take a backup first if you may want this data again.</p><div style="display:grid;gap:8px"><button value="backup" class="btn-save">Back up, then clear</button><button value="clear" class="btn-danger">Clear now</button><button value="">Cancel</button></div></form>`;
  let over=false;const onclose=()=>{if(!d.open)fin(d.returnValue)},fin=v=>{if(!over){over=true;d.removeEventListener('close',onclose);res(v)}};
  d.addEventListener('close',onclose);d.querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>fin(b.value)));d.showModal()})}

// ---- Storage ----
function storageSheet(){const s=storageInfo(),last=db.backedUp?fmt(db.backedUp,{day:'numeric',month:'short',year:'numeric'}):'never',
  msg={ok:'Plenty of room.',warn:'Your data is getting large. Take a backup, then clear what you no longer need.',full:'Your data is very large, and the app may slow down. Take a backup now and clear old entries.'}[s.level];
 const line=(a,b)=>`<div class="srow2"><span class="grow">${a}</span><b>${b}</b></div>`;
 pop(`<div class="row"><h2 class="grow">Storage</h2><button data-x="close" class="icon sm" aria-label="Close">${svg('close')}</button></div>
  <p class="muted">Everything is stored on this phone only.</p><div class="sbar ${s.level}" role="img" aria-label="Storage used"><i style="width:${Math.max(2,Math.round(s.fill*100))}%"></i></div>
  <p class="${s.level==='ok'?'muted':'warn'}">${msg}</p>
  ${line('Data size',sizeText(s.bytes))}${line('Habits and tasks',s.items)}${line('Expense entries',s.money.toLocaleString()+' of '+MONEY_CAP.toLocaleString())}${line('Recurring payments',s.plans)}${line('Timer sessions',s.sessions)}${line('Last backup',last)}
  <p class="muted">Past ${MONEY_CAP.toLocaleString()} expense entries, the oldest are dropped when a backup is restored.</p>
  <button class="btn-save" data-x="storebackup">${svg('ios_share')}Back up now</button><button data-x="clearsheet">${svg('delete')}Clear data…</button>`)}

// ---- Clear data ----
function clearSheet(){const c=clearCounts(),row=(k,label,n,sub='')=>`<button class="danger clrow" data-x="clear" data-v="${k}"${n?'':' disabled'}><span class="grow">${label}${sub?`<small>${sub}</small>`:''}</span><b>${n}</b></button>`,
  accs=db.accounts.map(a=>row('money:'+a.id,`${a.icon||''} ${esc(a.name)}`,c.acc[a.id]||0)).join('');
 pop(`<div class="row"><h2 class="grow">Clear data</h2><button data-x="close" class="icon sm" aria-label="Close">${svg('close')}</button></div>
  <p class="muted">Pick what to remove. Undo is offered straight after. Your settings and passcode are kept.</p>
  <h3 class="sechead">Habits and tasks</h3>${row('habits','Habits and their history',c.habits)}${row('tasks','Tasks',c.tasks)}${row('plan','Plan slots and day notes',c.plan)}${row('archive','Archived items',c.archive)}
  <h3 class="sechead">Expenses, by account</h3>${accs}${db.accounts.length>1?row('money:all','All accounts: every entry',c.money):''}${row('plans','Recurring payments',c.plans)}
  <h3 class="sechead">Other</h3>${row('sessions','Timer sessions',c.sessions)}${row('goals','Goals and their steps',c.goals)}
  <button class="danger clrow" data-x="clear" data-v="all"><span class="grow">Clear all data<small>Habits, tasks, expenses, accounts and timer</small></span></button>`)}
const CLEAR_TEXT={habits:['Clear all habits?','Every habit and its history will be removed.'],tasks:['Clear all tasks?','Every task will be removed.'],plan:['Clear plan slots and notes?','All slots and day notes in the Plan tab will be removed.'],
 archive:['Clear the archive?','Archived items will be removed.'],sessions:['Clear timer sessions?','All saved timer sessions will be removed.'],goals:['Clear all goals?','Every goal and its steps will be removed.'],plans:['Clear recurring payments?','The payments already recorded stay in your entries.'],
 all:['Clear ALL data?','Habits, tasks, notes, goals, expenses, accounts, recurring payments and timer sessions will all be removed. Settings and the passcode are kept. Share a backup first if you may want this back.']};
function clearAsk(v){let kind=v,acc;if(v.startsWith('money:')){kind='money';acc=v.slice(6)}
 const a=db.accounts.find(z=>z.id===acc),t=kind==='money'?(acc==='all'?['Clear all expenses?','Every entry in every account will be removed. The accounts themselves stay.']:[`Clear expenses of ${a?a.name:'this account'}?`,'Every entry in this account will be removed. The account itself stays.']):CLEAR_TEXT[kind];
 if(!t||(kind==='money'&&acc!=='all'&&!a))return;
 clearChoice(t[0],t[1]).then(async c=>{if(!c)return;if(c==='backup'&&!await backupNow())return;$('#pop').close();undoable(kind==='all'?'All data cleared':'Cleared',()=>clearData(kind,acc),10000)})}

// ---- handlers ([data-x] clicks routed from sheets.js; returns false when not ours) ----
function safetyAct(x,v){
 switch(x){
  case 'lockmenu':lockMenu();return true;
  case 'lockon':keypad('new','New passcode','Choose a 4-digit passcode',()=>toast('Passcode set'));return true;
  case 'lockchange':lockPrompt('Change passcode','Enter your current passcode',()=>keypad('new','New passcode','Choose a new 4-digit passcode',()=>toast('Passcode changed')));return true;
  case 'lockoff':lockPrompt('Turn off passcode','Enter your passcode',()=>{db.lock=null;save();lockLabel();toast('Passcode turned off')});return true;
  case 'kpkey':kpKey(v);return true;
  case 'kpcancel':kp=null;$('#pop').close();return true;
  case 'kpforgot':ask('Forgot your passcode?','The only way back in is to erase the expenses: every account, entry and recurring payment is removed and the passcode is turned off. Habits, tasks and settings are kept. This cannot be undone.','Erase expenses',true).then(ok=>{if(!ok)return;
   kp=null;$('#pop').close();$('#money').close();clearData('money');clearData('plans');db.accounts=[{id:'main',name:'Main account',icon:'💰',open:0}];db.moneyAcc='all';db.lastAcc='main';db.lock=null;save();render();lockLabel();toast('Expenses erased and passcode removed')});return true;
  case 'storage':storageSheet();return true;
  case 'storebackup':backupNow().then(ok=>{if(ok){storageSheet();toast('Backup ready')}});return true;
  case 'clearsheet':clearSheet();return true;
  case 'clear':clearAsk(v);return true;
 }
 return false}
// The expenses lock again whenever they close or the app goes to the background.
$('#money').addEventListener('close',()=>{moneyUnlocked=false});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&db.lock&&$('#money').open)$('#money').close()});
lockLabel();
// Once per launch, say so when the data has grown large.
loaded.then(()=>setTimeout(()=>{const s=storageInfo();if(s.level!=='ok')toast('Your data is getting large. Take a backup.',{label:'Storage',ms:9000,fn:storageSheet})},4000));
