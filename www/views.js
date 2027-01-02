// views.js: everything that turns state into HTML (Habits, Plan, Tasks) and the render pipeline.
const ICON={Habits:'<circle cx="12" cy="12" r="9"/><path d="M8 12l3 3 5-6"/>',Plan:'<path d="M5 5h14M5 12h14M5 19h14"/>',Tasks:'<path d="M3 6l2 2 3-4M3 16l2 2 3-4M12 7h9M12 17h9"/>'};
const at=(i,d)=>`data-id="${i.id}" data-d="${d}"`;
const flag=i=>i.priority?`<span style="color:${['#60a5fa','#fbbf24','#f87171'][i.priority-1]}">⚑</span>`:'';
const tick=(i,d)=>`<button class="circ ${done(i,d)?'on':''}" data-a="${i.type==='measure'?'set':'tick'}" ${at(i,d)} aria-label="Log ${esc(i.title)}"${i.type==='measure'?'':` aria-pressed="${done(i,d)}"`}>${done(i,d)?'✓':i.type==='measure'?val(i,d):''}</button>`;
const eye=i=>i.notes&&i.notes.trim()?`<button class="eye" data-x="viewnote" data-id="${i.id}" aria-label="View note: ${esc(i.title)}" title="View note">${svg('visibility')}</button>`:'';
const tint=i=>custom(i.color),tintStyle=i=>tint(i)?`--c: ${i.color} !important;`:null;

// ---- habits to avoid: the controls count what happened (a slip, or how many), see core.js ----
const avoidCtl=(i,t)=>{const x=val(i,t);
 return i.type==='measure'||i.multi?`<button data-a="minus" ${at(i,t)} class="icon tickb avoidb" aria-label="Remove one"${x?'':' disabled'}>${svg('remove')}</button><button data-a="plus" ${at(i,t)} class="icon tickb avoidb" aria-label="Add one: ${esc(i.title)}">${svg('add')}</button>`
  :`<button data-a="tick" ${at(i,t)} class="sm slipb${x?' on':''}" aria-pressed="${x>0}" aria-label="${x?'Undo the slip':'I slipped'}: ${esc(i.title)}">${x?'Undo':'Slip'}</button>`};
function avoidInfo(i,t){const x=val(i,t),sk=streakOf(i),lim=i.type==='measure'||i.multi,u=i.unit?' '+i.unit:'',p=[];
 if(lim)p.push(x>i.target?`Over: ${+x.toFixed(1)} of ${i.target}${u}`:`${+x.toFixed(1)} of ${i.target}${u} today`);else if(x)p.push('Slipped today');
 if(i.repeat==='week')p.push(`${count(i,t)}/${i.times} clean days this week`);else if(sk.n)p.push(`${sk.n} ${unitName(sk)} ${lim?'on track':'clean'}`);return p.join(' · ')}

// ---- Habits ----
const unit8=(i,n)=>`${+n.toFixed(1)}<i>${esc(i.unit)}</i>`,cellVal=(i,n)=>n?unit8(i,n):'<span class="zero">–</span>';
const cellLabel=(i,d)=>`${fmt(d)}: ${i.type==='measure'?`${val(i,d)} ${esc(i.unit)}`:done(i,d)?'done':'not done'}`;
const skipClass=(i,d)=>d>=i.date&&skipped(i,d)&&!done(i,d)?' skip':'';
function cell(i,d,text){if(d>today())return '<span class="e"></span>';const m=i.type==='measure';
 return `<button data-a="${m?'set':'tick'}" ${at(i,d)} class="${done(i,d)?'done':''} ${d===today()?'now':''}${skipClass(i,d)}" aria-label="${cellLabel(i,d)}"${m?` style="--f: ${Math.min(100,val(i,d)/i.target*100)}%;"`:''}>${text}</button>`}
