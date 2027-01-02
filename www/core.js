// core.js: utilities, state, storage, backup validation and schedule logic. No DOM work happens here.
const KEY='daytrack',$=s=>document.querySelector(s),P=globalThis.Capacitor?.isNativePlatform?.()?Capacitor.Plugins:null;
const W=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'],iso=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const date=s=>new Date(s+'T12:00');
// add() and fmt() are called thousands of times per render (every grid cell), so their results are cached.
const addCache=new Map(),add=(s,n)=>{const k=s+'|'+n;let v=addCache.get(k);if(v===undefined){const d=date(s);d.setDate(d.getDate()+n);v=iso(d);if(addCache.size>20000)addCache.clear();addCache.set(k,v)}return v},dow=s=>(date(s).getDay()+6)%7;
function monday(s){return add(s,-((dow(s)-(db.week||0)+7)%7))}
const LOCALE=globalThis.navigator?.language||'en-GB',DAY_MONTH={day:'numeric',month:'short'},fmtCache=new Map(),formatters=new Map();
function fmt(s,o=DAY_MONTH){const ok=o===DAY_MONTH?'':JSON.stringify(o),k=s+'|'+ok;let v=fmtCache.get(k);
 if(v===undefined){let f=formatters.get(ok);if(!f)formatters.set(ok,f=new Intl.DateTimeFormat(LOCALE,o));v=f.format(date(s));if(fmtCache.size>20000)fmtCache.clear();fmtCache.set(k,v)}return v}
const today=()=>iso(new Date());
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const two=n=>String(n).padStart(2,'0'),clock=m=>`${two(Math.floor(m/60)%24)}:${two(m%60)}`;
const length=m=>[Math.floor(m/60)?Math.floor(m/60)+'h':'',m%60?m%60+'m':''].join(' ').trim();
const uid=()=>globalThis.crypto?.randomUUID?.()||`${Date.now().toString(36)}-${Math.random().toString(36).slice(2,10)}`;
const mins=t=>+t.slice(0,2)*60+ +t.slice(3);
// Minutes since midnight for sorting the day plan. A wind-down time at or before wake-up means after midnight.
const pos=i=>mins(i.time)+(i.a==='sleep'&&mins(i.time)<=mins(db.wake)?1440:0);

// ---- themes ----
// id, display name, dark?, and the four colours shown in the picker. theme.css holds the full palette for each id.
const THEMES=[
 {id:'system',name:'Follow phone'},
 {id:'sage',name:'Sage',dark:false,bg:'#F5F7F2',card:'#FFFFFF',ink:'#202820',acc:'#4F725C'},
 {id:'midnight',name:'Midnight',dark:true,bg:'#111713',card:'#19221C',ink:'#F0F4EF',acc:'#9BC7A5'},
 {id:'lavender',name:'Lavender',dark:false,bg:'#F7F5FA',card:'#FFFFFF',ink:'#292435',acc:'#775E9C'},
 {id:'clarity',name:'Ocean',dark:false,bg:'#F2F7F8',card:'#FFFFFF',ink:'#1D2B31',acc:'#26767C'},
 {id:'light',name:'Classic light',dark:false,bg:'#FFFFFF',card:'#F3F3F3',ink:'#2B2B2B',acc:'#1F1F1F'},
 {id:'dark',name:'Classic dark',dark:true,bg:'#2B2B2B',card:'#353535',ink:'#FFFFFF',acc:'#D4D4D4'},
 {id:'white',name:'Pure white',dark:false,bg:'#FFFFFF',card:'#F5F5F5',ink:'#000000',acc:'#000000'},
 {id:'black',name:'Pure black',dark:true,bg:'#000000',card:'#0F0F0F',ink:'#FFFFFF',acc:'#FFFFFF'},
 {id:'ocean',name:'Deep ocean',dark:true,bg:'#0B1622',card:'#13263B',ink:'#E8F1FA',acc:'#5CB8FF'},
 {id:'forest',name:'Forest',dark:true,bg:'#0D1A12',card:'#14281C',ink:'#E9F5EC',acc:'#6FD79A'},
 {id:'sunset',name:'Sunset',dark:true,bg:'#1C1210',card:'#2B1B17',ink:'#FBEEE8',acc:'#FF9A6B'},
 {id:'violet',name:'Violet',dark:true,bg:'#15111F',card:'#211A31',ink:'#F1ECFB',acc:'#B79CFF'},
 {id:'sky',name:'Sky',dark:false,bg:'#F1F8FF',card:'#DCECFB',ink:'#10263D',acc:'#1D6FD1'},
 {id:'rose',name:'Rose',dark:false,bg:'#FFF4F6',card:'#FFE4EA',ink:'#3A1620',acc:'#D6336C'},
];
const themeById=id=>THEMES.find(t=>t.id===id);

// ---- task swipe actions (chosen in Settings) ----
const STEP_SWIPE=['none','complete','delete'];   // what a swipe on a goal step can do
const SWIPE={none:{label:'Nothing'},complete:{label:'Complete',icon:'check',bg:'var(--good)',fg:'var(--on-good)'},next:{label:'Next day',icon:'redo',bg:'#f59f4a',fg:'#2a1600'},archive:{label:'Archive',icon:'archive',bg:'#5b8def',fg:'#fff'},delete:{label:'Delete',icon:'delete',bg:'var(--bad)',fg:'var(--on-bad)'}};

