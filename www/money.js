// money.js: expenses and money received, with totals for a day, a week or a month.
// Everything is stored in db.money (see sanitize in core.js) and never leaves the phone.

// ---- data and formatting ----
const MONEY_CATS={out:['Food','Travel','Bills','Shopping','Health','Fun','Savings','Other'],in:['Salary','Gift','Refund','Interest','Other']};
const DOT='•';   // categories are shown with a plain dot
const MONEY_VIA=['Cash','UPI','Card','Bank'];
const r2=n=>Math.round(n*100)/100;
// "Rs.1,250.50": Indian digit grouping for Rs. and ₹, the phone's own style for other currencies.
function moneyFmt(n){const c=db.currency||'Rs.',v=r2(Math.abs(n));return (n<0?'−':'')+c+v.toLocaleString(c==='Rs.'||c==='₹'?'en-IN':LOCALE,{minimumFractionDigits:Number.isInteger(v)?0:2,maximumFractionDigits:2})}
// A total with its sign, or plain zero.
const signedTotal=(n,sign)=>n?sign+moneyFmt(Math.abs(n)):moneyFmt(0);
const moneySigned=e=>(e.type==='out'?'−':'+')+moneyFmt(e.amt);
// "1,250.50", "Rs. 100" and "100" all become numbers; anything else (empty, letters, "1.2.3") is NaN.
const parseAmt=t=>{const x=String(t??'').replace(/rs\.?/gi,'').replace(/[,\s₹$€£¥]/g,'');return /^(\d+(\.\d*)?|\.\d+)$/.test(x)?r2(+x):NaN};

// ---- periods ----
function moneyRange(period,anchor){
 if(period==='day')return {from:anchor,to:anchor,label:fmt(anchor,{weekday:'short',day:'numeric',month:'short'})};
 if(period==='week'){const f=monday(anchor),l=add(f,6);return {from:f,to:l,label:`${fmt(f)} – ${fmt(l)}`}}
 const f=anchor.slice(0,7)+'-01';return {from:f,to:add(addMonths(f,1),-1),label:fmt(f,{month:'long',year:'numeric'})}}
const moneyShift=(period,anchor,dir)=>period==='day'?add(anchor,dir):period==='week'?add(anchor,7*dir):addMonths(anchor.slice(0,7)+'-01',dir);

// ---- totals ----
// Everything the stats need for the days from..to: totals, spending by category and by payment method, per-day amounts, the entries.
function moneyStats(from,to,acc=db.moneyAcc){
 const list=db.money.filter(e=>e.date>=from&&e.date<=to&&(acc==='all'||e.acc===acc)).sort((a,b)=>b.date.localeCompare(a.date)||b.ts-a.ts);
 const out=list.filter(e=>e.type==='out'),inn=list.filter(e=>e.type==='in'),sum=l=>r2(l.reduce((s,e)=>s+e.amt,0));
 const group=(l,key)=>{const m=new Map();for(const e of l){const k=key(e);m.set(k,r2((m.get(k)||0)+e.amt))}
  const total=sum(l);return [...m].map(([name,amt])=>({name,amt,pct:total?Math.round(amt/total*100):0})).sort((a,b)=>b.amt-a.amt||a.name.localeCompare(b.name))};
 const days=[];for(let d=from;d<=to&&days.length<400;d=add(d,1)){const o=sum(out.filter(e=>e.date===d)),i=sum(inn.filter(e=>e.date===d));days.push({date:d,out:o,in:i})}
 return {out:sum(out),in:sum(inn),net:r2(sum(inn)-sum(out)),count:list.length,byCat:group(out,e=>e.cat||'Other'),byVia:group(out,e=>e.via||'Other'),days,list}}
// Checks the form values; returns an error message, or '' when the entry can be added.
function moneyCheck(f){const a=parseAmt(f.amt);
 if(!Number.isFinite(a)||a<=0)return 'Enter an amount greater than zero.';if(a>1e9)return 'That amount is too large.';
 if(!DATE.test(f.date||'')||isNaN(date(f.date)))return 'Pick a valid date.';if(f.date>today())return 'That day has not arrived yet.';return ''}

// ---- screen ----
document.body.insertAdjacentHTML('beforeend','<dialog id="money" aria-label="Expenses"></dialog>');
let mf={type:'out',amt:'',note:'',cat:'',via:'Cash',date:'',acc:'',plan:'',edit:null},mv={anchor:'',tab:'add'};
const scope=()=>db.moneyAcc;                                                                       // 'all' or an account id
const formAcc=()=>scope()!=='all'?scope():(accById(mf.acc)?mf.acc:db.lastAcc);                       // the account a new entry goes to
const totalBalance=()=>r2(db.accounts.reduce((s,a)=>s+accBalance(a.id),0));
// Category and payment method last used for this kind of entry (so a repeat entry is two taps).
function moneyDefaults(type){const last=[...db.money].reverse().find(e=>e.type===type);return {cat:last?.cat||MONEY_CATS[type][0],via:last?.via||'Cash'}}
let moneyUnlocked=false;   // true while the expenses screen is open after the passcode was entered
function moneyOpen(){if(db.lock&&!moneyUnlocked&&typeof lockPrompt==='function')return lockPrompt('Expenses are locked','Enter your passcode',()=>{moneyUnlocked=true;moneyOpen()});autoPostPlans();Object.assign(mf,{type:'out',amt:'',note:'',date:today(),edit:null,acc:db.lastAcc,plan:''},moneyDefaults('out'));mv.anchor=today();mv.tab='add';moneyRender();$('#money').showModal();
 if(db.accounts.length>1)accountSheet()}                                                          // with several accounts, ask which one first
// The account a payment comes from when you tap Paid: the one you are working in, else the one used last.
const payAcc=()=>scope()!=='all'?scope():db.lastAcc;
// Records recurring payments set to add themselves (at start-up, once a day, and when Expenses opens).
function autoPostPlans(){const n=plansAutoPost();if(n){save();render();toast(`Added ${n} recurring payment${n>1?'s':''}`)}}
const bars=rows=>{const max=Math.max(...rows.map(r=>r.amt),1);
 return rows.map(r=>`<div class="hbar"><div class="hl"><span><i class="dot">${DOT}</i> ${esc(r.name)}</span><span>${moneyFmt(r.amt)} <small>${r.pct}%</small></span></div><div class="ht"><i style="width:${Math.max(2,Math.round(r.amt/max*100))}%"></i></div></div>`).join('')||'<p class="muted">Nothing spent in this period.</p>'};
