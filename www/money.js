// money.js: expenses and money received, with totals for a day, a week or a month.
// Everything is stored in db.money (see sanitize in core.js) and never leaves the phone.

// ---- data and formatting ----
const MONEY_CATS={out:['Food','Travel','Bills','Shopping','Health','Fun','Other'],in:['Salary','Gift','Refund','Interest','Other']};
const MONEY_ICON={Food:'🍽️',Travel:'🚌',Bills:'🧾',Shopping:'🛍️',Health:'💊',Fun:'🎉',Salary:'💼',Gift:'🎁',Refund:'↩️',Interest:'🏦',Other:'•'};
const MONEY_VIA=['Cash','UPI','Card','Bank'];
const r2=n=>Math.round(n*100)/100;
// "Rs.1,250.50": Indian digit grouping for Rs. and ₹, the phone's own style for other currencies.
function moneyFmt(n){const c=db.currency||'Rs.',v=r2(n);return c+v.toLocaleString(c==='Rs.'||c==='₹'?'en-IN':LOCALE,{minimumFractionDigits:Number.isInteger(v)?0:2,maximumFractionDigits:2})}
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
function moneyStats(from,to){
 const list=db.money.filter(e=>e.date>=from&&e.date<=to).sort((a,b)=>b.date.localeCompare(a.date)||b.ts-a.ts);
 const out=list.filter(e=>e.type==='out'),inn=list.filter(e=>e.type==='in'),sum=l=>r2(l.reduce((s,e)=>s+e.amt,0));
 const group=(l,key)=>{const m=new Map();for(const e of l){const k=key(e);m.set(k,r2((m.get(k)||0)+e.amt))}
  const total=sum(l);return [...m].map(([name,amt])=>({name,amt,pct:total?Math.round(amt/total*100):0})).sort((a,b)=>b.amt-a.amt||a.name.localeCompare(b.name))};
 const days=[];for(let d=from;d<=to&&days.length<400;d=add(d,1)){const o=sum(out.filter(e=>e.date===d)),i=sum(inn.filter(e=>e.date===d));days.push({date:d,out:o,in:i})}
 return {out:sum(out),in:sum(inn),net:r2(sum(inn)-sum(out)),count:list.length,byCat:group(out,e=>e.cat||'Other'),byVia:group(out,e=>e.via||'Other'),days,list}}
// Notes you use often (for one-tap suggestions), each with the category and method last used with it.
function moneyNotes(type,limit=6){const seen=new Map();
 for(const e of db.money.filter(x=>x.type===type&&x.note).slice(-300)){const k=e.note.toLowerCase(),o=seen.get(k);seen.set(k,{note:e.note,cat:e.cat,via:e.via,n:(o?.n||0)+1})}
 return [...seen.values()].sort((a,b)=>b.n-a.n).slice(0,limit)}
// Checks the form values; returns an error message, or '' when the entry can be added.
function moneyCheck(f){const a=parseAmt(f.amt);
 if(!Number.isFinite(a)||a<=0)return 'Enter an amount greater than zero.';if(a>1e9)return 'That amount is too large.';
 if(!DATE.test(f.date||'')||isNaN(date(f.date)))return 'Pick a valid date.';if(f.date>today())return 'That day has not arrived yet.';return ''}

// ---- screen ----
document.body.insertAdjacentHTML('beforeend','<dialog id="money" aria-label="Expenses"></dialog>');
let mf={type:'out',amt:'',note:'',cat:'',via:'Cash',date:'',edit:null},mv={anchor:'',tab:'add'};
// Category and payment method last used for this kind of entry (so a repeat entry is two taps).
function moneyDefaults(type){const last=[...db.money].reverse().find(e=>e.type===type);return {cat:last?.cat||MONEY_CATS[type][0],via:last?.via||'Cash'}}
function moneyOpen(){Object.assign(mf,{type:'out',amt:'',note:'',date:today(),edit:null},moneyDefaults('out'));mv.anchor=today();mv.tab='add';moneyRender();$('#money').showModal()}
const bars=rows=>{const max=Math.max(...rows.map(r=>r.amt),1);
 return rows.map(r=>`<div class="hbar"><div class="hl"><span>${MONEY_ICON[r.name]?MONEY_ICON[r.name]+' ':''}${esc(r.name)}</span><span>${moneyFmt(r.amt)} <small>${r.pct}%</small></span></div><div class="ht"><i style="width:${Math.max(2,Math.round(r.amt/max*100))}%"></i></div></div>`).join('')||'<p class="muted">Nothing spent in this period.</p>'};