// ---- state ----
let db={v:1,start:today(),wake:'07:00',sleep:'22:00',anchors:{},items:[],archive:[],snoozes:[],week:0,theme:'system',reduceMotion:false,onboarded:false,celebrated:'',swipeR:'complete',swipeL:'next',stepSwipeR:'complete',stepSwipeL:'delete',showHabits:false,goals:[],remindDefault:'',startTab:'Habits',startSub:'Today',planSide:true,mweeks:7,todayAvoid:true,cheer:true,money:[],currency:'Rs.',moneyPeriod:'month',timer:null,sessions:[],accounts:[{id:'main',name:'Main account',icon:'💰',open:0}],plans:[],moneyAcc:'all',lastAcc:'main',lock:null},broken=false;
let tab='Habits',sub='Today',view='Timeline',q='',cat='',sel=today(),editing=null;

// ---- storage ----
// Data lives only on the device (Android Preferences, or localStorage in a browser). Besides the main copy there are
// two rolling backups (KEY.bak1 = start of today's first save, KEY.bak2 = the day before), so a damaged or wrongly
// overwritten main copy can be recovered automatically. Nothing here touches the network.
const BAK=[KEY+'.bak1',KEY+'.bak2'],readKey=async k=>P?(await P.Preferences.get({key:k})).value:localStorage.getItem(k),writeKey=async(k,value)=>P?P.Preferences.set({key:k,value}):localStorage.setItem(k,value);
const readable=s=>{try{return Array.isArray(JSON.parse(s)?.items)}catch(e){return false}};
let lastGood='',markLoaded;const loaded=new Promise(r=>markLoaded=r);
async function load(){let notice='';
 try{let s=await readKey(KEY);
  if(!s||!readable(s)){const bad=s;s=null;
   for(const k of BAK){const b=await readKey(k);if(b&&readable(b)){s=b;break}}
   if(s){notice='Your data was damaged, so it was recovered from an automatic backup.';if(bad)await writeKey(KEY+'.damaged',bad)}   // keep the unreadable copy, never delete it
   else if(bad)throw new Error('unreadable')}
  if(s){db={...db,...JSON.parse(s)};migrateMoney();lastGood=s}}
 catch(e){broken=true;alert('Saved data could not be read. It will not be overwritten.')}
 render();if(notice)toast(notice);markLoaded()}
async function persist(){if(broken)return;
 try{const t=today();
  if(lastGood&&db.bakDay!==t){const b1=await readKey(BAK[0]);if(b1&&readable(b1))await writeKey(BAK[1],b1);await writeKey(BAK[0],lastGood);db.bakDay=t}
  const value=JSON.stringify(db);await writeKey(KEY,value);lastGood=value}
 catch(e){alert('Could not save your change.')}}
let queue=Promise.resolve();
async function save(){await persist();scheduleReminders()}

// ---- backup validation ----
const DATE=/^\d{4}-\d\d-\d\d$/,HM=/^([01]\d|2[0-3]):[0-5]\d$/,obj=v=>v&&typeof v==='object'&&!Array.isArray(v)?v:{},str=v=>typeof v==='string'?v.slice(0,2000):typeof v==='number'?String(v):'';
const cleanCounts=m=>{const o={};for(const [k,v] of Object.entries(obj(m)).slice(0,4000))if(DATE.test(k)&&Number.isFinite(+v)&&+v>0&&+v<=1000)o[k]=Math.round(+v);return o};
function cleanItem(r,seen){r=obj(r);const num=(v,d)=>Number.isFinite(+v)&&+v>0?+v:d;
 if(!str(r.title).trim()||!DATE.test(r.date)||isNaN(date(r.date)))return null;
 let id=str(r.id);if(!/^[\w-]{1,64}$/.test(id)||seen.has(id))id=uid();seen.add(id);
 const meas=r.type==='measure',log={},sd={};
 for(const [k,v] of Object.entries(obj(r.log)))if(DATE.test(k)&&Number.isFinite(+v)&&+v>=0)log[k]=+v;
 for(const [k,v] of Object.entries(obj(r.sd)))if(DATE.test(k.slice(0,10))&&k[10]==='|')sd[k]=v===true;
 return {id,title:str(r.title).trim(),icon:str(r.icon)||'⭐',color:/^#[0-9a-f]{3,8}$/i.test(r.color)?r.color:'#8f8cff',type:meas?'measure':'check',
  repeat:['once','daily','days','week'].includes(r.repeat)?r.repeat:'once',date:r.date,days:[...new Set((Array.isArray(r.days)?r.days:[]).map(Number).filter(n=>n>=0&&n<=6&&Number.isInteger(n)))],
  times:Math.min(7,Math.round(num(r.times,1))),target:num(r.target,1),multi:!meas&&r.multi?'1':'',unit:str(r.unit),time:HM.test(r.time)?r.time:'',dur:num(r.dur,0)?String(Math.round(num(r.dur,0))):'',
  remind:/^\d{1,5}$/.test(str(r.remind))?str(r.remind):'',cat:str(r.cat),list:str(r.list),notes:str(r.notes),priority:['1','2','3'].includes(str(r.priority))?str(r.priority):'',
  fold:r.fold===true&&r.repeat!=='once',skips:(Array.isArray(r.skips)?r.skips:[]).filter(d=>DATE.test(d)).slice(-400),
  pauses:(Array.isArray(r.pauses)?r.pauses:[]).map(obj).filter(p=>DATE.test(p.from)&&(p.to===''||DATE.test(p.to))).map(p=>({from:p.from,to:p.to})).slice(-100),
  recur:r.repeat==='once'&&RECUR.test(r.recur)?r.recur:'',recurFrom:r.repeat==='once'&&RECUR.test(r.recur)&&r.recurFrom==='completion'?'completion':'',
  avoid:r.avoid===true&&r.repeat!=='once',cravings:cleanCounts(r.cravings),note:r.note===true,slot:r.slot===true,subs:(Array.isArray(r.subs)?r.subs:[]).map(str).filter(Boolean),log,sd}}