// One bar per day of spending. Thin bars on a quiet grid; tap a bar for its amounts (also listed in the table below).
function dayChart(days,period){const max=Math.max(...days.map(d=>d.out),0);if(!max)return '';
 const lab=d=>period==='week'?fmt(d,{weekday:'narrow'}):(+d.slice(8)%5===0||d.slice(8)==='01'?String(+d.slice(8)):'');
 return `<div class="dchart" role="group" aria-label="Spent per day"><div class="dgrid"><span>${moneyFmt(max)}</span><span>${moneyFmt(max/2)}</span><span>0</span></div>
  <div class="dbars" style="--n:${days.length}">${days.map(d=>`<button class="dbar${d.date===today()?' now':''}" data-x="mbar" data-v="${d.date}" aria-label="${fmt(d.date)}: spent ${moneyFmt(d.out)}"><i style="height:${Math.max(d.out?3:0,d.out/max*100)}%"></i><small>${lab(d.date)}</small></button>`).join('')}</div></div>
  <p class="muted" id="mhover">Tap a bar to see that day.</p>`}
// Small symbols instead of the words Spent / Received / Net (each has a text label for screen readers).
const sym=k=>k==='out'?`<i class="sym out" role="img" aria-label="Spent" title="Spent">${svg('north_east')}</i>`:k==='in'?`<i class="sym in" role="img" aria-label="Received" title="Received">${svg('south_west')}</i>`:`<i class="sym net" role="img" aria-label="Net" title="Net">=</i>`;
const netText=n=>n?(n<0?'−':'+')+moneyShort(Math.abs(n)):moneyShort(0);
const accName=id=>accById(id)?.name||'';
function moneyRender(){const d=$('#money'),keep=d.scrollTop,P=db.moneyPeriod,r=moneyRange(P,mv.anchor),st=moneyStats(r.from,r.to),td=moneyStats(today(),today()),mo=moneyStats(...(x=>[x.from,x.to])(moneyRange('month',today())));
 if(mf.edit)mv.tab='add';                                           // editing an entry always happens on the Add tab
 const out=mf.type==='out',cats=MONEY_CATS[mf.type],many=db.accounts.length>1,canNext=moneyRange(P,moneyShift(P,mv.anchor,1)).from<=today();
 const tile=(t,s)=>`<div class="mtile"><small>${t}</small><div class="mrow">${sym('out')}<b>${moneyShort(s.out)}</b></div><div class="mrow">${sym('in')}<b class="pos">${moneyShort(s.in)}</b></div></div>`;
 const chip=(k,v,on,label)=>`<button type="button" class="chipb${on?' sel':''}" data-x="${k}" data-v="${esc(v)}">${label??esc(v)}</button>`;
 const txRow=e=>`<button class="mtx${mf.edit===e.id?' sel':''}" data-x="medit" data-v="${e.id}"><span class="ci dot">${DOT}</span><span class="grow"><b>${esc(e.note||e.cat||'Entry')}</b><small>${esc([e.cat,e.via,scope()==='all'&&many?accName(e.acc):''].filter(Boolean).join(' · '))}</small></span><b class="${e.type==='in'?'pos':''}">${moneySigned(e)}</b></button>`,
  recent=db.money.filter(e=>scope()==='all'||e.acc===scope()).sort((a,b)=>b.ts-a.ts).slice(0,2);
 // the account you are working in (tap to switch, add or edit accounts)
 const a=scope()==='all'?null:accById(scope()),accBar=`<button class="accbar" data-x="macc" aria-label="Account: ${esc(a?a.name:'All accounts')}. Change"><span class="ci">${a?a.icon:'🗂️'}</span><b class="grow">${esc(a?a.name:'All accounts')}</b><b class="bal">${moneyShort(a?accBalance(a.id):totalBalance())}</b>${svg('chevron_right')}</button>`;
 // ---- Entries: the transactions of the period, grouped by day ----
 let list='',cur='';for(const e of st.list){if(e.date!==cur){cur=e.date;const o=st.days.find(x=>x.date===cur);list+=`<h3 class="sechead">${fmt(cur,{weekday:'short',day:'numeric',month:'short'})}${o?` <span>${o.out?'−'+moneyShort(o.out):''}${o.out&&o.in?' · ':''}${o.in?'+'+moneyShort(o.in):''}</span>`:''}</h3>`}
  list+=txRow(e)}
 // ---- Add: due recurring payments, today and this month at a glance, then a compact form ----
 const due=plansDue(),
  banner=due.length?`<div class="dueban"><b>${due.length} recurring payment${due.length>1?'s':''} due</b>${due.slice(0,2).map(x=>`<div class="duerow"><span class="grow">${esc(x.plan.name)}<small>${fmt(x.row.date,{weekday:'short',day:'numeric',month:'short'})}</small></span><b>${moneyShort(x.plan.amt)}</b><button class="btn-save sm" data-x="plan-pay" data-id="${x.plan.id}" data-v="${x.row.date}">${x.plan.type==='in'?'Received':'Paid'}</button></div>`).join('')}${due.length>2?`<button class="linkbtn" data-x="mtab" data-v="plans">See all ${due.length}</button>`:''}</div>`:'';
 const entryAcc=mf.edit?mf.acc:formAcc();
 // Below "Paid via": pick a saved recurring payment to fill everything in.
 const savedPlans=db.plans.filter(p=>p.type==='out'),
  paidTo=out&&!mf.edit&&savedPlans.length?`<div class="chiprow" role="group" aria-label="Paid to"><span class="rl">Paid to</span>${savedPlans.map(p=>chip('mplan',p.id,mf.plan===p.id,esc(p.name))).join('')}</div>`:'';
 const add=`${banner}<div class="mtiles">${tile('Today',td)}${tile('This month',mo)}</div>
  <section class="mform"><div class="mtop"><div class="seg sm" role="group" aria-label="Type"><button data-x="mtype" data-v="out" class="${out?'sel':''}" aria-pressed="${out}">Expense</button><button data-x="mtype" data-v="in" class="${out?'':'sel'}" aria-pressed="${!out}">Received</button></div>
    <label class="mdate"><input type="date" id="mdate" value="${mf.date}" aria-label="Date"></label></div>
   <div class="mline"><div class="amtrow"><span class="cur">${esc(db.currency)}</span><input id="mamt" inputmode="decimal" placeholder="0" value="${esc(mf.amt)}" autocomplete="off" aria-label="Amount"></div>
    <input id="mnote" placeholder="${out?'For what? e.g. Breakfast':'From whom? e.g. Salary'}" maxlength="120" value="${esc(mf.note)}" autocomplete="off" aria-label="Note"></div>
   ${many&&(scope()==='all'||mf.edit)?`<div class="chiprow" role="group" aria-label="Account"><span class="rl">Account</span>${db.accounts.map(x=>chip('mformacc',x.id,entryAcc===x.id,x.icon+' '+esc(x.name))).join('')}</div>`:''}
   <div class="chips" role="group" aria-label="Category">${cats.map(c=>chip('mcat',c,mf.cat===c,'<i class="dot">'+DOT+'</i> '+c)).join('')}</div>
   <div class="chips" role="group" aria-label="${out?'Paid via':'Received via'}"><span class="rl">${out?'Paid via':'Received via'}</span>${MONEY_VIA.map(v=>chip('mvia',v,mf.via===v)).join('')}</div>
   ${paidTo}
   <button class="btn-save wide" data-x="madd">${svg(mf.edit?'check':'add')}${mf.edit?'Save changes':out?'Add expense':'Add money received'}</button>
   ${mf.edit?`<div class="tbtns"><button data-x="mcancel">Cancel</button><button class="btn-delete" data-x="mdel">${svg('delete')}Delete</button></div>`:''}</section>
  ${recent.length?`<h3 class="sechead">Recent</h3>${recent.map(txRow).join('')}`:''}`;
 // ---- Stats and Entries share the period controls ----
 const period=`<div class="seg sm" role="group" aria-label="Period">${[['day','Day'],['week','Week'],['month','Month']].map(([v,t])=>`<button data-x="mperiod" data-v="${v}" class="${P===v?'sel':''}" aria-pressed="${P===v}">${t}</button>`).join('')}</div>
   <div class="pnav"><button class="icon sm" data-x="mprev" aria-label="Previous">${svg('arrow_back')}</button><b class="grow">${r.label}</b>${mv.anchor!==today()&&moneyRange(P,today()).from!==r.from?'<button data-x="mnow" class="pill">Now</button>':''}<button class="icon sm" data-x="mnext" aria-label="Next"${canNext?'':' disabled'}>${svg('chevron_right')}</button></div>`;
 const stats=`<div class="mtot"><div>${sym('out')}<b>${moneyShort(st.out)}</b></div><div>${sym('in')}<b class="pos">${moneyShort(st.in)}</b></div><div>${sym('net')}<b class="${st.net<0?'neg':'pos'}">${netText(st.net)}</b></div></div>
   <h3 class="sechead">Spending by category</h3>${bars(st.byCat)}
   ${st.byVia.length?`<h3 class="sechead">Paid via</h3><div class="viarow">${st.byVia.map(v=>`<span class="vchip"><b>${esc(v.name)}</b> ${moneyShort(v.amt)}</span>`).join('')}</div>`:''}
   ${scope()==='all'&&many?`<h3 class="sechead">Balances</h3><div class="viarow">${db.accounts.map(x=>`<span class="vchip">${x.icon} <b>${esc(x.name)}</b> ${moneyShort(accBalance(x.id))}</span>`).join('')}</div>`:''}
   ${P!=='day'&&st.out?`<h3 class="sechead">Spent per day</h3>${dayChart(st.days,P)}`:''}`;
 // ---- Recurring: plans and how they are going ----
 const plans=db.plans;      // plans are not tied to an account: you pick the account when you pay
 const planCard=p=>{const s=planState(p),t=s.target,over=s.due.length,when=d=>fmt(d,{day:'numeric',month:'short'});
  return `<div class="plan${over?' isdue':''}"><button class="pmain" data-x="plan-open" data-id="${p.id}"><span class="ci dot">${DOT}</span><span class="grow"><b>${esc(p.name)}</b><small>${freqText(p.every)}${p.auto?' · automatic':''}${p.auto&&many?' · from '+esc(accName(p.acc)):''}</small>
    <small class="${over?'warn':''}">${over?`${over} due${s.overdue.length?` since ${when(s.due[0].date)}`:' today'}`:t?'Next '+when(t.date):'—'}</small><small>${s.paidCount}× ${p.type==='in'?'received':'paid'} · ${moneyShort(s.total)}</small></span><b class="${p.type==='in'?'pos':''}">${moneyShort(p.amt)}</b></button>
   ${t&&!p.auto||over?`<button class="${over?'btn-save':''} sm" data-x="plan-pay" data-id="${p.id}" data-v="${t.date}">${over?(p.type==='in'?'Received':'Paid'):'Pay early'}</button>`:''}</div>`};
 const plansPanel=`<div class="row plhead"><h3 class="grow sechead">Recurring payments</h3><button class="btn-save sm" data-x="plan-new">${svg('add')}New</button></div>
  ${plans.length?plans.map(planCard).join(''):'<p class="muted">Payments that repeat, such as a weekly saving, rent or a salary. Add one and it keeps track of what is paid, due or skipped.</p>'}`;
 const tabs=`<div class="seg mtabs" role="tablist">${[['add','Add'],['stats','Stats'],['entries','Entries'],['plans','Repeat']].map(([v,t])=>`<button role="tab" data-x="mtab" data-v="${v}" aria-selected="${mv.tab===v}" class="${mv.tab===v?'sel':''}">${t}</button>`).join('')}</div>`;
 redraw(d,`<div class="row"><button data-x="close-money" class="icon" aria-label="Back">${svg('arrow_back')}</button><h2 class="grow">Expenses</h2><button class="pill exp" data-x="mexport" aria-label="Export as CSV">${svg('ios_share')}Export</button></div>${accBar}${tabs}`
  +(mv.tab==='add'?add:mv.tab==='stats'?`<section class="mstats">${period}${stats}</section>`:mv.tab==='plans'?`<section class="mstats">${plansPanel}</section>`:`<section class="mstats">${period}<h3 class="sechead">Entries <span>${st.count}</span></h3>${list||'<p class="muted">No entries in this period yet.</p>'}</section>`));
 enhance();d.scrollTop=keep}
