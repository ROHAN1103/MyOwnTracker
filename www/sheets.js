// sheets.js: modal sheets (menu, log, time, icon, option/date pickers), toasts, and the delegated click handlers that drive them.
const F=()=>$('#form').elements;
const MORE={Red:'#e5484d',Pink:'#f49ac1',Rose:'#e8708f',Magenta:'#d65db1',Indigo:'#7b83eb',Sky:'#8ecdf7',Teal:'#4fc3b0',Mint:'#a8e6cf',Green:'#5cb85c',Lime:'#c5e063',Yellow:'#f7d65a',Amber:'#f5b342',Orange:'#f58634',Brown:'#c09a7b',Olive:'#b5b35c',Slate:'#94a7bd'};
const COLORS=['#9B9B9B','#f47c7c','#ffa06b','#78b0ff','#a18cff','#d28aff','#78d8a0','#66d9e0'],MAIN=COLORS.length;COLORS.push(...Object.values(MORE));
const EMOJI='😊 💪 🏃 🚴 🧘 🏊 ⚽ 🏸 🥗 🍎 🍳 ☕ 💧 💊 😴 🛌 📚 📘 ✍️ 📝 💻 🧠 🎓 🗣️ ♟️ 🧩 🎵 🎸 🎨 📷 🌱 🌞 🌙 🙏 ❤️ ⭐ 🔥 💡 💰 🏠 🧹 🐶 📞 👨‍👩‍👧 🎯 ⏰ ✅ 🚭 📵'.split(' ');
const svg=n=>`<svg class="ic" viewBox="0 0 24 24">${ICONS[n]||ICONS.star}</svg>`,glyph=v=>v?.startsWith('i:')?svg(v.slice(2)):esc(v||'⭐');
const custom=c=>COLORS.slice(1).includes(c);
// A few interface icons that are not offered in the icon picker.
Object.assign(ICONS,{visibility:'<path d="M12 4.5C7 4.5 2.73 7.61 1 12c1.73 4.39 6 7.5 11 7.5s9.27-3.11 11-7.5c-1.73-4.39-6-7.5-11-7.5zM12 17c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5zm0-8c-1.66 0-3 1.34-3 3s1.34 3 3 3 3-1.34 3-3-1.34-3-3-3z"/>',delete:'<path d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z"/>',pause:'<path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"/>',play_arrow:'<path d="M8 5v14l11-7z"/>',bar_chart:'<path d="M5 9.2h3V19H5V9.2zM10.6 5h2.8v14h-2.8V5zm5.6 8H19v6h-2.8v-6z"/>',redo:'<path d="M18.4 10.6C16.55 8.99 14.15 8 11.5 8c-4.65 0-8.58 3.03-9.96 7.22L3.9 16c1.05-3.19 4.05-5.5 7.6-5.5 1.95 0 3.73.72 5.12 1.88L13 16h9V7l-3.6 3.6z"/>',north_east:'<path d="M9 5v2h6.59L4 18.59 5.41 20 17 8.41V15h2V5z"/>',south_west:'<path d="M15 19v-2H8.41L20 5.41 18.59 4 7 15.59V9H5v10z"/>',drag_handle:'<path d="M20 9H4v2h16V9zM4 15h16v-2H4v2z"/>',menu:'<path d="M3 18h18v-2H3v2zm0-5h18v-2H3v2zm0-7v2h18V6H3z"/>',arrow_down:'<path d="M7.41 8.59 12 13.17l4.59-4.58L18 10l-6 6-6-6z"/>',arrow_up:'<path d="M7.41 15.41 12 10.83l4.59 4.58L18 14l-6-6-6 6z"/>',settings:'<path d="M19.14 12.94c.04-.3.06-.61.06-.94 0-.32-.02-.64-.07-.94l2.03-1.58a.49.49 0 0 0 .12-.61l-1.92-3.32a.488.488 0 0 0-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54a.484.484 0 0 0-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96c-.22-.08-.47 0-.59.22L2.74 8.87c-.12.21-.08.47.12.61l2.03 1.58c-.05.3-.09.63-.09.94s.02.64.07.94l-2.03 1.58a.49.49 0 0 0-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.47-.12-.61l-2.01-1.58zM12 15.6c-1.98 0-3.6-1.62-3.6-3.6s1.62-3.6 3.6-3.6 3.6 1.62 3.6 3.6-1.62 3.6-3.6 3.6z"/>',arrow_back:'<path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z"/>',check:'<path d="M9 16.17 4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/>',more_vert:'<path d="M12 8c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zm0 2c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm0 6c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2z"/>',settings:'<path d="M19.14 12.94c.04-.3.06-.61.06-.94 0-.32-.02-.64-.07-.94l2.03-1.58a.49.49 0 0 0 .12-.61l-1.92-3.32a.488.488 0 0 0-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54a.484.484 0 0 0-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96c-.22-.08-.47 0-.59.22L2.74 8.87c-.12.21-.08.47.12.61l2.03 1.58c-.05.3-.09.63-.09.94s.02.64.07.94l-2.03 1.58a.49.49 0 0 0-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.47-.12-.61l-2.01-1.58zM12 15.6c-1.98 0-3.6-1.62-3.6-3.6s1.62-3.6 3.6-3.6 3.6 1.62 3.6 3.6-1.62 3.6-3.6 3.6z"/>',arrow_back:'<path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z"/>',check:'<path d="M9 16.17 4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/>',more_vert:'<path d="M12 8c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zm0 2c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm0 6c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2z"/>',refresh:'<path d="M17.65 6.35A7.958 7.958 0 0 0 12 4c-4.42 0-7.99 3.58-7.99 8s3.57 8 7.99 8c3.73 0 6.84-2.55 7.73-6h-2.08A5.99 5.99 0 0 1 12 18c-3.31 0-6-2.69-6-6s2.69-6 6-6c1.66 0 3.14.69 4.22 1.78L13 11h7V4l-2.35 2.35z"/>',remove:'<path d="M19 13H5v-2h14v2z"/>',close:'<path d="M19 6.41 17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/>'});
document.body.insertAdjacentHTML('beforeend','<dialog id="pop" aria-label="Options"></dialog><dialog id="wheel" aria-label="Time"></dialog><dialog id="icons" aria-label="Icon and colour"></dialog><dialog id="opt" aria-label="Choose"></dialog><dialog id="ask" aria-label="Confirm"></dialog>');