// Money entries (expenses and money received) and timer sessions are validated like items.
const CURRENCIES=['Rs.','₹','$','€','£','¥'];
function cleanMoney(r,seen,accIds=new Set(),fallback=''){r=obj(r);const amt=Math.round(+r.amt*100)/100;
 if(!['out','in'].includes(r.type)||!Number.isFinite(amt)||amt<=0||amt>1e9||!DATE.test(r.date)||isNaN(date(r.date)))return null;
 let id=str(r.id);if(!/^[\w-]{1,64}$/.test(id)||seen.has(id))id=uid();seen.add(id);
 return {id,type:r.type,amt,note:str(r.note).trim().slice(0,120),cat:str(r.cat).slice(0,30),via:str(r.via).slice(0,30),date:r.date,ts:Number.isFinite(+r.ts)?+r.ts:0,
  acc:accIds.has(str(r.acc))?str(r.acc):fallback,rid:safeId(str(r.rid))?str(r.rid):'',due:DATE.test(str(r.due))?str(r.due):''}}
function cleanSession(r,seen){r=obj(r);const ms=Math.round(+r.ms);
 if(!DATE.test(r.date)||isNaN(date(r.date))||!Number.isFinite(ms)||ms<1000||ms>172800000)return null;
 let id=str(r.id);if(!/^[\w-]{1,64}$/.test(id)||seen.has(id))id=uid();seen.add(id);
 return {id,label:str(r.label).trim().slice(0,80)||'Timer',taskId:/^[\w-]{1,64}$/.test(str(r.taskId))?str(r.taskId):'',date:r.date,ms,end:Number.isFinite(+r.end)?+r.end:0,
  laps:(Array.isArray(r.laps)?r.laps:[]).map(obj).filter(l=>Number.isFinite(+l.ms)&&+l.ms>=0&&+l.ms<=ms+1000).map(l=>({ms:Math.round(+l.ms),note:str(l.note).trim().slice(0,60)})).sort((a,b)=>a.ms-b.ms).slice(0,200)}}
// ---- goals ----
// A goal runs from a start date for some days, months, quarters (3 months) or years. It may have steps: smaller targets, each
// with an optional due date, that lead up to it. A goal with no steps is simply done or not done.
const GOAL_FRAMES=[['d','Days',3660],['m','Months',120],['q','Quarters',40],['y','Years',30]],GOAL_MAX_STEPS=30;
const goalSpan=(f,n)=>f==='d'?n+'d':f==='m'?n+'m':f==='q'?n*3+'m':n+'y';
const goalEnd=(start,f,n)=>f==='d'?add(start,n):stepDate(start,goalSpan(f,n));   // days can run past the 3 digits a repeat rule allows
const dayDiff=(a,b)=>Math.round((date(b)-date(a))/864e5);
const goodDate=s=>DATE.test(str(s))&&!isNaN(date(s))&&s>='2000-01-01'&&s<='2100-12-31';
// Dated steps in date order, then the steps without a date in the order they were written.
// The order of the steps is the person's own. The only rule: steps that have dates stay in date order (steps without a date can sit anywhere).
function stepOrderError(l){let p=null;for(const s of l){if(!s.due)continue;if(p&&s.due<p.due)return `"${s.title}" (${fmt(s.due)}) can't come after "${p.title}" (${fmt(p.due)}). Change a date first, or drop it somewhere else.`;p=s}return ''}
const insertStep=(l,s)=>{const i=s.due?l.findIndex(x=>x.due&&x.due>s.due):-1;return i<0?[...l,s]:[...l.slice(0,i),s,...l.slice(i)]};
// Reminders for goals: 7 days before a goal ends and 3 days before a dated step is due (none once it is done).
const GOAL_ALERT_DAYS=7,STEP_ALERT_DAYS=3,GOAL_ALERT_TIME='09:00';
function goalAlerts(g){if(g.done)return [];const out=[{date:add(g.end,-GOAL_ALERT_DAYS),title:g.title,body:`Goal ends in ${GOAL_ALERT_DAYS} days (${fmt(g.end)})`,goal:g.id}];
 for(const s of g.steps)if(s.due&&!s.done)out.push({date:add(s.due,-STEP_ALERT_DAYS),title:s.title,body:`Step for "${g.title}" is due in ${STEP_ALERT_DAYS} days (${fmt(s.due)})`,goal:g.id});return out}
function goalMoveStep(g,sid,to){const from=g.steps.findIndex(s=>s.id===sid);if(from<0)return 'No such step.';to=Math.max(0,Math.min(g.steps.length-1,Math.round(+to)||0));if(to===from)return '';
 const l=[...g.steps],[s]=l.splice(from,1);l.splice(to,0,s);const e=stepOrderError(l);if(e)return e;g.steps=l;return ''}
const sortSteps=l=>[...l.filter(s=>s.due).sort((a,b)=>a.due<b.due?-1:a.due>b.due?1:0),...l.filter(s=>!s.due)];
function cleanGoal(r,seen){r=obj(r);const title=str(r.title).trim().slice(0,80),f=GOAL_FRAMES.find(x=>x[0]===r.frame),n=Math.round(+r.n);
 if(!title||!f||!(n>=1&&n<=f[2])||!goodDate(r.start))return null;
 let id=str(r.id);if(!/^[w-]{1,64}$/.test(id)||seen.has(id))id=uid();seen.add(id);
 const start=r.start,end=goalEnd(start,f[0],n),sseen=new Set(),
 steps=(Array.isArray(r.steps)?r.steps:[]).slice(0,GOAL_MAX_STEPS).map(s=>{s=obj(s);const t=str(s.title).trim().slice(0,80);if(!t)return null;
  let sid=str(s.id);if(!/^[w-]{1,64}$/.test(sid)||sseen.has(sid))sid=uid();sseen.add(sid);
  return {id:sid,title:t,due:goodDate(s.due)&&s.due>=start&&s.due<=end?s.due:'',done:goodDate(s.done)?s.done:'',task:s.task!==false}}).filter(Boolean);
 return {id,title,icon:str(r.icon).slice(0,40)||'🎯',color:/^#[0-9a-fA-F]{6}$/.test(str(r.color))?r.color:'#8f8cff',frame:f[0],n,start,end,notes:str(r.notes).trim().slice(0,500),
  tasks:r.tasks!==false,steps:stepOrderError(steps)?sortSteps(steps):steps,done:goodDate(r.done)?r.done:'',ts:Number.isFinite(+r.ts)?+r.ts:0}}