const weekInfo=(i,t)=>` · ${count(i,t)}/${i.repeat==='week'?i.times:i.repeat==='days'?i.days.length:7} this week`;
// Thin progress bar for today: share of the target reached (done or not for yes/no habits).
const progBar=(i,t)=>{const r=i.type==='measure'||i.multi?Math.min(1,val(i,t)/i.target):done(i,t)?1:0;return `<div class="tprog" aria-hidden="true"><i style="width:${Math.round(r*100)}%"></i></div>`};
function habit(i){const t=today(),m=i.type==='measure',mon=monday(t),days=W.map((_,k)=>fmt(add(mon,k),{weekday:'short'}));const sk=streakOf(i);let ctl='',body,info=sk.n?`🔥 ${sk.n} ${unitName(sk)}`:'No streak yet';
 if(sub!=='Weekly'||i.fold)ctl=i.avoid?avoidCtl(i,t):m?`<button data-a="reset" ${at(i,t)} class="icon" aria-label="Reset today">${svg('refresh')}</button><button data-a="set" ${at(i,t)} class="icon${done(i,t)?' ok':''}" aria-label="Log today">${svg('add')}</button>`:`<button data-a="minus" ${at(i,t)} class="icon" aria-label="Remove one for today">${svg('remove')}</button><button data-a="tick" ${at(i,t)} class="icon${done(i,t)?' ok':''}" aria-label="Mark done today">${svg('check')}</button>`;
 if(i.fold)body='';   // folded: header only
 else if(sub==='Measure'){const ws=Array.from({length:db.mweeks||7},(_,k)=>add(mon,-7*((db.mweeks||7)-1-k))),tot=ws.map(w=>W.reduce((s,_,k)=>s+val(i,add(w,k)),0)),live=tot.filter((_,k)=>add(ws[k],6)>=i.date);
  const foot=live.length>1&&Math.max(...live)>0?`<div class="gfoot"><small>Average <b>${+(live.reduce((x,y)=>x+y,0)/live.length).toFixed(1)}</b> ${esc(i.unit)} a week</small><small>Best week <b>${+Math.max(...live).toFixed(1)}</b> ${esc(i.unit)}</small></div>`:'';
  body=`<div class="g mg" style="grid-template-columns:34px repeat(${ws.length},minmax(0,1fr))"><span></span>${ws.map(w=>`<small class="wk${w===mon?' cur':''}">${w===mon?'This wk':fmt(w)}</small>`).join('')}${days.map((n,k)=>`<small class="dn">${n}</small>`+ws.map(w=>{const d=add(w,k);return cell(i,d,cellVal(i,val(i,d)))}).join('')).join('')}<small class="dn tot">Total</small>${tot.map((n,k)=>`<b class="tot${ws[k]===mon?' cur':''}">${unit8(i,n)}</b>`).join('')}</div>${foot}`}
 else if(sub==='Tick'){const weeks=18,first=add(mon,-7*(weeks-1));let prev='',got=0,span=0;
  const cols=Array.from({length:weeks},(_,c)=>{const w=add(first,c*7),mo=fmt(w,{month:'short'}),start=mo!==prev,head=start&&c<weeks-1||c===0?mo:'';prev=mo;
   return `<small class="mo">${head}</small>`+W.map((_,k)=>{const d=add(w,k);if(d>t)return '<span></span>';
    if(d>=i.date){span++;if(done(i,d))got++}const x=val(i,d),part=i.multi&&x>0&&!done(i,d);
    const cl=[done(i,d)?'done':'',part?'part':'',d===t?'now':'',start&&c?'ms':'',d<i.date?'pre':'',skipped(i,d)&&!done(i,d)&&d>=i.date?'skip':''].filter(Boolean).join(' ');
    return `<button data-a="tick" ${at(i,d)}${cl?` class="${cl}"`:''}${part?` style="--p:${Math.round(x/i.target*100)}%"`:''} aria-label="${cellLabel(i,d)}"></button>`}).join('')}).join('');
  const foot=span?`<div class="hmfoot"><small><b>${got}</b> of ${span} days</small><span class="legend"><small>Missed</small><i></i><small>Done</small><i class="d"></i>${i.multi?'<small>Part</small><i class="p"></i>':''}</span></div>`:'';
  body=`<div class="hm2"><small></small>${W.map((_,k)=>`<small>${k%2?'':fmt(add(mon,k),{weekday:'narrow'})}</small>`).join('')}${cols}</div>${foot}`}
 else{info+=weekInfo(i,t);
  body=`<div class="rule"></div><div class="g" style="grid-template-columns:repeat(7,minmax(0,1fr));gap:6px;margin-top:8px">${days.map(n=>`<small>${n}</small>`).join('')}${W.map((_,k)=>{const d=add(mon,k);return cell(i,d,m?cellVal(i,val(i,d)):done(i,d)?'✓':'&nbsp;')}).join('')}</div>`}
 if(m)info+=` · ${val(i,t)}/${i.target} ${i.unit}`;if(i.multi)info+=` · ${val(i,t)}/${i.target} today`;
 if(i.avoid)info=avoidInfo(i,t);
 const pz=pausedOn(i,t);if(pz)info+=` · ⏸ paused${pz.to?' until '+fmt(pz.to):''}`;else if((i.skips||[]).includes(t))info+=' · skipped today';
 return `<div class="card${pz?' paused':''}${i.fold?' folded':''}" style="${tintStyle(i)||`--c:${i.color}`}"><div class="row"><span class="ico${tint(i)?' tint':''}">${glyph(i.icon)}</span><div class="grow" data-a="fold" data-id="${i.id}" role="button" tabindex="0" aria-expanded="${!i.fold}"><b>${esc(i.title)}</b><span class="chev">${svg('chevron_right')}</span><br><small>${esc(info)}</small>${i.fold?progBar(i,t):''}</div>${ctl}<button data-x="menu" data-id="${i.id}" class="icon" aria-label="More options">${svg('more_vert')}</button></div>${body}</div>`}