// One bar per day of spending. Thin bars on a quiet grid; tap a bar for its amounts (also listed in the table below).
function dayChart(days,period){const max=Math.max(...days.map(d=>d.out),0);if(!max)return '';
 const lab=d=>period==='week'?fmt(d,{weekday:'narrow'}):(+d.slice(8)%5===0||d.slice(8)==='01'?String(+d.slice(8)):'');
 return `<div class="dchart" role="group" aria-label="Spent per day"><div class="dgrid"><span>${moneyFmt(max)}</span><span>${moneyFmt(max/2)}</span><span>0</span></div>
  <div class="dbars" style="--n:${days.length}">${days.map(d=>`<button class="dbar${d.date===today()?' now':''}" data-x="mbar" data-v="${d.date}" aria-label="${fmt(d.date)}: spent ${moneyFmt(d.out)}"><i style="height:${Math.max(d.out?3:0,d.out/max*100)}%"></i><small>${lab(d.date)}</small></button>`).join('')}</div></div>
  <p class="muted" id="mhover">Tap a bar to see that day.</p>`}
function moneyRender(){const d=$('#money'),keep=d.scrollTop,P=db.moneyPeriod,r=moneyRange(P,mv.anchor),st=moneyStats(r.from,r.to),td=moneyStats(today(),today()),mo=moneyStats(...(x=>[x.from,x.to])(moneyRange('month',today())));
 if(mf.edit)mv.tab='add';                                           // editing an entry always happens on the Add tab
 const out=mf.type==='out',cats=MONEY_CATS[mf.type],sug=moneyNotes(mf.type),canNext=moneyRange(P,moneyShift(P,mv.anchor,1)).from<=today();
 const tile=(t,s)=>`<div class="mtile"><small>${t}</small><div class="mrow"><span>Spent</span><b>${signedTotal(s.out,'−')}</b></div><div class="mrow"><span>Received</span><b class="pos">${signedTotal(s.in,'+')}</b></div></div>`;
 const chip=(k,v,on,label)=>`<button type="button" class="chipb${on?' sel':''}" data-x="${k}" data-v="${esc(v)}">${label??esc(v)}</button>`;
 const txRow=e=>`<button class="mtx${mf.edit===e.id?' sel':''}" data-x="medit" data-v="${e.id}"><span class="ci">${MONEY_ICON[e.cat]||'•'}</span><span class="grow"><b>${esc(e.note||e.cat||'Entry')}</b><small>${esc([e.cat,e.via].filter(Boolean).join(' · '))}</small></span><b class="${e.type==='in'?'pos':''}">${moneySigned(e)}</b></button>`,
  recent=[...db.money].sort((a,b)=>b.ts-a.ts).slice(0,2);
 // ---- Entries: the transactions of the period, grouped by day ----
 let list='',cur='';for(const e of st.list){if(e.date!==cur){cur=e.date;const o=st.days.find(x=>x.date===cur);list+=`<h3 class="sechead">${fmt(cur,{weekday:'short',day:'numeric',month:'short'})}${o?` <span>${o.out?'−'+moneyFmt(o.out):''}${o.out&&o.in?' · ':''}${o.in?'+'+moneyFmt(o.in):''}</span>`:''}</h3>`}
  list+=txRow(e)}
 // ---- Add: today and this month at a glance, then a compact form ----
 const add=`<div class="mtiles">${tile('Today',td)}${tile('This month',mo)}</div>
  <section class="mform"><div class="mtop"><div class="seg sm" role="group" aria-label="Type"><button data-x="mtype" data-v="out" class="${out?'sel':''}" aria-pressed="${out}">Expense</button><button data-x="mtype" data-v="in" class="${out?'':'sel'}" aria-pressed="${!out}">Received</button></div>
    <label class="mdate"><input type="date" id="mdate" value="${mf.date}" aria-label="Date"></label></div>
   <div class="mline"><div class="amtrow"><span class="cur">${esc(db.currency)}</span><input id="mamt" inputmode="decimal" placeholder="0" value="${esc(mf.amt)}" autocomplete="off" aria-label="Amount"></div>
    <input id="mnote" placeholder="${out?'For what? e.g. Breakfast':'From whom? e.g. Salary'}" maxlength="120" value="${esc(mf.note)}" autocomplete="off" aria-label="Note"></div>
   ${sug.length?`<div class="chiprow" aria-label="Suggestions">${sug.map(n=>chip('msug',n.note,false)).join('')}</div>`:''}
   <div class="chips" role="group" aria-label="Category">${cats.map(c=>chip('mcat',c,mf.cat===c,(MONEY_ICON[c]||'')+' '+c)).join('')}</div>
   <div class="chips" role="group" aria-label="${out?'Paid via':'Received via'}"><span class="rl">${out?'Paid via':'Received via'}</span>${MONEY_VIA.map(v=>chip('mvia',v,mf.via===v)).join('')}</div>
   <button class="btn-save wide" data-x="madd">${svg(mf.edit?'check':'add')}${mf.edit?'Save changes':out?'Add expense':'Add money received'}</button>
   ${mf.edit?`<div class="tbtns"><button data-x="mcancel">Cancel</button><button class="btn-delete" data-x="mdel">${svg('delete')}Delete</button></div>`:''}</section>
  ${recent.length?`<h3 class="sechead">Recent</h3>${recent.map(txRow).join('')}`:''}`;
 // ---- Stats and Entries share the period controls ----
 const period=`<div class="seg sm" role="group" aria-label="Period">${[['day','Day'],['week','Week'],['month','Month']].map(([v,t])=>`<button data-x="mperiod" data-v="${v}" class="${P===v?'sel':''}" aria-pressed="${P===v}">${t}</button>`).join('')}</div>
   <div class="pnav"><button class="icon sm" data-x="mprev" aria-label="Previous">${svg('arrow_back')}</button><b class="grow">${r.label}</b>${mv.anchor!==today()&&moneyRange(P,today()).from!==r.from?'<button data-x="mnow" class="pill">Now</button>':''}<button class="icon sm" data-x="mnext" aria-label="Next"${canNext?'':' disabled'}>${svg('chevron_right')}</button></div>`;
 const stats=`<div class="mtot"><div><small>Spent</small><b>${signedTotal(st.out,'−')}</b></div><div><small>Received</small><b class="pos">${signedTotal(st.in,'+')}</b></div><div><small>Net</small><b class="${st.net<0?'neg':'pos'}">${signedTotal(st.net,st.net<0?'−':'+')}</b></div></div>
   <h3 class="sechead">Spending by category</h3>${bars(st.byCat)}
   ${st.byVia.length?`<h3 class="sechead">Paid via</h3><div class="viarow">${st.byVia.map(v=>`<span class="vchip"><b>${esc(v.name)}</b> ${moneyFmt(v.amt)}</span>`).join('')}</div>`:''}
   ${P!=='day'&&st.out?`<h3 class="sechead">Spent per day</h3>${dayChart(st.days,P)}`:''}`;
 const tabs=`<div class="seg mtabs" role="tablist">${[['add','Add'],['stats','Stats'],['entries','Entries']].map(([v,t])=>`<button role="tab" data-x="mtab" data-v="${v}" aria-selected="${mv.tab===v}" class="${mv.tab===v?'sel':''}">${t}</button>`).join('')}</div>`;
 redraw(d,`<div class="row"><button data-x="close-money" class="icon" aria-label="Back">${svg('arrow_back')}</button><h2 class="grow">Expenses</h2><button class="pill exp" data-x="mexport" aria-label="Export as CSV">${svg('ios_share')}Export</button></div>${tabs}`
  +(mv.tab==='add'?add:mv.tab==='stats'?`<section class="mstats">${period}${stats}</section>`:`<section class="mstats">${period}<h3 class="sechead">Entries <span>${st.count}</span></h3>${list||'<p class="muted">No entries in this period yet.</p>'}</section>`));
 enhance();d.scrollTop=keep}