// Where a goal stands today: time used, steps finished, and a state (upcoming, active, overdue or done).
function goalStats(g,t=today()){const total=dayDiff(g.start,g.end),el=dayDiff(g.start,t),st=g.steps.length,dn=g.steps.filter(s=>s.done).length;
 return {total,elapsed:Math.max(0,Math.min(total,el)),timePct:Math.round(Math.max(0,Math.min(1,el/total))*100),left:dayDiff(t,g.end),steps:st,stepsDone:dn,
  pct:g.done?100:st?Math.round(dn/st*100):0,state:g.done?'done':t<g.start?'upcoming':t>g.end?'overdue':'active'}}
const stepState=(s,t=today())=>s.done?'done':!s.due?'open':s.due<t?'late':s.due===t?'today':'soon';
// Where each step sits on the timeline, 0 (start) to 1 (end). Steps with no date are spread over the stretch after the last dated step.
function goalMarks(g){const total=Math.max(1,dayDiff(g.start,g.end)),und=g.steps.filter(s=>!s.due),
 last=g.steps.filter(s=>s.due).reduce((m,s)=>Math.max(m,dayDiff(g.start,s.due)/total),0);
 return g.steps.map(s=>({step:s,pos:Math.max(0,Math.min(1,s.due?dayDiff(g.start,s.due)/total:last+(1-last)*(und.indexOf(s)+1)/(und.length+1)))}))}
function goalAddStep(g,title,due='',task=true){title=str(title).trim().slice(0,80);if(!title)return 'Write the step first.';if(g.steps.length>=GOAL_MAX_STEPS)return 'A goal can have up to '+GOAL_MAX_STEPS+' steps.';
 if(due&&(!goodDate(due)||due<g.start||due>g.end))return 'The step date must fall between the start and the end of the goal.';
 g.steps=insertStep(g.steps,{id:uid(),title,due:due||'',done:'',task:task!==false});return ''}
const goalToggleStep=(g,sid,t=today())=>{const s=g.steps.find(x=>x.id===sid);if(s)s.done=s.done?'':t;return s};
const goalToggleDone=(g,t=today())=>{g.done=g.done?'':t};
function goalSetStepDue(g,sid,due){const s=g.steps.find(x=>x.id===sid);if(!s)return 'No such step.';if(due&&(!goodDate(due)||due<g.start||due>g.end))return 'The step date must fall between the start and the end of the goal.';
 const was=s.due;s.due=due||'';const e=due?stepOrderError(g.steps):'';if(e){s.due=was;return e+' (or move the step first)'}return ''}

function sanitize(o){o=obj(o);if(!Array.isArray(o.items))throw 0;const seen=new Set(),arch=Array.isArray(o.archive)?o.archive:[],fix=l=>l.map(i=>cleanItem(i,seen)).filter(Boolean),
 items=fix(o.items),archive=fix(arch),anchors={},
 moneySeen=new Set(),accSeen=new Set(),accounts=(Array.isArray(o.accounts)?o.accounts:[]).map(a=>cleanAccount(a,accSeen)).filter(Boolean).slice(0,30),
 accIds=new Set((accounts.length?accounts:(accounts.push({id:'main',name:'Main account',icon:'💰',open:0}),accounts)).map(a=>a.id)),
 money=(Array.isArray(o.money)?o.money:[]).map(m=>cleanMoney(m,moneySeen,accIds,accounts[0].id)).filter(Boolean).slice(-MONEY_CAP),
 planSeen=new Set(),plans=(Array.isArray(o.plans)?o.plans:[]).map(p=>cleanPlan(p,planSeen,accIds,accounts[0].id)).filter(Boolean).slice(0,200),
 sessSeen=new Set(),sessions=(Array.isArray(o.sessions)?o.sessions:[]).map(m=>cleanSession(m,sessSeen)).filter(Boolean).slice(-2000),
 goalSeen=new Set(),goals=(Array.isArray(o.goals)?o.goals:[]).map(g=>cleanGoal(g,goalSeen)).filter(Boolean).slice(0,200);
 for(const [k,v] of Object.entries(obj(o.anchors)))if(/^\d{4}-\d\d-\d\d(wake|sleep)$/.test(k)&&v===true)anchors[k]=true;
 return {skipped:o.items.length+arch.length-items.length-archive.length,data:{v:1,start:DATE.test(o.start)?o.start:today(),wake:HM.test(o.wake)?o.wake:'07:00',sleep:HM.test(o.sleep)?o.sleep:'22:00',
  backedUp:DATE.test(o.backedUp)?o.backedUp:'',theme:themeById(o.theme)?o.theme:'system',reduceMotion:o.reduceMotion===true,swipeR:Object.keys(SWIPE).includes(o.swipeR)?o.swipeR:'complete',swipeL:Object.keys(SWIPE).includes(o.swipeL)?o.swipeL:'next',stepSwipeR:STEP_SWIPE.includes(o.stepSwipeR)?o.stepSwipeR:'complete',stepSwipeL:STEP_SWIPE.includes(o.stepSwipeL)?o.stepSwipeL:'delete',week:[0,1,2,3,4,5,6].includes(+o.week)?+o.week:0,anchors,items:items.concat(migrateQuits(Array.isArray(o.quits)?o.quits.slice(0,100):[],items.concat(archive))),archive,money,sessions,timer:null,accounts,plans,moneyAcc:o.moneyAcc==='all'||accIds.has(o.moneyAcc)?o.moneyAcc:'all',lastAcc:accIds.has(o.lastAcc)?o.lastAcc:accounts[0].id,   // a timer that was running is not restored
  lock:cleanLock(o.lock),goals,showHabits:o.showHabits===true,remindDefault:['','0','5','30','60','1440'].includes(o.remindDefault)?o.remindDefault:'',startTab:['Habits','Plan','Tasks'].includes(o.startTab)?o.startTab:'Habits',startSub:['Today','Measure','Tick','Weekly'].includes(o.startSub)?o.startSub:'Today',planSide:o.planSide!==false,mweeks:[4,5,7].includes(+o.mweeks)?+o.mweeks:7,todayAvoid:o.todayAvoid!==false,cheer:o.cheer!==false,currency:CURRENCIES.includes(o.currency)?o.currency:'Rs.',moneyPeriod:['day','week','month'].includes(o.moneyPeriod)?o.moneyPeriod:'month'}}}