// ---- toasts, confirmation and undo (native alert is replaced; there is no native confirm/prompt use) ----
// toast(message) auto-hides; toast(message,{label,fn}) shows an action button and stays a little longer.
const toast=(m,act)=>{document.querySelector('.toast')?.remove();const t=document.createElement('div');t.className='toast';const s=document.createElement('span');s.textContent=m;t.append(s);
 if(act){t.classList.add('act');const b=document.createElement('button');b.type='button';b.textContent=act.label;b.onclick=()=>{t.remove();act.fn()};t.append(b)}
 ([...document.querySelectorAll('dialog[open]')].pop()||document.body).append(t);setTimeout(()=>t.remove(),act?act.ms||6000:2500)};
window.alert=toast;
// Redraws a dialog's contents without losing a toast (such as an Undo) that is showing inside it.
function redraw(d,html){const t=d.querySelector(':scope > .toast');d.innerHTML=html;if(t)d.append(t)}
// ask(title,text,ok,danger) resolves true when confirmed, false on cancel, Escape or the back button.
function ask(title,text,ok='Confirm',danger=false){return new Promise(res=>{const d=$('#ask');d.returnValue='';
 d.innerHTML=`<form method="dialog"><h3>${esc(title)}</h3><p>${esc(text)}</p><div class="row"><button value="0" class="grow">Cancel</button><button value="1" class="grow ${danger?'btn-danger':'btn-save'}">${esc(ok)}</button></div></form>`;
 let over=false;const onclose=()=>{if(!d.open)fin(d.returnValue==='1')},fin=v=>{if(!over){over=true;d.removeEventListener('close',onclose);res(v)}};   // a late 'close' from the previous question must not answer this one
 d.addEventListener('close',onclose);
 d.querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>fin(b.value==='1')));d.showModal()})}
// Runs a change, saves, re-renders and offers Undo (restores a snapshot of all data taken just before).
function undoable(msg,fn,ms){const snap=JSON.stringify(db);fn();save();render();toast(msg,{label:'Undo',ms,fn:()=>{db=JSON.parse(snap);save();render()}})}
const pop=h=>{$('#pop').innerHTML=h;if(!$('#pop').open)$('#pop').showModal()};