// The habits shown for the current tab and category filter.
const habitList=()=>db.items.filter(i=>i.repeat!=='once'&&(!cat||i.cat===cat)&&(sub!=='Measure'||i.type==='measure')&&(sub!=='Tick'||i.type==='check'));
const EMPTY_HABITS='<div class="empty"><h3>No habits yet</h3><p>Pick a few to start with, or create your own.</p><button class="btn-save" data-x="templates">Start from templates</button> <button data-x="newhabit">Create your own</button></div>';
function habits(){const all=db.items.filter(i=>i.repeat!=='once'),cats=[...new Set(all.map(i=>i.cat).filter(Boolean))];if(!cats.includes(cat))cat='';
 const l=habitList(),tabs=`<div class="row tabs" role="tablist">${['Today','Measure','Tick','Weekly'].map(s=>`<button data-a="sub" data-v="${s}" role="tab" aria-selected="${s===sub}" class="${s===sub?'sel':''}">${s}</button>`).join('')}</div>`;
 if(sub==='Today')return tabs+(all.length?todayView(all):EMPTY_HABITS);
 const open=l.some(i=>!i.fold),bar=l.length>1?`<div class="listbar"><small>${l.length} habits</small><button data-a="foldall">${open?'Collapse all':'Expand all'}</button></div>`:'';
 return tabs+`<p class="row">${cats.map(c=>`<button data-a="cat" data-v="${esc(c)}" class="${c===cat?'on':''}">${esc(c)}</button>`).join('')}</p>`+bar+(l.map(habit).join('')||(all.length?'<p>Nothing in this view.</p>':EMPTY_HABITS))}

// ---- Today: one compact row per habit due today ----
const todayInfo=i=>{const sk=streakOf(i),p=[];if(sk.n)p.push(`🔥 ${sk.n} ${unitName(sk)}`);if(i.repeat==='week')p.push(`${count(i,today())}/${i.times} this week`);return p.join(' · ')||'No streak yet'};
function todayRow(i){const t=today(),m=i.type==='measure',dn=done(i,t),off=skipped(i,t)&&!dn,pz=pausedOn(i,t),x=val(i,t),pr=i.avoid?(m||i.multi?Math.min(1,x/i.target):x?1:0):m||i.multi?Math.min(1,x/i.target):dn?1:0;
 let ctl='',info=i.avoid?avoidInfo(i,t):todayInfo(i);
 if(off)info=pz?`⏸ paused${pz.to?' until '+fmt(pz.to):''}`:'Skipped today';
 else if(i.avoid)ctl=avoidCtl(i,t);
 else if(m)ctl=`<span class="amt">${+x.toFixed(1)}<small>/${i.target} ${esc(i.unit)}</small></span><button data-a="set" ${at(i,t)} class="icon tickb${dn?' ok':''}" aria-label="Log ${esc(i.title)}">${svg(dn?'check':'add')}</button>`;
 else if(i.multi)ctl=`<button data-a="minus" ${at(i,t)} class="icon tickb" aria-label="Remove one">${svg('remove')}</button><span class="amt">${x}<small>/${i.target}</small></span><button data-a="tick" ${at(i,t)} class="icon tickb${dn?' ok':''}" aria-label="Add one">${svg(dn?'check':'add')}</button>`;
 else ctl=`<button data-a="tick" ${at(i,t)} class="icon tickb${dn?' ok':''}" aria-pressed="${dn}" aria-label="${dn?'Mark not done':'Mark done'}: ${esc(i.title)}">${dn?svg('check'):''}</button>`;
 return `<div class="trow${dn&&!i.avoid?' isdone':''}${off?' isoff':''}${i.avoid&&!dn&&!off?' over':''}" style="${tintStyle(i)||`--c:${i.color}`}"><span class="ico${tint(i)?' tint':''}">${glyph(i.icon)}</span><button class="tmain" data-x="menu" data-id="${i.id}" aria-label="Options for ${esc(i.title)}"><b>${esc(i.title)}</b><small>${esc(info)}</small>${off?'':`<span class="tprog" aria-hidden="true"><i style="width:${Math.round(pr*100)}%"></i></span>`}</button>${ctl}</div>`}