// ---- habits to avoid ----
// A habit with avoid:true counts what happened instead of what was done: log[day] is how many slips (or how many used), and the day is
// "done" (on track) while that stays within the limit: none for a Yes/No habit, at most `target` for a measurable or multiple-a-day one.
// Quit habits from an earlier version (db.quits) are converted into these when data is loaded or restored.
function cleanQuit(r,seen){r=obj(r);const title=str(r.title).trim().slice(0,60);
 if(!title||!DATE.test(str(r.start))||isNaN(date(r.start)))return null;
 let id=str(r.id);if(!safeId(id)||seen.has(id))id=uid();seen.add(id);
 const money=(v,max)=>Number.isFinite(+v)&&+v>0&&+v<=max?Math.round(+v*100)/100:0,
  counts=m=>{const o={};for(const [k,v] of Object.entries(obj(m)).slice(0,4000))if(DATE.test(k)&&Number.isFinite(+v)&&+v>0&&+v<=1000)o[k]=Math.round(+v);return o},
  mode=r.mode==='limit'?'limit':'free',limit=mode==='limit'&&Number.isFinite(+r.limit)&&+r.limit>=1&&+r.limit<=1000?Math.round(+r.limit):mode==='limit'?1:0;
 return {id,title,icon:'i:block',color:/^#[0-9a-f]{3,8}$/i.test(r.color)?r.color:'#f47c7c',mode,start:r.start,limit,unit:str(r.unit).trim().slice(0,20),cost:money(r.cost,1e6),perDay:money(r.perDay,1e5),
  reason:str(r.reason).trim().slice(0,200),remind:HM.test(str(r.remind))?r.remind:'',slips:counts(r.slips),cravings:counts(r.cravings),
  notes:(Array.isArray(r.notes)?r.notes:[]).map(obj).filter(n=>DATE.test(str(n.d))).map(n=>({d:n.d,t:Number.isFinite(+n.t)?+n.t:0,n:str(n.n).trim().slice(0,100)})).slice(-200)}}
function quitToItem(q){const free=q.mode==='free';
 return {id:q.id,title:q.title,icon:q.icon,color:q.color,type:free?'check':'measure',repeat:'daily',date:q.start,target:free?1:q.limit,unit:q.unit,time:q.remind,remind:q.remind?'0':'',notes:q.reason,
  avoid:true,cravings:q.cravings,log:{...q.slips}}}
function migrateQuits(list,items){const seen=new Set(items.map(i=>i.id)),out=[];for(const r of list){const q=cleanQuit(r,new Set());if(!q)continue;const i=cleanItem(quitToItem(q),seen);if(i)out.push(i)}return out}

// ---- how much is stored ----
// Everything is one JSON document on the phone. Android sets no hard limit, but a very large document makes saving and starting slower, and a
// browser's localStorage holds about 5 MB for all three copies. Past MONEY_CAP entries, the oldest are dropped when a backup is restored.
const MONEY_CAP=20000,SIZE_WARN=2*1024*1024,SIZE_HIGH=4*1024*1024;
function storageInfo(){const s=JSON.stringify(db),bytes=typeof TextEncoder==='function'?new TextEncoder().encode(s).length:s.length,money=db.money.length;
 return {bytes,money,items:db.items.length,sessions:db.sessions.length,goals:db.goals.length,plans:db.plans.length,
  level:bytes>=SIZE_HIGH||money>=MONEY_CAP?'full':bytes>=SIZE_WARN||money>=MONEY_CAP*.8?'warn':'ok',
  fill:Math.min(1,Math.max(bytes/SIZE_HIGH,money/MONEY_CAP))}}
const sizeText=b=>b<1024?b+' B':b<1048576?Math.round(b/1024)+' KB':(b/1048576).toFixed(1)+' MB';

// ---- passcode for the expenses (a screen lock, not encryption: the data itself is stored as usual) ----
// Only a salted hash of the 4-digit code is kept. The hash is stretched so that it is not a plain lookup.
const LOCK_LEN=4;
function lockHash(pin,salt){let h1=0xdeadbeef,h2=0x41c6ce57;const t=salt+':'+pin;
 for(let r=0;r<3000;r++)for(let i=0;i<t.length;i++){const c=t.charCodeAt(i);h1=Math.imul(h1^c,2654435761);h2=Math.imul(h2^c,1597334677);h1^=h2>>>15}
 h1=Math.imul(h1^(h1>>>16),2246822507)^Math.imul(h2^(h2>>>13),3266489909);h2=Math.imul(h2^(h2>>>16),2246822507)^Math.imul(h1^(h1>>>13),3266489909);
 return (h2>>>0).toString(16).padStart(8,'0')+(h1>>>0).toString(16).padStart(8,'0')}
