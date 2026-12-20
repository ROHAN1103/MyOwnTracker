// timer.js: a stopwatch for quick tasks. It survives closing the app (it keeps the start time, not a counter),
// and every finished run is saved as a session so time can be totalled for the day and per task.

// ---- logic ----
// A running timer is {label, taskId, began, startedAt, accum, running}: accum is the time from earlier runs, startedAt the current run.
const timerMs=(t,now=Date.now())=>t?t.accum+(t.running?Math.max(0,now-t.startedAt):0):0;
function timerStart(label,taskId='',now=Date.now()){db.timer={label:String(label||'').trim().slice(0,80)||'Timer',taskId,began:now,startedAt:now,accum:0,running:true,laps:[]}}
function timerPause(now=Date.now()){const t=db.timer;if(t?.running){t.accum+=Math.max(0,now-t.startedAt);t.running=false}}
function timerResume(now=Date.now()){const t=db.timer;if(t&&!t.running){t.startedAt=now;t.running=true}}
// Ends the timer. Runs shorter than a second are dropped; keep=false discards the run. Returns the saved session, if any.
function timerStop(now=Date.now(),keep=true){const t=db.timer;if(!t)return null;const ms=timerMs(t,now);db.timer=null;
 if(!keep||ms<1000)return null;
 const s={id:uid(),label:t.label,taskId:t.taskId||'',date:iso(new Date(t.began)),ms:Math.round(ms),end:now,laps:(t.laps||[]).map(l=>({ms:l.ms,note:l.note}))};
 db.sessions.push(s);if(db.sessions.length>2000)db.sessions=db.sessions.slice(-2000);return s}
// A lap (or mark) records how long the timer has run so far, optionally with a short note. Works while running or paused.
const MAX_LAPS=200;
function timerLap(note='',now=Date.now()){const t=db.timer;if(!t)return null;t.laps=t.laps||[];if(t.laps.length>=MAX_LAPS)return null;
 const lap={ms:Math.round(timerMs(t,now)),note:String(note||'').trim().slice(0,60)};t.laps.push(lap);return lap}
// Each lap with its number, the total at that point, and the split since the previous lap.
const lapSplits=laps=>(laps||[]).map((l,k,a)=>({n:k+1,ms:l.ms,split:l.ms-(k?a[k-1].ms:0),note:l.note||''}));
// Fastest and slowest split (only worth highlighting from three laps on).
function lapRange(rows){if(rows.length<3)return {fast:-1,slow:-1};let f=0,s=0;rows.forEach((r,k)=>{if(r.split<rows[f].split)f=k;if(r.split>rows[s].split)s=k});return f===s?{fast:-1,slow:-1}:{fast:f,slow:s}}
const sessionsOn=d=>db.sessions.filter(s=>s.date===d).sort((a,b)=>b.end-a.end);
const sumMs=l=>l.reduce((n,s)=>n+s.ms,0);
const trackedMs=taskId=>taskId?sumMs(db.sessions.filter(s=>s.taskId===taskId)):0;
const weekMs=anchor=>{const f=monday(anchor),l=add(f,6);return sumMs(db.sessions.filter(s=>s.date>=f&&s.date<=l))};
// Labels used before, newest first, without repeats (one-tap suggestions).
const timerRecent=(limit=6)=>[...new Set([...db.sessions].sort((a,b)=>b.end-a.end).slice(0,100).map(s=>s.label))].slice(0,limit);
// 5:09 or 1:05:09 for the big display; 1h 05m / 5m / 9s for summaries.
const clockText=ms=>{const s=Math.floor(ms/1000),h=Math.floor(s/3600),m=Math.floor(s/60)%60,x=s%60;return (h?h+':'+String(m).padStart(2,'0'):String(m))+':'+String(x).padStart(2,'0')};
// The same with milliseconds, for the big display and the laps: 5:09.042
const msPart=ms=>String(Math.floor(ms)%1000).padStart(3,'0'),clockMs=ms=>clockText(ms)+'.'+msPart(ms);
const bigClock=ms=>clockText(ms)+'<small class="ms">.'+msPart(ms)+'</small>';
const durText=ms=>{const s=Math.round(ms/1000),h=Math.floor(s/3600),m=Math.floor(s/60)%60;return h?`${h}h ${String(m).padStart(2,'0')}m`:m?`${m}m`:`${s}s`};

// ---- screen ----
document.body.insertAdjacentHTML('beforeend','<dialog id="timer" aria-label="Timer"></dialog>');
let tLabel='',tTask='',tMark='';
// One row per lap, newest first: number, optional note, the split since the previous lap, and the total at that lap.
const lapHtml=laps=>{const rows=lapSplits(laps),{fast,slow}=lapRange(rows);
 return [...rows].reverse().map(r=>`<div class="lap"><span class="n">#${r.n}</span><span class="grow">${esc(r.note)}${r.n-1===fast?' <em>fastest</em>':''}${r.n-1===slow?' <em>slowest</em>':''}</span><b>+${clockMs(r.split)}</b><small>${clockMs(r.ms)}</small></div>`).join('')};