const mfRead=()=>{mf.amt=$('#mamt')?.value??mf.amt;mf.note=$('#mnote')?.value??mf.note};
document.addEventListener('input',e=>{if(e.target.id==='mamt'||e.target.id==='mnote')mfRead()});
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&(e.target.id==='mamt'||e.target.id==='mnote')){e.preventDefault();$('#money [data-x=madd]')?.click()}});
// Adds a new entry, or saves the one being edited.
function moneySave(){mfRead();const err=moneyCheck(mf);if(err)return alert(err);
 const acc=mf.edit?mf.acc:formAcc(),e={type:mf.type,amt:parseAmt(mf.amt),note:mf.note.trim(),cat:mf.cat,via:mf.via,date:mf.date,acc},label=`${e.note||e.cat} ${moneySigned(e)}${e.via?' ('+e.via+')':''}`;
  if(mf.edit){const x=db.money.find(m=>m.id===mf.edit);mf.edit=null;if(x)return undoable('Updated: '+label,()=>Object.assign(x,e))}
 const plan=mf.plan?db.plans.find(p=>p.id===mf.plan):null,target=plan?planState(plan).target:null;
 mf.amt='';mf.note='';mf.plan='';
 undoable('Added: '+label+(plan?' · '+plan.name:''),()=>{
  const entry={id:uid(),ts:Date.now(),...e};
  if(plan&&target){entry.rid=plan.id;entry.due=target.date}                                                 // settles that occurrence of the plan
  db.money.push(entry);db.lastAcc=acc});
 $('#mamt')?.focus()}