const validPin=p=>typeof p==='string'&&/^[0-9]{4}$/.test(p);
function makeLock(pin){const s=Math.random().toString(36).slice(2,10).padEnd(8,'0');return {s,h:lockHash(pin,s)}}
const lockCheck=pin=>!!db.lock&&validPin(pin)&&lockHash(pin,db.lock.s)===db.lock.h;
function cleanLock(l){l=obj(l);return /^[a-z0-9]{1,16}$/.test(str(l.s))&&/^[0-9a-f]{16}$/.test(str(l.h))?{s:l.s,h:l.h}:null}

// ---- clearing data ----
// What each "Clear" button removes. Settings (theme, currency, swipe actions, the passcode) are never touched.
const isHabit=i=>i.repeat!=='once',isTask=i=>i.repeat==='once'&&!i.slot&&!i.note,isPlanItem=i=>i.repeat==='once'&&(i.slot||i.note);
function clearCounts(){const c={habits:db.items.filter(isHabit).length,tasks:db.items.filter(isTask).length,plan:db.items.filter(isPlanItem).length,archive:db.archive.length,
  sessions:db.sessions.length,plans:db.plans.length,money:db.money.length,acc:{}};for(const a of db.accounts)c.acc[a.id]=0;for(const e of db.money)c.acc[e.acc]=(c.acc[e.acc]||0)+1;return c}
// kind: habits | tasks | plan | archive | sessions | plans | money (acc = an account id, or omitted for all accounts) | all
function clearData(kind,acc){
 const dropMoney=ids=>{const gone=db.money.filter(e=>!ids||ids.has(e.acc));
  for(const e of gone){const p=e.rid&&db.plans.find(x=>x.id===e.rid);if(p&&e.due){p.skips=p.skips||[];if(!p.skips.includes(e.due))p.skips.push(e.due)}}   // a recurring payment must not look unpaid just because its record was cleared
  db.money=db.money.filter(e=>!gone.includes(e))};
 if(kind==='habits')db.items=db.items.filter(i=>!isHabit(i));
 else if(kind==='tasks')db.items=db.items.filter(i=>!isTask(i));
 else if(kind==='plan')db.items=db.items.filter(i=>!isPlanItem(i));
 else if(kind==='archive')db.archive=[];
 else if(kind==='sessions'){db.sessions=[];db.timer=null}
 else if(kind==='plans')db.plans=[];
 else if(kind==='goals')db.goals=[];
 else if(kind==='money')dropMoney(acc&&acc!=='all'?new Set([acc]):null);
 else if(kind==='all'){Object.assign(db,{items:[],archive:[],anchors:{},snoozes:[],money:[],sessions:[],timer:null,plans:[],goals:[],accounts:[{id:'main',name:'Main account',icon:'💰',open:0}],moneyAcc:'all',lastAcc:'main',celebrated:'',backedUp:''})}}
// Fills in anything missing on items loaded from older versions. Runs on every render, so it must stay cheap.
function repair(){if(db.quits?.length){db.items.push(...migrateQuits(db.quits,[...db.items,...(db.archive||[])]))}delete db.quits;if(!db.accounts?.length||!db.plans)migrateMoney();db.archive=db.archive||[];db.money=db.money||[];db.sessions=db.sessions||[];db.goals=db.goals||[];db.currency=db.currency||'Rs.';db.moneyPeriod=db.moneyPeriod||'month';for(const i of [...db.items,...db.archive]){i.log=i.log||{};i.sd=i.sd||{};i.days=i.days||[];i.subs=i.subs||[];i.type=i.type==='measure'?'measure':'check';if(i.type==='measure'){i.multi='';i.target=+i.target||1}if(typeof i.cat!=='string')i.cat=''}}

// ---- schedule logic ----
// ---- repeating tasks ----
// A repeating task is one item that moves to its next date when finished. i.recur is like '1d', '2w', '1m', '1y';
// i.recurFrom==='completion' counts from the day it is finished instead of the schedule.
const RECUR=/^([1-9][0-9]{0,2})([dwmy])$/;
function addMonths(s,n){const d=date(s),day=d.getDate();d.setDate(1);d.setMonth(d.getMonth()+n);d.setDate(Math.min(day,new Date(d.getFullYear(),d.getMonth()+1,0).getDate()));return iso(d)}
function stepDate(s,r,k=1){const [,n,u]=RECUR.exec(r),c=+n*k;return u==='d'?add(s,c):u==='w'?add(s,7*c):addMonths(s,u==='m'?c:12*c)}
const recurText=r=>{const m=RECUR.exec(r||'');if(!m)return '';const n=+m[1],u={d:'day',w:'week',m:'month',y:'year'}[m[2]];return n===1?'Every '+u:`Every ${n} ${u}s`};
const isRecurring=i=>i.repeat==='once'&&RECUR.test(i.recur||'');
// The next date after today: on the original schedule (without drifting past month ends), or from today.
function nextDate(i,from=today()){if(!isRecurring(i))return null;if(i.recurFrom==='completion')return stepDate(from,i.recur);
 let k=1,n=stepDate(i.date,i.recur,k);while(n<=from&&k<5000)n=stepDate(i.date,i.recur,++k);return n}