// ---- log sheet (measurable habits) ----
function logSheet(i,d){pop(`<div class="row"><h2 class="grow">Log ${esc(i.title)}</h2><button data-x="close" class="icon sm" aria-label="Close">${svg('close')}</button></div><div class="row"><input id="amt" type="number" min="0" step="any" inputmode="decimal" value="${val(i,d)}" style="font-size:34px;width:100%"><b>${esc(i.unit)}</b></div><p><small>Target: ${i.target} ${esc(i.unit)} · ${fmt(d)}</small></p><div class="row">${[1,5,10].map(n=>`<button class="grow" data-x="plus" data-v="${n}">+${n}</button>`).join('')}</div><button class="btn-save" data-x="log" data-id="${i.id}" data-d="${d}">${svg('check')}Log</button>`)}

// ---- the options menu for a habit or task ----
function menuSheet(i){const habit=i.repeat!=='once',t=today(),skipT=(i.skips||[]).includes(t),paused=!!pausedOn(i,t),fut=!habit&&i.date>t,dn=!habit&&done(i,i.date),id=i.id;
 const btn=([k,ic,l])=>`<button data-x="${k}" data-id="${id}" class="${k==='delete'?'danger':''}">${svg(ic)}${l}</button>`;
 const top=[['edit','edit','Edit'],...habit?[['stats','bar_chart','Stats'],...i.avoid?[['craving','timer','I have a craving']]:[],skipT?['unskip','restore','Unskip today']:['skip','redo','Skip today'],paused?['resume','play_arrow','Resume']:['pause','pause','Pause…']]
   :[dn?['undone','restore','Mark not done']:['done','check',fut?`Done today (planned ${fmt(i.date)})`:'Mark done'],['next','redo','Move to next day'],['back','arrow_back','Move back…'],['starttimer','timer','Start timer']]];
 // Move up / Move down side by side, shown for open tasks while the Tasks timeline is on screen.
 let duo='';if(!habit&&!dn&&tab==='Tasks'&&view==='Timeline'){const g=timelineGroup(i.date,i.list),k=g.indexOf(i);
  duo=`<div class="duo"><button data-x="up" data-id="${id}"${k>0?'':' disabled'}>${svg('arrow_up')}Move up</button><button data-x="down" data-id="${id}"${k>=0&&k<g.length-1?'':' disabled'}>${svg('arrow_down')}Move down</button></div>`}
 return pop(`<h3>${esc(i.title)}</h3>${top.map(btn).join('')}${duo}${[['share','ios_share','Share'],['archive','archive','Archive'],['delete','delete','Delete']].map(btn).join('')}<button data-x="close" class="btn-cancel">Cancel</button>`)}

// ---- read a note (the eye on a card) ----
function noteSheet(i){if(!i)return;const when=[fmt(i.date,{weekday:'short',day:'numeric',month:'short'}),i.time||''].filter(Boolean).join(' · ');
 pop(`<div class="row"><h2 class="grow">${esc(i.title)}</h2><button data-x="close" class="icon sm" aria-label="Close">${svg('close')}</button></div><p class="muted">${esc(when)}</p><div class="noteview" tabindex="0">${esc((i.notes||'').trim())||'<span class="muted">No note written yet.</span>'}</div><div class="tbtns"><button data-x="edit" data-id="${i.id}">${svg('edit')}Edit</button><button class="btn-save" data-x="close">${svg('check')}Done</button></div>`)}

// ---- move back: pick an earlier day for a task (for example, planned for tomorrow but finished today) ----
function backSheet(i){const t=today(),y=add(t,-1),opts=[];if(i.date>t)opts.push([t,'Today']);if(y<i.date)opts.push([y,'Yesterday']);
 pop(`<div class="row"><h2 class="grow">Move back</h2><button data-x="close" class="icon sm" aria-label="Close">${svg('close')}</button></div><p><small>${esc(i.title)} is planned for <b>${fmt(i.date,{weekday:'short',day:'numeric',month:'short'})}</b>. Choose an earlier day.</small></p>${opts.map(([d,l])=>`<button data-x="backto" data-id="${i.id}" data-v="${d}">${l}<small>${fmt(d)}</small></button>`).join('')}<button data-x="backpick" data-id="${i.id}">Pick a date…</button><input type="hidden" id="mbdate" data-kind="date" data-id="${i.id}"><button data-x="close" class="btn-cancel">Cancel</button>`)}