// ---- CSV export ----
// A file that opens correctly in Excel and Google Sheets: UTF-8 with a byte-order mark, CRLF line ends, quotes doubled,
// and text that a spreadsheet could read as a formula (starting with = + - @) is defused with a leading apostrophe.
const CSV_EOL=String.fromCharCode(13,10),CSV_BOM=String.fromCharCode(0xFEFF);
const csvText=v=>{let s=String(v??'');if(/^[=+\-@\t\r]/.test(s))s="'"+s;return /[",\r\n]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s};
function moneyCsv(from,to,acc='all'){
 const names=new Map(db.accounts.map(a=>[a.id,a.name]));
 const rows=db.money.filter(e=>e.date>=from&&e.date<=to&&(acc==='all'||e.acc===acc)).sort((a,b)=>a.date.localeCompare(b.date)||a.ts-b.ts);
 const head=['Date','Type','Account','Category','Note','Method','Amount','Signed amount','Currency'];
 const lines=rows.map(e=>[e.date,e.type==='out'?'Expense':'Received',csvText(names.get(e.acc)||''),csvText(e.cat),csvText(e.note),csvText(e.via),e.amt.toFixed(2),(e.type==='out'?-e.amt:e.amt).toFixed(2),csvText(db.currency)].join(','));
 return CSV_BOM+[head.join(','),...lines].join(CSV_EOL)+CSV_EOL}
// The ready-made ranges offered by the export sheet.
function exportRanges(now=today()){const d=moneyRange('day',now),w=moneyRange('week',now),m=moneyRange('month',now),y=now.slice(0,4);
 const span=r=>r.from===r.to?fmt(r.from,{day:'numeric',month:'short',year:'numeric'}):`${fmt(r.from,{day:'numeric',month:'short'})} – ${fmt(r.to,{day:'numeric',month:'short',year:'numeric'})}`;
 return [{id:'today',label:'Today',from:d.from,to:d.to},{id:'week',label:'This week',from:w.from,to:w.to},{id:'month',label:'This month',from:m.from,to:m.to},{id:'year',label:'This year',from:y+'-01-01',to:y+'-12-31'}].map(r=>({...r,text:span(r)}))}
// Why a custom range cannot be exported (empty when it can).
function exportRangeError(from,to){if(!DATE.test(from||'')||isNaN(date(from))||!DATE.test(to||'')||isNaN(date(to)))return 'Pick both dates.';
 return from>to?'The start date must be on or before the end date.':''}
const exportFileName=(from,to)=>`daytrack-expenses_${from}${from===to?'':'_to_'+to}.csv`;

// ---- the export sheet: pick a range, get a CSV file ----
let xr={from:'',to:'',all:false};
const exAcc=()=>xr.all?'all':scope();            // export the account you are in, or all of them
function exportSheet(fresh){if(fresh||!xr.from){const m=moneyRange('month',today());xr={from:m.from,to:today(),all:false}}
 const d=x=>fmt(x,{day:'numeric',month:'short',year:'numeric'});
 pop(`<div class="row"><h2 class="grow">Export expenses</h2><button data-x="close" class="icon sm" aria-label="Close">${svg('close')}</button></div>
  <p class="muted">Saves a CSV file with every expense and every amount received, ready for Excel or Google Sheets.</p>
  ${scope()!=='all'&&db.accounts.length>1?`<div class="chips" role="group" aria-label="Account"><span class="rl">Account</span><button type="button" class="chipb${xr.all?'':' sel'}" data-x="xall" data-v="0">${esc(accName(scope()))}</button><button type="button" class="chipb${xr.all?' sel':''}" data-x="xall" data-v="1">All accounts</button></div>`:''}
  ${exportRanges().map(r=>{const n=moneyStats(r.from,r.to,exAcc()).count;return `<button class="xopt" data-x="xdo" data-v="${r.id}"><span class="grow"><b>${r.label}</b><small>${r.text}</small></span><small>${n} entr${n===1?'y':'ies'}</small></button>`}).join('')}
  <div class="xcustom"><b>Custom range</b><div class="xdates"><button data-x="xfrom">From <b>${d(xr.from)}</b></button><button data-x="xto">To <b>${d(xr.to)}</b></button></div>
   <button class="btn-save wide" data-x="xdo" data-v="custom">${svg('ios_share')}Export this range</button></div>
  <input type="hidden" id="xfrom" data-kind="date" value="${xr.from}"><input type="hidden" id="xto" data-kind="date" value="${xr.to}">
  <button data-x="close" class="btn-cancel">Cancel</button>`)}
// Saves text as a file: the share sheet on Android, a download in a browser.
async function saveText(name,text,mime='text/csv'){
 if(P)return share(name,text,true);
 const url=URL.createObjectURL(new Blob([text],{type:mime+';charset=utf-8'})),a=document.createElement('a');
 a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),4000)}