// Finish the current round of a repeating task: forget this round's ticks and move to the next date.
function advance(i){const d=i.date;delete i.log[d];for(const k of Object.keys(i.sd))if(k.startsWith(d+'|'))delete i.sd[k];i.lastDone=today();i.date=nextDate(i)}
// Mark an item done for a day (used by notification actions); repeating tasks move on.
function complete(i,d){const was=i.date;i.log[d]=Math.max(val(i,d),i.type==='measure'||i.multi?i.target:1);if(isRecurring(i)){advance(i);if(d!==was)delete i.log[d]}}
// Moves a task to another day and takes its tick and sub-task ticks along.
function rescheduleTo(i,to){const from=i.date;if(!to||from===to)return;
 if(i.log[from]!==undefined){i.log[to]=i.log[from];delete i.log[from]}
 for(const s of i.subs||[]){const a=from+'|'+s;if(a in i.sd){i.sd[to+'|'+s]=i.sd[a];delete i.sd[a]}}
 i.date=to}
// Why a task cannot be moved back to `to` (empty when it can).
function moveBackError(i,to){if(!DATE.test(to||'')||isNaN(date(to)))return 'Pick a valid day.';
 if(to>=i.date)return `Pick a day before ${fmt(i.date)}.`;
 if(to<add(today(),-365))return 'That is more than a year ago.';
 if(isRecurring(i)&&i.lastDone&&to<=i.lastDone)return `It was last finished on ${fmt(i.lastDone)}. Pick a later day.`;
 return ''}
// ---- reordering (Tasks timeline) ----
// What the timeline shows together for one day and list, in display order (db.items order is the order).
const timelineGroup=(d,list)=>db.items.filter(x=>!x.slot&&!x.note&&due(x,d)&&!done(x,d)&&(x.list||'My Tasks')===(list||'My Tasks'));
// Swaps a task with the neighbour above (-1) or below (+1) in its group. Returns whether anything moved.
function moveInGroup(i,dir){const g=timelineGroup(i.date,i.list),k=g.indexOf(i),j=k+dir;if(k<0||j<0||j>=g.length)return false;
 const a=db.items.indexOf(i),b=db.items.indexOf(g[j]);[db.items[a],db.items[b]]=[db.items[b],db.items[a]];return true}
// Why a task cannot be dropped on `day` (empty when it can).
function dropError(i,day){if(!DATE.test(day||'')||isNaN(date(day)))return 'Pick a valid day.';if(day===i.date)return '';
 if(day<i.date)return moveBackError(i,day);
 return day>add(today(),730)?'That is too far ahead.':''}
// Drops a task on a day, before or after another item (or at the end of that day's list when ref is null).
// Dropping next to an item in another list puts the task in that list. Returns an error message or ''.
function dropTask(i,day,ref,after){const err=dropError(i,day);if(err)return err;
 if(day!==i.date)rescheduleTo(i,day);
 if(ref&&ref!==i&&(ref.list||'')!==(i.list||''))i.list=ref.list||'';
 const from=db.items.indexOf(i);db.items.splice(from,1);let at;
 if(ref&&ref!==i)at=db.items.indexOf(ref)+(after?1:0);
 else{const g=timelineGroup(day,i.list).filter(x=>x!==i),last=g[g.length-1];at=last?db.items.indexOf(last)+1:from}
 db.items.splice(at,0,i);return ''}

// Finish a task today although it is scheduled for another day (planned for tomorrow, done now).
// A repeating task keeps its rhythm; a one-off task simply moves to today.
function doneToday(i){const t=today();if(isRecurring(i)){complete(i,t);return}rescheduleTo(i,t);complete(i,t)}

const val=(i,d)=>i.log[d]||0;
// "Done" for a habit to avoid means on track: from its start day to today, within the limit (none for a Yes/No habit).
const avoidOk=(i,d)=>d>=i.date&&d<=today()&&val(i,d)<=(i.type==='measure'||i.multi?i.target:0),
 done=(i,d)=>i.avoid?avoidOk(i,d):val(i,d)>=(i.type==='measure'||i.multi?i.target:1);
const count=(i,d)=>W.filter((_,n)=>done(i,add(monday(d),n))).length;
// Skips are single days; pauses are ranges (to:'' means until resumed). A skipped day neither counts nor breaks a streak.
const pausedOn=(i,d)=>(i.pauses||[]).find(p=>d>=p.from&&(!p.to||d<=p.to)),skipped=(i,d)=>(i.skips||[]).includes(d)||!!pausedOn(i,d);
const weekPaused=(i,w)=>W.every((_,k)=>skipped(i,add(w,k)));
function pauseFor(i,days){const t=today(),to=days?add(t,days-1):'',cur=pausedOn(i,t);if(cur)cur.to=to;else(i.pauses=i.pauses||[]).push({from:t,to})}
function resume(i){const t=today();i.pauses=(i.pauses||[]).flatMap(p=>p.from<=t&&(!p.to||p.to>=t)?(p.from<t?[{from:p.from,to:add(t,-1)}]:[]):[p])}
function toggleSkip(i,d){const s=i.skips||[];i.skips=s.includes(d)?s.filter(x=>x!==d):[...s,d].slice(-400)}
function due(i,d){if(i.repeat==='once')return i.date===d;if(d<i.date)return false;if(skipped(i,d)&&!done(i,d))return false;if(i.repeat==='days')return i.days.includes(dow(d));return i.repeat!=='week'||done(i,d)||count(i,d)<i.times}
function streakOf(i){let n=0,d=today();if(i.repeat==='week'){d=monday(d);if(count(i,d)<i.times)d=add(d,-7);
  while(d>=monday(i.date)){if(count(i,d)>=i.times)n++;else if(!weekPaused(i,d))break;d=add(d,-7)}return {n,unit:'weeks'}}
 if(!done(i,d)&&!i.avoid)d=add(d,-1);while(d>=i.date){if(due(i,d)){if(!done(i,d))break;n++}d=add(d,-1)}return {n,unit:'days'}}