function todayView(all){const t=today(),live=all.filter(i=>i.date<=t&&(db.todayAvoid!==false||!i.avoid)),act=live.filter(i=>due(i,t)||done(i,t)),off=live.filter(i=>!(due(i,t)||done(i,t))&&skipped(i,t)),h=habitsToday(t),pct=h.total?Math.round(h.done/h.total*100):0;
 const head=h.total?`<div class="todayhead"><div class="row"><span class="ring" style="--p:${pct}" role="img" aria-label="${pct}% of today's habits done"></span><div class="grow"><b>${h.done===h.total?'All done for today':`${h.done} of ${h.total} completed`}</b><br><small>${h.done?"You're building consistency.":'A small step is a good start.'}</small></div><b>${pct}%</b></div></div>`
  :act.some(i=>i.avoid)?`<div class="todayhead"><b>Keep it up</b><p><small>Stay clear of what you are avoiding today.</small></p></div>`:`<div class="todayhead"><b>Nothing due today</b><p><small>Enjoy the day, or open another tab to see your history.</small></p></div>`;
 return head+act.map(todayRow).join('')+(off.length?`<h3 class="sechead">Skipped or paused</h3>`+off.map(todayRow).join(''):'')}

// ---- Plan ----
// The days that have a note (a plan note, or a task or slot with notes written in it): the week strip marks them with a dot.
const noteDays=()=>new Set(db.items.filter(i=>i.repeat==='once'&&(i.note||(i.notes&&i.notes.trim()))).map(i=>i.date));
function plan(){const l=db.items.filter(i=>(db.showHabits||i.repeat==='once')&&due(i,sel)),   // habits show here only if Settings says so
  nd=noteDays(),now=new Date(),nm=now.getHours()*60+now.getMinutes();
 const nodes=[{time:db.wake,icon:'i:alarm',title:'Wake up',a:'wake'},...l.filter(i=>i.time),{time:db.sleep,icon:'i:dark_mode',title:'Wind down',a:'sleep'}].sort((a,b)=>pos(a)-pos(b));
 let end=null,marked=sel!==today(),h='';const mark=()=>{marked=true;return `<div class="nowline">${clock(nm)}</div>`};
 // Items that overlap in time are grouped and drawn side by side; wake up / wind down always stand alone.
 const groups=[];for(const i of nodes){const s=pos(i),g=groups[groups.length-1];
  if(db.planSide!==false&&g&&!i.a&&!g.a&&(s<g.end||s===g.start)){g.items.push(i);g.end=Math.max(g.end,s+(+i.dur||0))}else groups.push({a:!!i.a,items:[i],start:s,end:s+(+i.dur||0)})}
 const cell=(i,G)=>{const len=+i.dur||0,s=pos(i),own=tint(i),top=Math.min(80,Math.round((s-G.start)*.8)),hgt=56+Math.min(len,360)*1.5;   // length and start show in the card: longer = taller, later = lower
  return `<div class="slot scell" style="${own?tintStyle(i)+';':''}min-height:${Math.round(hgt)}px;margin-top:${top}px"><span class="pill${own?' tint':''}">${glyph(i.icon)}</span><div data-x="menu" data-id="${i.id}"><small>${i.time}${len?'–'+clock(s+len):''}</small><br><b>${esc(i.title)}</b>${eye(i)}</div>${i.note?'':tick(i,sel)}</div>`};
 for(const G of groups){const s=G.start;if(!marked&&nm<s)h+=mark();
  if(end!==null){const g=s-end;h+=`<div class="free"><small>${g<0?'Overlaps the item above':g?'◷ '+length(g)+' gap':''}</small>${g>=30?`<div class="row"><button data-a="new" data-t="${clock(end)}">+ Plan this slot</button><button data-x="tasks" aria-label="Open tasks">☑</button></div>`:''}</div>`}
  if(G.items.length>1){h+=`<div class="slotgrp"><small><span>${G.items[0].time}</span><span>${clock(G.end)}</span></small><div class="side">${G.items.map(i=>cell(i,G)).join('')}</div></div>`;end=Math.max(end??0,G.end);continue}
  const i=G.items[0],len=+i.dur||0;
  const k=sel+i.a,own=!i.a&&tint(i);
  h+=`<div class="slot"${own?` style="${tintStyle(i)}"`:''}><small><span>${i.time}</span>${len?`<span>${clock(s+len)}</span>`:''}</small><span class="pill${own?' tint':''}" style="min-height:${56+Math.min(len,240)*.6}px">${glyph(i.icon)}</span><div ${i.a?'':`data-x="menu" data-id="${i.id}"`}>${len?`<small>${i.time} – ${clock(s+len)} · ${length(len)}</small><br>`:''}<b>${esc(i.title)}</b>${i.a?'':eye(i)}</div>${i.a?`<button class="circ ${db.anchors[k]?'on':''}" data-a="anchor" data-v="${k}" aria-label="Done">${db.anchors[k]?'✓':''}</button>`:i.note?'<span></span>':tick(i,sel)}</div>`;end=Math.max(end??0,s+len)}
 if(!marked)h+=mark();const rest=l.filter(i=>!i.time);
 return `<div class="g" style="grid-template-columns:repeat(7,1fr)">${W.map((n,k)=>{const d=add(monday(sel),k);return `<button data-a="day" data-v="${d}" class="${d===sel?'on':''}"${nd.has(d)?' aria-label="'+fmt(d,{weekday:'long',day:'numeric',month:'long'})+', has a note"':''}>${fmt(d,{weekday:'short'})}<br><b>${date(d).getDate()}</b>${nd.has(d)?'<i class="ndot"></i>':''}</button>`}).join('')}</div><div class="row"><h3 class="grow">${fmt(sel,{weekday:'short',day:'numeric',month:'short'})}</h3>${sel!==today()?`<button data-a="day" data-v="${today()}">Today</button>`:''}<input type="date" id="jump" value="${sel}"><button data-a="share" class="icon" aria-label="Share this day">${svg('ios_share')}</button></div>${h}${rest.length?'<h3>Any time</h3>'+rest.map(i=>task(i,sel)).join(''):''}`}