async function exportDo(id){const r=id==='custom'?{from:xr.from,to:xr.to,label:'Custom range'}:exportRanges().find(x=>x.id===id);if(!r)return;
 if(id==='custom'){const err=exportRangeError(r.from,r.to);if(err)return alert(err)}
 const acc=exAcc(),n=moneyStats(r.from,r.to,acc).count;if(!n)return alert('No entries to export for that range.');
 $('#pop').close();await saveText(exportFileName(r.from,r.to),moneyCsv(r.from,r.to,acc));toast(`Exported ${n} entr${n===1?'y':'ies'} (${r.label.toLowerCase()})`)}

// ---- accounts ----
const accById=id=>db.accounts.find(a=>a.id===id);
// Money in an account: its opening balance plus everything received, minus everything spent.
const accBalance=id=>{const a=accById(id);return r2((a?.open||0)+db.money.filter(e=>e.acc===id).reduce((s,e)=>s+(e.type==='in'?e.amt:-e.amt),0))};
// Large amounts shortened so they always fit a tile: Rs.1.25L, Rs.3.4Cr (Indian) or $1.2M.
function moneyShort(n){const c=db.currency||'Rs.',v=Math.abs(n),full=moneyFmt(n),inr=c==='Rs.'||c==='₹',sign=n<0?'−':'',f=x=>+x.toFixed(2);
 if(inr){if(v>=1e7)return sign+c+f(v/1e7)+'Cr';if(v>=1e5)return sign+c+f(v/1e5)+'L';return full.length<=11?full:sign+c+moneyFmt(Math.round(v)).slice(c.length)}
 return full.length<=11?full:sign+c+new Intl.NumberFormat('en',{notation:'compact',maximumFractionDigits:2}).format(v)}

// ---- recurring payments (for example a weekly payment to a savings trust) ----
// A plan is {id,name,type,amt,cat,via,acc,every,start,auto,skips}. Each occurrence (start, start+every, ...) is paid, skipped, due
// (its date has come) or upcoming. A payment is a normal entry that remembers its plan (rid) and which occurrence it settles (due).
const FREQS=[['1d','Daily'],['1w','Weekly'],['2w','Every 2 weeks'],['1m','Monthly'],['3m','Every 3 months'],['1y','Yearly']];
const freqText=r=>(FREQS.find(f=>f[0]===r)||[0,recurText(r)])[1];
function planDates(p,upTo,limit=800){const out=[];for(let k=0;k<limit;k++){const d=k?stepDate(p.start,p.every,k):p.start;if(d>upTo)break;out.push(d)}return out}
function planState(p,now=today()){
 const paid=new Map(db.money.filter(e=>e.rid===p.id&&e.due).map(e=>[e.due,e])),skips=new Set(p.skips||[]),dates=planDates(p,now);
 const st=(d,future)=>({date:d,state:paid.has(d)?'paid':skips.has(d)?'skipped':future?'upcoming':'due',entry:paid.get(d)||null});
 const rows=dates.map(d=>st(d,false)),ahead=[0,1,2].map(k=>st(stepDate(p.start,p.every,dates.length+k),true));      // the next three occurrences
 const due=rows.filter(r=>r.state==='due'),mine=db.money.filter(e=>e.rid===p.id);
 return {rows,ahead,due,overdue:due.filter(r=>r.date<now),paidCount:mine.length,paidTotal:r2(mine.reduce((s,e)=>s+e.amt,0)),total:r2((+p.init||0)+mine.reduce((s,e)=>s+e.amt,0)),
  target:due[0]||ahead.find(r=>r.state==='upcoming')||null}}     // what to act on next: the oldest unpaid occurrence, or the next one coming
// Records a payment for one occurrence (paidOn defaults to today). Returns the entry, or null when it was already paid.
function planPay(p,due,paidOn=today(),acc=p.acc||db.lastAcc,amt=p.amt){if(db.money.some(e=>e.rid===p.id&&e.due===due))return null;
 const e={id:uid(),type:p.type,amt,note:p.name,cat:p.cat,via:p.via,acc,date:paidOn,ts:Date.now(),rid:p.id,due};db.money.push(e);db.lastAcc=acc;return e}
function planSkip(p,due){p.skips=p.skips||[];if(!p.skips.includes(due))p.skips.push(due)}
const planSkipOverdue=(p,now=today())=>planState(p,now).overdue.forEach(r=>planSkip(p,r.date));
// Plans set to add themselves: records every occurrence that has come due, dated on its due date. Returns how many were added.
function plansAutoPost(now=today()){let n=0;for(const p of db.plans.filter(x=>x.auto))for(const r of planState(p,now).due)if(planPay(p,r.date,r.date))n++;return n}
// The occurrences that need attention now (due today or earlier), across all plans, oldest first.
const plansDue=(now=today())=>db.plans.flatMap(p=>planState(p,now).due.map(r=>({plan:p,row:r}))).sort((a,b)=>a.row.date.localeCompare(b.row.date));

// ---- accounts: pick, add, edit, delete ----
const ACC_ICONS=['💰','💵','🏦','💳','👛','🏠','📈','🎯','🪙','🧾'];
let af={id:null,name:'',icon:'💰',open:''};
// "1,500", "-2000" (money you owe) or empty (zero); anything else is NaN.
const parseOpen=t=>{const v=String(t??'').trim();if(v==='')return 0;const neg=v.startsWith('-')||v.startsWith('−'),n=parseAmt(neg?v.slice(1):v);return Number.isFinite(n)?(neg?-n:n):NaN};
function accountSheet(){const tile=a=>`<div class="tilewrap"><button class="acctile accpick${scope()===a.id?' sel':''}" data-x="accpick" data-v="${a.id}"><span class="ci">${a.icon}</span><b>${esc(a.name)}</b><small class="${accBalance(a.id)<0?'neg':''}">${moneyShort(accBalance(a.id))}</small></button><button class="icon sm ghost tedit" data-x="accedit" data-v="${a.id}" aria-label="Edit ${esc(a.name)}">${svg('edit')}</button></div>`;
 pop(`<div class="row"><h2 class="grow">Choose account</h2><button data-x="close" class="icon sm" aria-label="Close">${svg('close')}</button></div>
  <p class="muted">New entries go to the account you pick. Choose All accounts to see everything together.</p>
  <div class="acctiles">${db.accounts.length>1?`<div class="tilewrap"><button class="acctile accpick${scope()==='all'?' sel':''}" data-x="accpick" data-v="all"><span class="ci">🗂️</span><b>All accounts</b><small>${moneyShort(totalBalance())}</small></button></div>`:''}${db.accounts.map(tile).join('')}<div class="tilewrap"><button class="acctile newtile" data-x="accedit" data-v="new"><span class="ci">${svg('add')}</span><b>New account</b></button></div></div>`)}