const mfRead=()=>{mf.amt=$('#mamt')?.value??mf.amt;mf.note=$('#mnote')?.value??mf.note};
document.addEventListener('input',e=>{if(e.target.id==='mamt'||e.target.id==='mnote')mfRead()});
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&(e.target.id==='mamt'||e.target.id==='mnote')){e.preventDefault();$('#money [data-x=madd]')?.click()}});
// Adds a new entry, or saves the one being edited.
function moneySave(){mfRead();const err=moneyCheck(mf);if(err)return alert(err);
 const e={type:mf.type,amt:parseAmt(mf.amt),note:mf.note.trim(),cat:mf.cat,via:mf.via,date:mf.date},label=`${e.note||e.cat} ${moneySigned(e)}${e.via?' ('+e.via+')':''}`;
 if(mf.edit){const x=db.money.find(m=>m.id===mf.edit);mf.edit=null;if(x)return undoable('Updated: '+label,()=>Object.assign(x,e))}
 mf.amt='';mf.note='';undoable('Added: '+label,()=>db.money.push({id:uid(),ts:Date.now(),...e}));$('#mamt')?.focus()}

// ---- CSV export ----
// A file that opens correctly in Excel and Google Sheets: UTF-8 with a byte-order mark, CRLF line ends, quotes doubled,
// and text that a spreadsheet could read as a formula (starting with = + - @) is defused with a leading apostrophe.
const CSV_EOL=String.fromCharCode(13,10),CSV_BOM=String.fromCharCode(0xFEFF);
const csvText=v=>{let s=String(v??'');if(/^[=+\-@\t\r]/.test(s))s="'"+s;return /[",\r\n]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s};
function moneyCsv(from,to){
 const rows=db.money.filter(e=>e.date>=from&&e.date<=to).sort((a,b)=>a.date.localeCompare(b.date)||a.ts-b.ts);
 const head=['Date','Type','Category','Note','Method','Amount','Signed amount','Currency'];
 const lines=rows.map(e=>[e.date,e.type==='out'?'Expense':'Received',csvText(e.cat),csvText(e.note),csvText(e.via),e.amt.toFixed(2),(e.type==='out'?-e.amt:e.amt).toFixed(2),csvText(db.currency)].join(','));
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
let xr={from:'',to:''};
function exportSheet(fresh){if(fresh||!xr.from){const m=moneyRange('month',today());xr={from:m.from,to:today()}}
 const d=x=>fmt(x,{day:'numeric',month:'short',year:'numeric'});
 pop(`<div class="row"><h2 class="grow">Export expenses</h2><button data-x="close" class="icon sm" aria-label="Close">${svg('close')}</button></div>
  <p class="muted">Saves a CSV file with every expense and every amount received, ready for Excel or Google Sheets.</p>
  ${exportRanges().map(r=>{const n=moneyStats(r.from,r.to).count;return `<button class="xopt" data-x="xdo" data-v="${r.id}"><span class="grow"><b>${r.label}</b><small>${r.text}</small></span><small>${n} entr${n===1?'y':'ies'}</small></button>`}).join('')}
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
 const n=moneyStats(r.from,r.to).count;if(!n)return alert('No entries to export for that range.');
 $('#pop').close();await saveText(exportFileName(r.from,r.to),moneyCsv(r.from,r.to));toast(`Exported ${n} entr${n===1?'y':'ies'} (${r.label.toLowerCase()})`)}