// ---- stats sheet (habits) ----
// "Strongest on Sat (92%), weakest on Mon (40%)" once there is enough history to say so.
function insight(i){const r=weekdayRates(i).map((x,k)=>({k,n:x.due,p:x.due?Math.round(x.done/x.due*100):-1})).filter(x=>x.n>=3);if(r.length<2)return '';
 const hi=r.reduce((a,b)=>b.p>a.p?b:a),lo=r.reduce((a,b)=>b.p<a.p?b:a),dn=k=>fmt(add('2024-01-01',k),{weekday:'short'});
 return hi.p-lo.p<20?'':`<p class="insight">Strongest on <b>${dn(hi.k)}</b> (${hi.p}%), weakest on <b>${dn(lo.k)}</b> (${lo.p}%).</p>`}
function statsSheet(i){const cur=streakOf(i),best=bestStreak(i),bars=weekTotals(i,12),max=Math.max(...bars,1),tot=totalOf(i),m=i.type==='measure';
 const stat=(n,l)=>`<div><b>${n}</b><small>${l}</small></div>`,fmtN=n=>+n.toFixed(1);
 pop(`<div class="row"><h2 class="grow">${esc(i.title)}</h2><button data-x="close" class="icon sm" aria-label="Close">${svg('close')}</button></div><div class="stats" style="--c:${esc(i.color)}">${stat(cur.n+' '+unitName(cur),'current streak')}${stat(best.n+' '+unitName(best),'best streak')}${stat(rate(i,30)+'%',i.repeat==='week'?'last 4 weeks':'last 30 days')}${stat(fmtN(tot)+(m&&i.unit?' '+esc(i.unit):''),m?'total logged':'times done')}</div>${insight(i)}<small>${m?'Amount per week':'Days done per week'}, last 12 weeks</small><div class="bars" style="--c:${esc(i.color)}">${bars.map((v,k)=>`<span title="${fmtN(v)}" class="${k===11?'now':''}" style="--h:${Math.round(v/max*100)}%"></span>`).join('')}</div>`)}

// ---- time sheet (start and end wheels) ----
let S=420,E=480;const cols=()=>[...document.querySelectorAll('.wheel')];
const wheelHead=()=>{$('#wh').textContent=`${clock(S)} → ${clock(E)} · ${length((E-S+1440)%1440)||'0m'}`};
const place=()=>[S/60|0,S%60,E/60|0,E%60].forEach((v,k)=>cols()[k].scrollTop=v*40);
const wheelCol=n=>`<div class="wheel">${Array.from({length:n},(_,k)=>`<div>${two(k)}</div>`).join('')}</div>`;
function timeSheet(){const f=F();S=mins(f.time.value||'07:00');E=(S+(+f.dur.value||60))%1440;
 $('#wheel').innerHTML=`<div class="row"><h3 class="grow">Time</h3><button data-x="timeclear">Clear</button><button class="btn-save icon sm" data-x="timeok" aria-label="Done">${svg('check')}</button></div><h2 id="wh" style="text-align:center"></h2><div class="row"><small class="grow" style="text-align:center">Start</small><small class="grow" style="text-align:center">End</small></div><div class="wheels">${wheelCol(24)}${wheelCol(60)}<span style="width:24px"></span>${wheelCol(24)}${wheelCol(60)}</div><div class="chips">${[15,30,45,60,90,180].map(m=>`<button data-x="dur" data-v="${m}">${length(m)}</button>`).join('')}</div>`;
 $('#wheel').showModal();place();wheelHead();
 cols().forEach(c=>c.onscroll=()=>{const [a,b,d,e]=cols().map(x=>Math.round(x.scrollTop/40));S=a*60+b;E=d*60+e;wheelHead()})}
// Highlight the wheel row nearest the centre.
const mid=w=>{const k=Math.round(w.scrollTop/40);[...w.children].forEach((c,n)=>c.className=n===k?'mid':Math.abs(n-k)===1?'near':'')};
document.addEventListener('scroll',e=>{if(e.target.classList?.contains('wheel'))mid(e.target)},true);
new MutationObserver(()=>setTimeout(()=>document.querySelectorAll('.wheel').forEach(mid),30)).observe(document.body,{subtree:true,attributes:true,attributeFilter:['open']});