const afRead=()=>{af.name=$('#afname')?.value??af.name;af.open=$('#afopen')?.value??af.open};
function accEditSheet(id){if(id!==undefined){const a=id==='new'?null:accById(id);af=a?{id:a.id,name:a.name,icon:a.icon,open:a.open?String(a.open):''}:{id:null,name:'',icon:'💰',open:''}}
 pop(`<div class="row"><h2 class="grow">${af.id?'Edit account':'New account'}</h2><button data-x="close" class="icon sm" aria-label="Close">${svg('close')}</button></div>
  <input id="afname" class="full" placeholder="Account name, e.g. HDFC savings" maxlength="30" value="${esc(af.name)}" aria-label="Account name">
  <div class="chips" role="group" aria-label="Icon">${ACC_ICONS.map(i=>`<button type="button" class="chipb${af.icon===i?' sel':''}" data-x="accicon" data-v="${i}">${i}</button>`).join('')}</div>
  <p class="lbl">Opening balance</p><input id="afopen" class="full" inputmode="decimal" placeholder="0" value="${esc(af.open)}" aria-label="Opening balance">
  <p class="muted">What the account holds now, before the entries you add here. Use a minus for money you owe, such as a credit card.</p>
  <button class="btn-save wide" data-x="accsave">${svg('check')}Save</button>${af.id&&db.accounts.length>1?`<button class="btn-delete wide" data-x="accdel">${svg('delete')}Delete account</button>`:''}<button class="btn-cancel wide" data-x="close">Cancel</button>`)}
function accSave(){afRead();const name=af.name.trim(),open=parseOpen(af.open);
 if(!name)return alert('Give the account a name.');if(!Number.isFinite(open)||Math.abs(open)>1e9)return alert('Enter a valid opening balance.');
 if(db.accounts.some(a=>a.id!==af.id&&a.name.toLowerCase()===name.toLowerCase()))return alert('You already have an account with that name.');
 $('#pop').close();
 undoable(af.id?'Account updated':'Account added',()=>{if(af.id)Object.assign(accById(af.id),{name,icon:af.icon,open});
  else{const a={id:uid(),name,icon:af.icon,open};db.accounts.push(a);db.moneyAcc=a.id;db.lastAcc=a.id;mf.acc=a.id}})}
// Deleting an account moves its entries and recurring payments to another account (nothing is lost).
function accDelete(){const a=accById(af.id),other=db.accounts.find(x=>x.id!==af.id);if(!a||!other)return;
 const n=db.money.filter(e=>e.acc===a.id).length,m=db.plans.filter(p=>p.acc===a.id).length;
 ask(`Delete “${a.name}”?`,n+m?`${n} entr${n===1?'y':'ies'}${m?` and ${m} recurring payment${m>1?'s':''}`:''} will move to “${other.name}”.`:'This account has no entries.','Delete',true).then(ok=>{if(!ok)return;$('#pop').close();
  undoable('Account deleted',()=>{db.money.forEach(e=>{if(e.acc===a.id)e.acc=other.id});db.plans.forEach(p=>{if(p.acc===a.id)p.acc=other.id});db.accounts=db.accounts.filter(x=>x!==a);migrateMoney()})})}

// ---- recurring payments: the editor and the tracker ----
let pf={id:null,name:'',amt:'',init:'0',type:'out',cat:'Savings',via:'UPI',acc:'',every:'1w',start:'',auto:false};
const pfRead=()=>{pf.name=$('#pfname')?.value??pf.name;pf.amt=$('#pfamt')?.value??pf.amt;pf.init=$('#pfinit')?.value??pf.init;
 const cn=$('#pfcn');if(cn){const m=RECUR.exec(pf.every)||[0,'30','d'],n=Math.round(+cn.value);pf.every=(n>=1&&n<=999?n:+m[1])+m[2]}};      // the number in the custom "every ... days" box