// ---- Tasks ----
function taskCard(i,d){const s=i.subs||[],n=s.filter(x=>i.sd[d+'|'+x]).length,
 grip=tab==='Tasks'&&view==='Timeline'&&i.repeat==='once'&&!done(i,d)?`<button class="grip" data-grip aria-label="Drag to reorder" title="Drag to reorder">${svg('drag_handle')}</button>`:'';
 return `<div class="tcard" data-ref="${i.id}" data-day="${d}" ${tint(i)?`style="--c:${i.color}"`:''}><div class="row" style="margin-top:10px">${i.note?'<span class="circ">📝</span>':tick(i,d)}<span class="grow" data-x="menu" data-id="${i.id}">${esc(i.title)} ${flag(i)}<br><small>${[i.time,view==='All tasks'?fmt(d):'',isRecurring(i)?'↻ '+recurText(i.recur):'',trackedMs(i.id)?'⏱ '+durText(trackedMs(i.id)):'',i.notes?'🗒':''].filter(Boolean).join(' · ')}</small></span>${eye(i)}<small>${s.length?n+'/'+s.length:''} ›</small>${grip}</div>`+(s.length?`<div class="prog" aria-hidden="true"><i style="width:${Math.round(n/s.length*100)}%"></i></div>`:'')+s.map((x,k)=>`<label class="row sub"><input type="checkbox" data-a="box" data-n="${k}" ${at(i,d)} ${i.sd[d+'|'+x]?'checked':''}><span>${esc(x)}</span></label>`).join('')+'</div>'}