// ---- icon and colour picker ----
let kind='i',moreOpen=false;
function preview(){const f=F(),b=$('#iconbtn');b.innerHTML=`<span class="ico">${glyph(f.icon.value)}</span><b>Icon and colour</b>`;custom(f.color.value)?b.style.setProperty('--c',f.color.value):b.style.removeProperty('--c')}
// The icon groups; the Avoid group comes first while the habit is one to avoid.
function iconGroups(){const g=Object.entries(GROUPS);if(F().avoid?.checked){const k=g.findIndex(([n])=>n==='Avoid');if(k>0)g.unshift(...g.splice(k,1))}return g}
function picker(){const f=F(),cur=f.icon.value,c=custom(f.color.value)?f.color.value:COLORS[0],top=$('#icons').scrollTop,names=Object.keys(MORE);
 const cell=(v,h)=>`<button type="button" data-p="icon" data-v="${v}" class="${v===cur?'sel':''}" aria-label="${v.replace('i:','')}">${h}</button>`;
 const swatch=(x,label,extra='')=>`<button data-p="color" data-v="${x}" style="background:${x}" class="${x===c?'sel':''}" aria-label="${label}"${extra}></button>`;
 $('#icons').style.setProperty('--tint',c);
 $('#icons').innerHTML=`<div class="row"><h2 class="grow">Choose icon style</h2><button data-p="close" class="btn-save icon sm" aria-label="Done">${svg('check')}</button></div><div class="seg">${[['i','Icons'],['e','😊 Emojis']].map(([k,t])=>`<button data-p="kind" data-v="${k}" class="${k===kind?'sel':''}">${t}</button>`).join('')}</div>`+(kind==='i'?
  `<div class="sw">${COLORS.slice(0,MAIN).map(x=>swatch(x,'Colour '+x)).join('')}</div><details class="more"${moreOpen?' open':''}><summary>More colours</summary><div class="sw">${COLORS.slice(MAIN).map((x,k)=>swatch(x,names[k],` title="${names[k]}"`)).join('')}</div></details>`+
  iconGroups().map(([g,l])=>`<h3>${g} <small>${l.length}</small></h3><div class="icons">${l.map(n=>cell('i:'+n,svg(n))).join('')}</div>`).join(''):`<div class="icons">${EMOJI.map(e=>cell(e,e)).join('')}</div>`);
 const d=$('#icons details.more');if(d)d.ontoggle=()=>moreOpen=d.open;
 $('#icons').scrollTop=top}

// ---- option, date and time pickers used in place of native <select> and date inputs ----
let ctl=null,month='';const FL=['#9B9B9B','#3ea6ff','#ffa726','#ef5350'];
const label=c=>c.tagName==='SELECT'?(c.selectedOptions[0]?.text||'Select')+' ›':c.dataset.kind==='date'?(c.value?fmt(c.value,{day:'numeric',month:'short',year:'numeric'}):'Set date'):c.value||'Set time';
function enhance(){document.querySelectorAll('select,input[type=date],input[type=time]:not([name=time])').forEach(c=>{if(c.tagName!=='SELECT'){c.dataset.kind=c.type;c.type='hidden'}c.hidden=true;c.style.display='none';if(!c.nextElementSibling?.classList.contains('pick'))c.insertAdjacentHTML('afterend','<button type="button" class="pick" data-q="open"></button>')});
 document.querySelectorAll('.pick').forEach(b=>{const c=b.previousElementSibling;if(c.id==='jump'){b.innerHTML=svg('event');b.setAttribute('aria-label','Choose a date');b.classList.add('iconbtn')}else b.textContent=label(c)})}