const planWhen=d=>fmt(d,{weekday:'short',day:'numeric',month:'short'});
function planEditSheet(id){
 if(id!==undefined){const p=id==='new'?null:db.plans.find(x=>x.id===id);
  pf=p?{id:p.id,name:p.name,amt:String(p.amt),init:String(p.init||0),type:p.type,cat:p.cat,via:p.via,acc:p.acc,every:p.every,start:p.start,auto:p.auto}:{id:null,name:'',amt:'',init:'0',type:'out',cat:'Savings',via:'UPI',acc:scope()==='all'?db.lastAcc:scope(),every:'1w',start:today(),auto:false}}
 const out=pf.type==='out',custom=!FREQS.some(f=>f[0]===pf.every)||pf.custom===true,cm=RECUR.exec(pf.every)||[0,'30','d'],chip=(k,v,on,label)=>`<button type="button" class="chipb${on?' sel':''}" data-x="${k}" data-v="${esc(v)}">${label??esc(v)}</button>`;
 pop(`<div class="row"><h2 class="grow">${pf.id?'Edit recurring payment':'New recurring payment'}</h2><button data-x="close" class="icon sm" aria-label="Close">${svg('close')}</button></div>
  ${pf.type==='in'?`<div class="seg sm" role="group" aria-label="Type"><button data-x="pftype" data-v="out">Expense</button><button data-x="pftype" data-v="in" class="sel">Received</button></div>`:''}
  <input id="pfname" class="full" placeholder="${out?'What is it? e.g. Savings trust':'What is it? e.g. Salary'}" maxlength="60" value="${esc(pf.name)}" aria-label="Name">
  <div class="amtrow"><span class="cur">${esc(db.currency)}</span><input id="pfamt" inputmode="decimal" placeholder="Amount" value="${esc(pf.amt)}" aria-label="Amount"></div>
  <p class="lbl">${out?'Already paid before you started':'Already received before you started'} (optional)</p><div class="amtrow"><span class="cur">${esc(db.currency)}</span><input id="pfinit" inputmode="decimal" placeholder="0" value="${esc(pf.init)}" aria-label="Starting amount"></div>
  <p class="lbl">How often</p><div class="chips" role="group" aria-label="How often">${FREQS.map(([v,t])=>chip('pffreq',v,!custom&&pf.every===v,t)).join('')}${chip('pffreq','custom',custom,'Custom')}</div>
  ${custom?`<div class="amtrow customrow"><span class="cur">Every</span><input id="pfcn" inputmode="numeric" maxlength="3" value="${cm[1]}" aria-label="Number"><div class="chips" role="group" aria-label="Unit">${[['d','days'],['w','weeks'],['m','months']].map(([u,t])=>chip('pfcu',u,cm[2]===u,t)).join('')}</div></div><p class="muted">${DATE.test(pf.start)?`First payment ${planWhen(pf.start)}, then ${planWhen(stepDate(pf.start,pf.every))}.`:''} For example, a 90-day recharge is 90 days.</p>`:''}
  <p class="lbl">First payment</p><input type="hidden" id="pfdate" data-kind="date" value="${pf.start}"><button class="wide" data-x="pfdatepick">${fmt(pf.start,{weekday:'short',day:'numeric',month:'short',year:'numeric'})}</button>

  <p class="lbl">Category</p><div class="chips" role="group" aria-label="Category">${MONEY_CATS[pf.type].map(c=>chip('pfcat',c,pf.cat===c,'<i class="dot">'+DOT+'</i> '+c)).join('')}</div>
  <p class="lbl">${out?'Paid via':'Received via'}</p><div class="chips" role="group" aria-label="Method">${MONEY_VIA.map(v=>chip('pfvia',v,pf.via===v)).join('')}</div>
  <label class="swrow autoadd"><span>Add it automatically when it falls due</span><input type="checkbox" class="tg" id="pfauto" ${pf.auto?'checked':''}></label>
  ${pf.auto&&db.accounts.length>1?`<p class="lbl">Pay automatically from</p><div class="chips" role="group" aria-label="Account">${db.accounts.map(a=>chip('pfacc',a.id,pf.acc===a.id,a.icon+' '+esc(a.name))).join('')}</div>`:''}
  <p class="muted">${pf.auto?'It is recorded on its due date each time you open the app.':'It stays on the Repeat tab. When you pay it, choose "Paid to" in the Add form (or tap Paid), from any account you like.'}</p>
  <button class="btn-save wide" data-x="pfsave">${svg('check')}Save</button>${pf.id?`<button class="btn-delete wide" data-x="plan-del" data-id="${pf.id}">${svg('delete')}Delete</button>`:''}<button class="btn-cancel wide" data-x="close">Cancel</button>`);enhance()}
function planSave(){pfRead();const name=pf.name.trim(),amt=parseAmt(pf.amt),init=String(pf.init).trim()===''?0:parseAmt(pf.init);
 if(!name)return alert('Give it a name.');if(!Number.isFinite(amt)||amt<=0)return alert('Enter an amount greater than zero.');
 if(!Number.isFinite(init)||init<0||init>1e9)return alert('The starting amount must be between 0 and 1,000,000,000.');
 if(!DATE.test(pf.start)||isNaN(date(pf.start)))return alert('Pick the first payment date.');
 const rec={name,amt,init,type:pf.type,cat:pf.cat,via:pf.via,acc:pf.acc||db.lastAcc,every:pf.every,start:pf.start,auto:pf.auto};
 $('#pop').close();mv.tab='plans';
 undoable(pf.id?'Recurring payment updated':'Recurring payment added',()=>{if(pf.id){const p=db.plans.find(x=>x.id===pf.id);if(p)Object.assign(p,rec)}else db.plans.push({id:uid(),skips:[],...rec})});autoPostPlans()}
// One plan in detail: totals and every occurrence with its state, and what can be done to each.
// Pay one occurrence with a different amount (a bigger bill this month): just this time, or from now on.
function planAmtSheet(id,d){const p=db.plans.find(x=>x.id===id);if(!p)return;
 pop(`<div class="row"><h2 class="grow">${esc(p.name)}</h2><button data-x="close" class="icon sm" aria-label="Close">${svg('close')}</button></div><p><small>${planWhen(d)} · usual amount ${moneyFmt(p.amt)}</small></p><input id="pamt" class="full" inputmode="decimal" placeholder="Amount" value="${p.amt}" aria-label="Amount"><button class="btn-save" data-x="plan-payamt" data-id="${p.id}" data-v="${d}|once">Pay this amount, just this time</button><button data-x="plan-payamt" data-id="${p.id}" data-v="${d}|always">Pay it and use it from now on</button>`);
 setTimeout(()=>{const f=$('#pamt');f?.focus();f?.select()},60)}