const unitName=s=>s.n===1?s.unit.slice(0,-1):s.unit;   // 1 day, 2 days
const streak=i=>{const s=streakOf(i);return s.n+' '+unitName(s)};

// ---- stats (computed on demand for the stats sheet) ----
// Longest run so far. Today never breaks a run while it is still pending.
function bestStreak(i){const t=today();let run=0,best=0;
 if(i.repeat==='week'){const cur=monday(t);for(let w=monday(i.date);w<=cur;w=add(w,7)){if(count(i,w)>=i.times){run++;best=Math.max(best,run)}else if(w!==cur&&!weekPaused(i,w))run=0}return {n:best,unit:'weeks'}}
 for(let d=i.date;d<=t;d=add(d,1)){if(!due(i,d))continue;if(done(i,d)){run++;best=Math.max(best,run)}else if(d!==t)run=0}
 return {n:best,unit:'days'}}
// Share of expected completions achieved over the last `days` days (weekly goals: over the weeks they touch).
function rate(i,days=30){const t=today();
 if(i.repeat==='week'){const weeks=Math.max(1,Math.ceil(days/7));let got=0,want=0;for(let k=0;k<weeks;k++){const w=add(monday(t),-7*k);if(add(w,6)<i.date||(weekPaused(i,w)&&count(i,w)<i.times))continue;got+=Math.min(count(i,w),i.times);want+=i.times}return want?Math.round(got/want*100):0}
 let got=0,want=0;for(let k=0;k<days;k++){const d=add(t,-k);if(d<i.date||!due(i,d))continue;if(done(i,d)){got++;want++}else if(d!==t)want++}
 return want?Math.round(got/want*100):0}
// Per-week totals for the last n weeks, oldest first: summed amounts for measurable habits, completed days otherwise.
function weekTotals(i,n=12){const m=monday(today());return Array.from({length:n},(_,k)=>{const w=add(m,-7*(n-1-k));return W.reduce((s,_,x)=>{const d=add(w,x);return s+(i.type==='measure'?val(i,d):done(i,d)?1:0)},0)})}
// How many of today's habits are finished. Skipped, paused and already-met weekly habits are not counted.
function habitsToday(t=today()){const l=db.items.filter(i=>i.repeat!=='once'&&!i.avoid&&(due(i,t)||done(i,t)));   // habits to avoid are on track by default, so they stay out of the "x of y done" count
 return {total:l.length,done:l.filter(i=>done(i,t)).length}}
// Completion by weekday over recent weeks (daily and selected-day habits): [{due,done}] for Mon..Sun. Today still pending is ignored.
function weekdayRates(i,weeks=12){const t=today(),r=Array.from({length:7},()=>({due:0,done:0}));if(i.repeat==='week')return r;
 for(let k=0;k<weeks*7;k++){const d=add(t,-k);if(d<i.date||!due(i,d))continue;if(done(i,d)){r[dow(d)].due++;r[dow(d)].done++}else if(d!==t)r[dow(d)].due++}return r}
function totalOf(i){return i.type==='measure'?Object.values(i.log).reduce((s,v)=>s+v,0):Object.keys(i.log).filter(d=>done(i,d)).length}

// ---- accounts and recurring payments: validation and migration ----
const safeId=s=>/^[\w-]{1,64}$/.test(s);
function cleanAccount(r,seen){if(!r||typeof r!=='object'||Array.isArray(r))return null;let id=str(r.id);if(!safeId(id)||seen.has(id))id=uid();seen.add(id);
 const open=Math.round(+r.open*100)/100;
 return {id,name:str(r.name).trim().slice(0,30)||'Account',icon:str(r.icon).slice(0,4)||'💰',open:Number.isFinite(open)&&Math.abs(open)<=1e9?open:0}}
function cleanPlan(r,seen,accIds,fallback){r=obj(r);const amt=Math.round(+r.amt*100)/100,name=str(r.name).trim().slice(0,60);
 if(!name||!['out','in'].includes(r.type)||!Number.isFinite(amt)||amt<=0||amt>1e9||!RECUR.test(str(r.every))||!DATE.test(str(r.start))||isNaN(date(r.start)))return null;
 let id=str(r.id);if(!safeId(id)||seen.has(id))id=uid();seen.add(id);
 return {id,name,type:r.type,amt,cat:str(r.cat).slice(0,30),via:str(r.via).slice(0,30),acc:accIds.has(str(r.acc))?str(r.acc):fallback,every:r.every,start:r.start,auto:r.auto===true,init:+r.init>0&&+r.init<=1e9?Math.round(+r.init*100)/100:0,   // init: what was already paid before tracking began
  skips:(Array.isArray(r.skips)?r.skips:[]).filter(d=>DATE.test(str(d))).slice(-500)}}
// Makes sure there is at least one account and that every entry, plan and selection points at one that exists.
function migrateMoney(){if(!Array.isArray(db.accounts)||!db.accounts.length)db.accounts=[{id:'main',name:'Main account',icon:'💰',open:0}];
 const ids=new Set(db.accounts.map(a=>a.id)),first=db.accounts[0].id;
 db.money=db.money||[];db.plans=db.plans||[];
 for(const e of db.money)if(!ids.has(e.acc))e.acc=first;
 for(const p of db.plans)if(!ids.has(p.acc))p.acc=first;
 if(db.moneyAcc!=='all'&&!ids.has(db.moneyAcc))db.moneyAcc='all';if(!ids.has(db.lastAcc))db.lastAcc=first}