const head=t=>`<div class="row"><h3 class="grow">${t}</h3><button data-q="close" class="icon sm" aria-label="Close">${svg('close')}</button></div>`;
function calendar(){const first=month+'-01',start=monday(first),nd=typeof noteDays==='function'?noteDays():new Set();$('#opt').innerHTML=head(fmt(first,{month:'long',year:'numeric'}))+`<div class="row"><button class="grow" data-q="mon" data-v="-1">‹</button><button class="grow" data-q="set" data-v="${today()}">Today</button><button class="grow" data-q="mon" data-v="1">›</button></div><div class="cal">${W.map((_,k)=>`<small>${fmt(add(start,k),{weekday:'narrow'})}</small>`).join('')}${Array.from({length:42},(_,k)=>{const d=add(start,k);return d.slice(0,7)===month?`<button data-q="set" data-v="${d}" class="${d===ctl.value?'on':''}"${nd.has(d)?' aria-label="'+fmt(d,{day:'numeric',month:'long'})+', has a note"':''}>${date(d).getDate()}${nd.has(d)?'<i class="ndot"></i>':''}</button>`:'<span></span>'}).join('')}</div>`}
function choose(c){ctl=c;const o=$('#opt');
 if(c.tagName==='SELECT'){let l=[...c.options];const pr=c.name==='priority';if(pr)l.reverse();o.innerHTML=head('Choose')+l.map(x=>{const v=+x.value||0;
   return `<button class="o ${x.value===c.value?'sel':''}" data-q="set" data-v="${x.value}">${pr?`<span style="color:${FL[v]}">${svg(v?'flag':'outlined_flag')}</span>`:''}<span class="grow">${x.text}</span>${x.value===c.value?'✓':''}</button>`}).join('')}
 else if(c.dataset.kind==='date'){month=(c.value||today()).slice(0,7);calendar()}
 else o.innerHTML=head('Time')+`<div class="wheels">${wheelCol(24)}${wheelCol(60)}</div><button class="btn-save" style="width:100%" data-q="time">${svg('check')}Done</button>`;
 o.showModal();if(c.dataset.kind==='time')o.querySelectorAll('.wheel').forEach((w,k)=>w.scrollTop=40*+(c.value||'07:00').split(':')[k])}
const pickSet=v=>{ctl.value=v;$('#opt').close();ctl.dispatchEvent(new Event('change',{bubbles:true}));enhance()};