function timerSheet(){const t=db.timer,d=$('#timer'),keep=d.scrollTop,tdy=today(),todays=sessionsOn(tdy),task=t?.taskId?db.items.find(i=>i.id===t.taskId):null;
 const open=db.items.filter(i=>i.repeat==='once'&&!i.note&&due(i,tdy)&&!done(i,tdy)).slice(0,4);
 const chip=(label,id,ic)=>`<button type="button" class="chipb${label===tLabel&&id===tTask?' sel':''}" data-x="tpick" data-v="${esc(label)}" data-id="${id}">${ic?`<span class="ci">${glyph(ic)}</span>`:''}${esc(label)}</button>`;
 const idle=`<input id="tlabel" placeholder="What are you working on?" maxlength="80" value="${esc(tLabel)}" enterkeyhint="go" autocomplete="off">
  ${open.length||timerRecent().length?`<div class="chips">${open.map(i=>chip(i.title,i.id,i.icon)).join('')}${timerRecent().filter(l=>!open.some(i=>i.title===l)).map(l=>chip(l,'')).join('')}</div>`:''}
  <button class="btn-save wide" data-x="tstart">${svg('play_arrow')}Start</button>`;
 const running=`<p class="tnow">${esc(t?.label||'')}${task?` <small>· task</small>`:''}</p>
  <div class="tbtns"><button data-x="tpause">${svg(t?.running?'pause':'play_arrow')}${t?.running?'Pause':'Resume'}</button><button class="btn-save" data-x="tstop">${svg('check')}Stop and save</button></div>
  <div class="lapbar"><input id="tmark" placeholder="Mark (optional)" maxlength="60" value="${esc(tMark)}" autocomplete="off" aria-label="Note for this lap"><button data-x="tlap">${svg('flag')}Lap</button></div>
  ${t?.laps?.length?`<div class="laps" aria-label="Laps">${lapHtml(t.laps)}</div>`:''}
  ${task&&!done(task,task.date)?`<button class="wide" data-x="tstopdone">${svg('check')}Stop and mark “${esc(task.title)}” done</button>`:''}
  <button class="btn-delete wide" data-x="tdiscard">${svg('delete')}Discard</button>`;
 const fmtT=ms=>{const x=new Date(ms);return two(x.getHours())+':'+two(x.getMinutes())};
 redraw(d,`<div class="row"><h2 class="grow">Timer</h2><button data-x="close-timer" class="icon sm" aria-label="Close">${svg('close')}</button></div>
  <div class="tdisplay" id="tdisplay" aria-live="off">${bigClock(timerMs(t))}</div>${t?running:idle}
  <div class="tstats"><div><b>${durText(sumMs(todays))}</b><small>today</small></div><div><b>${durText(weekMs(tdy))}</b><small>this week</small></div></div>
  ${todays.length?`<h3 class="sechead">Today</h3>${todays.map(s=>`<div class="srow2"><span class="grow"><b>${esc(s.label)}</b><small>${s.end?'until '+fmtT(s.end):''}${s.laps?.length?` · ${s.laps.length} lap${s.laps.length>1?'s':''}`:''}</small></span><b>${durText(s.ms)}</b><button class="icon sm ghost" data-x="tdel" data-v="${s.id}" aria-label="Delete session">${svg('close')}</button></div>${s.laps?.length?`<details class="slaps"><summary>Laps</summary><div class="laps">${lapHtml(s.laps)}</div></details>`:''}`).join('')}`:'<p class="muted">Finished timers appear here.</p>'}`);
 if(!d.open)d.showModal();d.scrollTop=keep;timerTick()}
// Updates the big display and the header chip once a second (only text changes, so typing is never interrupted).
function timerTick(){const t=db.timer,chip=$('#timerchip');if(chip){chip.hidden=!t;if(t){chip.textContent='⏱ '+clockText(timerMs(t))+(t.running?'':' ⏸');chip.setAttribute('aria-label','Timer '+(t.running?'running':'paused')+', '+clockText(timerMs(t)))}}
 const el=$('#tdisplay');if(el&&$('#timer').open)el.innerHTML=bigClock(timerMs(t))}
setInterval(timerTick,1000);
// While the timer sheet is open and running, the display redraws every frame so the milliseconds move.
function msLoop(){const t=db.timer,el=$('#tdisplay');if(t?.running&&el&&$('#timer').open){el.innerHTML=bigClock(timerMs(t));requestAnimationFrame(msLoop)}else msOn=false}
let msOn=false;
new MutationObserver(()=>{if(!msOn&&$('#timer').open&&db.timer?.running){msOn=true;requestAnimationFrame(msLoop)}}).observe($('#timer'),{childList:true,attributes:true,subtree:true});
document.addEventListener('input',e=>{if(e.target.id==='tlabel'){tLabel=e.target.value;tTask=''}if(e.target.id==='tmark')tMark=e.target.value});
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.id==='tlabel'){e.preventDefault();$('#timer [data-x=tstart]')?.click()}
 if(e.key==='Enter'&&e.target.id==='tmark'){e.preventDefault();$('#timer [data-x=tlap]')?.click()}});