// Tasks (not habits) sit in a swipe wrapper: the card slides over the two action layers set up in Settings.
const swipeLayer=(side,a,i,d)=>{const x=SWIPE[a];if(!x||a==='none')return '';const label=a==='complete'&&done(i,d)?'Not done':x.label;return `<div class="sw${side}" aria-hidden="true" style="--sw:${x.bg};color:${x.fg}">${svg(x.icon)}<span>${label}</span></div>`};
const swipeWrap=(i,d,h)=>`<div class="swipe" data-id="${i.id}" data-d="${d}" data-open="${!done(i,d)?1:0}">${swipeLayer('l',db.swipeR,i,d)}${swipeLayer('r',db.swipeL,i,d)}${h}</div>`;
const task=(i,d)=>i.repeat==='once'?swipeWrap(i,d,taskCard(i,d)):taskCard(i,d);
const group=(name,l,d)=>l.length?`<details open><summary><small>${esc(name)} ${l.length}</small></summary>${l.map(i=>task(i,d||i.date)).join('')}</details>`:'';
function list(){const all=db.items.filter(i=>!i.slot&&!i.note&&(i.repeat==='once'||(view==='Timeline'&&db.showHabits))&&i.title.toLowerCase().includes(q.toLowerCase()));
 if(view==='All tasks'){const open_=all.filter(i=>!done(i,i.date));return ['High','Medium','Low','No'].map((n,k)=>group(n+' priority',open_.filter(i=>(+i.priority||0)===3-k))).join('')+group('Completed',all.filter(i=>done(i,i.date)))||'<p>No tasks yet. Tap + to add one.</p>'}
 const t=today(),days=[...new Set([0,1,2,3,4,5,6].map(n=>add(t,n)).concat(all.filter(i=>i.repeat==='once').map(i=>i.date)).concat(typeof goalDays==='function'?goalDays():[]))].sort();
 return days.map(d=>{const l=all.filter(i=>due(i,d)),o=l.filter(i=>!done(i,d)),x=l.filter(i=>done(i,d)),names=[...new Set(o.map(i=>i.list||'My Tasks'))];
  return `<div class="rail ${d===t?'today':''}" data-day="${d}"><div class="row"><h3 class="grow">${fmt(d,{day:'numeric',month:'short',weekday:'short'})} ${d===t?'<small>TODAY</small>':''}</h3><small>${x.length}/${l.length}</small><button data-a="move" data-v="${d}" class="icon sm" aria-label="Move unfinished tasks to next day">${svg('redo')}</button></div><div class="glass">${names.map(n=>group(n,o.filter(i=>(i.list||'My Tasks')===n),d)).join('')}${x.length?`<details><summary><small>Completed ${x.length}</small></summary>${x.map(i=>task(i,d)).join('')}</details>`:''}${typeof goalDayRows==='function'?goalDayRows(d):''}<p><button data-a="new" data-v="${d}">+ Add task</button></p></div></div>`}).join('')}
function tasks(){return `<div class="row tabs" role="tablist">${['Timeline','All tasks'].map(s=>`<button data-a="view" data-v="${s}" role="tab" aria-selected="${s===view}" class="${s===view?'sel':''}">${s}</button>`).join('')}</div><p><input id="q" placeholder="Search tasks" value="${esc(q)}" style="width:100%"></p><div id="list">${list()}</div>`}

// ---- render pipeline ----
let last='';
function render(){repair();theme();
 $('#title').textContent='Today, '+fmt(today());
 $('#nav').innerHTML=['Habits','Plan','Tasks','Goals'].map(t=>`<button data-a="tab" data-v="${t}" aria-label="${t}"${t===tab?' aria-current="page"':''} class="${t===tab?'on':''}"><svg viewBox="0 0 24 24">${ICON[t]}</svg><span class=\"nl\">${t}</span></button>`).join('');
 const m=$('#main');m.innerHTML={Habits:habits,Plan:plan,Tasks:tasks,Goals:goalsView}[tab]();
 const key=tab+sub+view+sel;if(key!==last){m.classList.remove('enter');void m.offsetWidth;m.classList.add('enter');last=key}
 enhance();
 if(!m.querySelector('.card,.slot,.tcard,.rail,.empty'))m.querySelectorAll(':scope>p:not(:empty):not(.row)').forEach(p=>p.style.cssText='text-align:center;margin-top:30vh;color:var(--mute)');
 sheetsRefresh()}