// ---- delegated handlers (capture phase, so they run before the page-level handlers in main.js) ----
document.addEventListener('click',e=>{const b=e.target.closest('[data-x],[data-a=set],[data-a=reset]');if(!b)return;e.stopPropagation();e.preventDefault();
 const {x,a,id,d,v}=b.dataset,i=db.items.find(z=>z.id===id),end=(msg,fn)=>{$('#pop').close();undoable(msg,fn)},done_=()=>{$('#pop').close();save();render()};
 if(a==='set'||a==='reset'){if(d>today())return alert('That day has not arrived yet.');if(a==='set'){if(i.type==='measure')return logSheet(i,d)}else ask('Reset this day?',`${i.title} on ${fmt(d)} goes back to zero.`,'Reset',true).then(ok=>ok&&undoable('Day reset',()=>{i.log[d]=0}));return}
 if(x==='close')return $('#pop').close();
 if(x==='menu')return menuSheet(i);
 if(x==='edit'){$('#pop').close();return open(i)}
 if(x==='viewnote')return noteSheet(i);
 if(x==='themes')return themesSheet();
 if(x==='settheme'){db.theme=v;theme();save();return themesSheet()}
 if(x==='up'||x==='down'){moveInGroup(i,x==='up'?-1:1);save();render();return menuSheet(i)}   // the menu stays open so it can be pressed again
 if(x==='done')return end(i.date>today()?'Done today':isRecurring(i)?'Done. Next: '+fmt(nextDate(i)):'Done',()=>i.date>today()?doneToday(i):complete(i,i.date));
 if(x==='undone')return end('Marked not done',()=>{i.log[i.date]=0});
 if(x==='next')return end('Moved to '+fmt(add(i.date,1)),()=>rescheduleTo(i,add(i.date,1)));
 if(x==='back')return backSheet(i);
 if(x==='backto'){const err=moveBackError(i,v);if(err)return alert(err);return end('Moved back to '+fmt(v),()=>rescheduleTo(i,v))}
 if(x==='backpick'){const el=$('#mbdate');el.value=add(i.date,-1);return choose(el)}
 if(b.closest('#drawer')&&x!=='close-drawer')$('#drawer').close();
 { const mr=moneyAct(x,v,id);if(mr!==false)return mr }
 { const sr=typeof safetyAct==='function'?safetyAct(x,v,id):false;if(sr!==false)return sr }
 { const ar=typeof avoidAct==='function'?avoidAct(x,v,id):false;if(ar!==false)return ar }   // habits to avoid live in avoid.js   // passcode and clear data live in safety.js                                    // accounts and recurring payments live in money.js
 if(x==='d-menu')return drawerSheet();
 if(x==='close-drawer')return $('#drawer').close();
 if(x==='d-goals'){$('#drawer').close();tab='Goals';GS.tab='Active';return render()}
 if(x==='d-timer')return timerSheet();
 if(x==='d-money')return moneyOpen();
 if(x==='d-card')return dayCardSheet(today());
 // timer
 if(x==='close-timer')return $('#timer').close();
 if(x==='tpick'){tLabel=v;tTask=id||'';return timerSheet()}
 if(x==='tstart'){const lab=$('#tlabel')?.value.trim()||tLabel;timerStart(lab||'Timer',tTask);tLabel='';tTask='';save();return render()}
 if(x==='tlap'){timerLap($('#tmark')?.value);tMark='';save();return timerSheet()}
 if(x==='tpause'){db.timer?.running?timerPause():timerResume();save();return timerSheet()}
 if(x==='tstop'){const s=timerStop();save();render();return toast(s?`Saved ${durText(s.ms)} · ${s.label}`:'Too short to save')}
 if(x==='tstopdone'){const task=db.items.find(z=>z.id===db.timer?.taskId),s=timerStop();if(task&&!done(task,task.date)){task.date>today()?doneToday(task):complete(task,task.date)}save();render();return toast(s?`Saved ${durText(s.ms)} · task done`:'Task done')}
 if(x==='tdiscard')return ask('Discard this timer?','The time so far will not be saved.','Discard',true).then(ok=>{if(ok){timerStop(Date.now(),false);save();render()}});
 if(x==='tdel')return undoable('Session removed',()=>{db.sessions=db.sessions.filter(z=>z.id!==v)});
 if(x==='starttimer'){$('#pop').close();if(db.timer){alert('A timer is already running.');return timerSheet()}timerStart(i.title,i.id);save();render();return timerSheet()}
 // money
 if(x==='close-money')return $('#money').close();
 if(x==='d-export'&&db.lock&&!moneyUnlocked)return lockPrompt('Expenses are locked','Enter your passcode',()=>exportSheet(true));   // the export needs the passcode too
 if(x==='mexport'||x==='d-export')return exportSheet(true);
 if(x==='xfrom'||x==='xto')return choose($('#'+x));
 if(x==='xdo')return exportDo(v);
 if(x==='mcat'){mfRead();mf.cat=v;return moneyRender()}
 if(x==='mvia'){mfRead();mf.via=v;return moneyRender()}
 if(x==='mtab'){mv.tab=v;$('#money').scrollTop=0;return moneyRender()}
 if(x==='madd')return moneySave();
 if(x==='mperiod'){db.moneyPeriod=v;save();return moneyRender()}
 if(x==='mprev'||x==='mnext'){mv.anchor=moneyShift(db.moneyPeriod,mv.anchor,x==='mnext'?1:-1);return moneyRender()}
 if(x==='mnow'){mv.anchor=today();return moneyRender()}
 if(x==='mbar'){const q=moneyStats(v,v);$('#mhover').textContent=fmt(v,{weekday:'short',day:'numeric',month:'short'})+': spent '+moneyFmt(q.out)+(q.in?' · received '+moneyFmt(q.in):'');document.querySelectorAll('.dbar.sel').forEach(z=>z.classList.remove('sel'));b.classList.add('sel');return}
 if(x==='medit'){const e=db.money.find(m=>m.id===v);if(e){mf={type:e.type,amt:String(e.amt),note:e.note,cat:e.cat,via:e.via,date:e.date,acc:e.acc,edit:e.id};mv.tab='add';moneyRender();$('#money').scrollTop=0}return}
 if(x==='mcancel'){mf.edit=null;mf.amt='';mf.note='';return moneyRender()}
 if(x==='mdel'){const del=mf.edit;mf.edit=null;mf.amt='';mf.note='';return undoable('Entry deleted',()=>{db.money=db.money.filter(m=>m.id!==del)})}
 if(x==='close-share')return $('#share').close();
 if(x==='cardtheme'){cardOpts.theme=v;return dayCardSheet(cardDay)}
 if(x==='cardshare')return shareImage(cardUrl,'daytrack-'+cardDay+'.png');
 if(x==='carddl'){const a=document.createElement('a');a.href=cardUrl;a.download='daytrack-'+cardDay+'.png';document.body.append(a);a.click();a.remove();return}
 if(x==='cardtext')return share('',dayText(cardDay));
 if(x==='templates')return templatesSheet();
 if(x==='addtemplates')return addTemplates();
 if(x==='stats')return statsSheet(i);
 if(x==='skip'||x==='unskip')return end(x==='skip'?'Skipped today':'Unskipped',()=>toggleSkip(i,today()));
 if(x==='pause')return pop(`<h3>Pause ${esc(i.title)}</h3><p><small>Paused days are hidden from your plan and never break your streak.</small></p>${[['7','For a week'],['14','For 2 weeks'],['30','For a month'],['0','Until I resume']].map(([n,t])=>`<button data-x="pausefor" data-id="${id}" data-v="${n}">${t}</button>`).join('')}<button data-x="close" class="btn-cancel">Cancel</button>`);
 if(x==='pausefor')return end('Paused',()=>pauseFor(i,+v));
 if(x==='resume')return end('Resumed',()=>resume(i));
 if(x==='share')return share('',`${i.title}: ${streak(i)} streak, ${val(i,today())} ${i.unit||''} today`);
 if(x==='archive')return end('Archived',()=>{db.archive.push(i);db.items=db.items.filter(z=>z!==i)});
 if(x==='delete')return ask('Delete this?',`"${i.title}" and all its history will be removed.`,'Delete',true).then(ok=>ok&&end('Deleted',()=>{db.items=db.items.filter(z=>z!==i)}));
 if(x==='archived'){$('#set').close();return pop(`<h3>Archived</h3>${db.archive.map(z=>`<button data-x="restore" data-id="${z.id}">Restore ${esc(z.title)}</button>`).join('')||'<p>Nothing archived.</p>'}<button data-x="close" class="btn-cancel">Close</button>`)}
 if(x==='restore')return end('Restored',()=>{const z=db.archive.find(q=>q.id===id);db.items.push(z);db.archive=db.archive.filter(q=>q!==z)});
 if(x==='plus'){$('#amt').value=+$('#amt').value+ +v;return}
 if(x==='log'){const n=+$('#amt').value;if(!(n>=0))return;i.log[d]=n;if(n>0&&!i.avoid&&i.repeat!=='once'&&d<i.date)i.date=d;if(isRecurring(i)&&done(i,d))advance(i);done_();return celebrate()}
 if(x==='time')return timeSheet();
 if(x==='dur'){E=(S+ +v)%1440;place();return wheelHead()}
 if(x==='timeok'||x==='timeclear'){const f=F(),on=x==='timeok';f.time.value=on?clock(S):'';f.dur.value=on?(E-S+1440)%1440||'':'';$('#wheel').close();timeText()}
 if(x==='tasks'){tab='Tasks';render()}},true);