function planSheet(id){const p=db.plans.find(x=>x.id===id);if(!p)return;const s=planState(p),past=[...s.rows].reverse().slice(0,12),sh=[...past,...s.ahead.slice(0,2)];
 const label={paid:r=>`Paid ${fmt(r.entry.date,{day:'numeric',month:'short'})}`,skipped:()=>'Skipped',due:r=>r.date<today()?'Overdue':'Due today',upcoming:()=>'Coming up'};
 const btn=(x,t,cls='')=>`<button class="${cls} sm" data-x="${x}" data-id="${p.id}"`;
 const act=r=>r.state==='due'||r.state==='upcoming'?`<button class="${r.state==='due'?'btn-save':''} sm" data-x="plan-pay" data-id="${p.id}" data-v="${r.date}">${r.state==='due'?(p.type==='in'?'Received':'Paid'):'Pay early'}</button><button class="sm" data-x="plan-amt" data-id="${p.id}" data-v="${r.date}" aria-label="Pay a different amount">Other amount</button><button class="sm" data-x="plan-skip" data-id="${p.id}" data-v="${r.date}">Skip</button>`
  :r.state==='paid'?`<button class="sm ghost" data-x="plan-unpay" data-id="${p.id}" data-v="${r.entry.id}">Undo</button>`:`<button class="sm ghost" data-x="plan-unskip" data-id="${p.id}" data-v="${r.date}">Unskip</button>`;
 pop(`<div data-plan="${p.id}"><div class="row"><span class="ci big dot">${DOT}</span><div class="grow"><h2>${esc(p.name)}</h2><small class="muted">${moneyFmt(p.amt)} · ${freqText(p.every)}${p.auto?' · automatic':''}${p.auto&&db.accounts.length>1?' · from '+esc(accName(p.acc)):''}</small></div><button data-x="close" class="icon sm" aria-label="Close">${svg('close')}</button></div>
  <div class="mtot"><div><small>${p.type==='in'?'Received':'Paid'}</small><b>${s.paidCount}×</b></div><div><small>Total</small><b>${moneyShort(s.total)}</b></div><div><small>${s.due.length?'Due':'Next'}</small><b class="${s.due.length?'warn':''}">${s.due.length||(s.target?planWhen(s.target.date):'—')}</b></div></div>
  ${s.overdue.length>1?`<button class="wide" data-x="plan-skipall" data-id="${p.id}">Skip the ${s.overdue.length} overdue ones</button>`:''}
  ${p.init>0?`<p class="muted">Total includes ${moneyFmt(p.init)} ${p.type==='in'?'received':'paid'} before you started.</p>`:''}<h3 class="sechead">Payments</h3>${sh.map(r=>`<div class="occ ${r.state}"><span class="grow"><b>${planWhen(r.date)}</b><small>${label[r.state](r)}</small></span><span class="obtns">${act(r)}</span></div>`).join('')}
  ${s.rows.length>12?`<p class="muted">Showing the latest 12 of ${s.rows.length}.</p>`:''}
  <div class="tbtns"><button data-x="plan-edit" data-id="${p.id}">${svg('edit')}Edit</button><button class="btn-delete" data-x="plan-del" data-id="${p.id}">${svg('delete')}Delete</button></div></div>`)}

// ---- the actions behind all of the above (returns false when the action is not one of these) ----
function moneyAct(x,v,id){const plan=()=>db.plans.find(z=>z.id===id);
 switch(x){
  case 'macc':accountSheet();return true;
  case 'accpick':db.moneyAcc=v;if(v!=='all'){db.lastAcc=v;mf.acc=v}save();$('#pop').close();moneyRender();return true;
  case 'accedit':accEditSheet(v);return true;
  case 'accicon':afRead();af.icon=v;accEditSheet();return true;
  case 'accsave':accSave();return true;
  case 'accdel':afRead();accDelete();return true;
  case 'mformacc':mfRead();mf.acc=v;moneyRender();return true;
  case 'mtype':mfRead();if(mf.type!==v){mf.type=v;mf.plan='';Object.assign(mf,mf.edit?{cat:MONEY_CATS[v][0]}:moneyDefaults(v))}moneyRender();return true;
  case 'mplan':{mfRead();mf.plan=mf.plan===v?'':v;const p=db.plans.find(z=>z.id===mf.plan);if(p){Object.assign(mf,{type:'out',amt:String(p.amt),note:p.name,cat:p.cat,via:p.via})}moneyRender();return true}   // choosing a saved payment fills in the rest
  case 'plan-new':planEditSheet('new');return true;
  case 'plan-open':planSheet(id);return true;
  case 'plan-edit':planEditSheet(id);return true;
  case 'pftype':pfRead();if(pf.type!==v){pf.type=v;pf.cat=v==='out'?'Savings':'Salary'}planEditSheet();return true;
  case 'pfcat':pfRead();pf.cat=v;planEditSheet();return true;
  case 'pfvia':pfRead();pf.via=v;planEditSheet();return true;
  case 'pfacc':pfRead();pf.acc=v;planEditSheet();return true;
  case 'pffreq':pfRead();if(v==='custom'){pf.custom=true;if(FREQS.some(f=>f[0]===pf.every))pf.every='30d'}else{pf.custom=false;pf.every=v}planEditSheet();return true;
  case 'pfcu':pfRead();pf.every=(RECUR.exec(pf.every)||[0,'30'])[1]+v;pf.custom=true;planEditSheet();return true;
  case 'pfdatepick':pfRead();choose($('#pfdate'));return true;
  case 'pfsave':planSave();return true;
  case 'plan-pay':{const p=plan(),acc=payAcc();if(p)undoable(`${p.name}: ${p.type==='in'?'received':'paid'} ${moneyFmt(p.amt)}${db.accounts.length>1?' · '+accName(acc):''}`,()=>planPay(p,v,today(),acc));return true}
  case 'plan-amt':planAmtSheet(id,v);return true;
  case 'plan-payamt':{const p=plan(),[d,mode]=v.split('|'),amt=parseAmt($('#pamt')?.value);if(!p)return true;
   if(!Number.isFinite(amt)||amt<=0||amt>=1e12){alert('Enter an amount greater than zero.');return true}
   const acc=payAcc();$('#pop').close();undoable(`${p.name}: ${p.type==='in'?'received':'paid'} ${moneyFmt(amt)}${mode==='always'?' · new usual amount':''}`,()=>{planPay(p,d,today(),acc,amt);if(mode==='always')p.amt=amt});return true}
  case 'plan-skip':{const p=plan();if(p)undoable('Skipped '+planWhen(v),()=>planSkip(p,v));return true}
  case 'plan-unskip':{const p=plan();if(p)undoable('Unskipped',()=>{p.skips=(p.skips||[]).filter(d=>d!==v)});return true}
  case 'plan-unpay':undoable('Payment removed',()=>{db.money=db.money.filter(e=>e.id!==v)});return true;
  case 'plan-skipall':{const p=plan();if(p)undoable('Overdue payments skipped',()=>planSkipOverdue(p));return true}
  case 'plan-del':{const p=plan();if(p)ask(`Delete “${p.name}”?`,'The payments already recorded stay in your entries.','Delete',true).then(ok=>{if(ok){$('#pop').close();undoable('Recurring payment deleted',()=>{db.plans=db.plans.filter(z=>z!==p)})}});return true}
  case 'xall':xr.all=v==='1';exportSheet();return true;
 }
 return false}
document.addEventListener('input',e=>{if(e.target.id==='afname'||e.target.id==='afopen')afRead();if(e.target.id==='pfname'||e.target.id==='pfamt'||e.target.id==='pfinit'||e.target.id==='pfcn')pfRead()});