document.addEventListener('click',e=>{if(e.target.closest('[data-x=icons]')){kind=F().icon.value.startsWith('i:')||!F().icon.value?'i':'e';picker();$('#icons').showModal();return}
 const b=e.target.closest('[data-p]');if(!b)return;const {p,v}=b.dataset;if(p==='close')return $('#icons').close();if(p==='kind')kind=v;else F()[p].value=v;picker();preview()},true);
document.addEventListener('click',e=>{
 if(e.target.closest('#add')&&tab==='Habits'){e.stopPropagation();return habitChooser()}
 if(tab==='Plan'&&e.target.closest('#add,[data-a=new]')){e.stopPropagation();return slot(e.target.closest('[data-t]')?.dataset.t)}
 const b=e.target.closest('[data-q]');if(!b)return;e.stopPropagation();e.preventDefault();const {q:a,v}=b.dataset;
 if(a==='open')choose(b.previousElementSibling);else if(a==='close')$('#opt').close();else if(a==='set')pickSet(v);
 else if(a==='mon'){const d=date(month+'-01');d.setMonth(d.getMonth()+ +v);month=iso(d).slice(0,7);calendar()}
 else if(a==='time'){const [h,m]=[...$('#opt').querySelectorAll('.wheel')].map(w=>Math.round(w.scrollTop/40));pickSet(two(h)+':'+two(m))}
 else if(a==='kind')aimSheet(v)
 else if(a==='sub')addSub();else if(a==='unsub'){commitSub();setSubs(subs().filter((_,k)=>k!=v));subList()}
 else if(a==='editsub'){commitSub();subEdit=+v;subList();const x=$('#editsub');x?.focus();x?.select()}
 else if(a==='subsave')commitSub();else if(a==='subup')moveSub(+v)
 else if(a==='expand')b.textContent=dlg.classList.toggle('expand')?'⤡':'⤢'},true);
