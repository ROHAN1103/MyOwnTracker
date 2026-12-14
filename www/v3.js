db.archive=db.archive||[];
const root=document.documentElement,mq=matchMedia('(prefers-color-scheme: light)');
function theme(){const t=db.theme||'system',v=t==='system'?(mq.matches?'light':'dark'):t;root.dataset.theme=v;try{P&&Capacitor.Plugins.SystemBars?.setStyle({style:v==='light'?'LIGHT':'DARK'})?.catch(()=>{})}catch(e){}}
mq.addEventListener('change',theme);
document.body.insertAdjacentHTML('beforeend','<dialog id="pop"></dialog><dialog id="wheel"></dialog>');
$('#start').parentElement.insertAdjacentHTML('beforebegin','<label>Appearance<select id="theme"><option value="system">Follow phone</option><option value="light">Light</option><option value="dark">Dark</option></select></label><button data-x="archived">Archived items</button>');
const pop=h=>{$('#pop').innerHTML=h;if(!$('#pop').open)$('#pop').showModal()},F3=()=>$('#form').elements;
const two=n=>String(n).padStart(2,'0'),clock=m=>`${two(Math.floor(m/60)%24)}:${two(m%60)}`,length=m=>[Math.floor(m/60)?Math.floor(m/60)+'h':'',m%60?m%60+'m':''].join(' ').trim();

$('#form [name=time]').closest('.row').insertAdjacentHTML('beforebegin','<button type="button" id="timebtn" data-x="time"></button>');
$('#form [name=time]').closest('.row').style.display='none';
const timeText=()=>{const f=F3(),t=f.time.value,d=+f.dur.value;$('#timebtn').innerHTML=`<span>◷ Time</span><b>${t?t+(d?' → '+clock(mins(t)+d)+' · '+length(d):''):'None'}</b>`};
for(const [n,ic] of Object.entries({type:'◉',target:'◎',unit:'∑',repeat:'↻',times:'#',date:'▦',remind:'♪',cat:'▣',list:'≡',priority:'⚑',subs:'☑',notes:'✎'}))F3()[n].closest('label').dataset.ic=ic;
const open2=open;open=(...a)=>{open2(...a);timeText()};

let S=420,E=480;const cols=()=>[...document.querySelectorAll('.wheel')];
const wheelHead=()=>{$('#wh').textContent=`${clock(S)} → ${clock(E)} · ${length((E-S+1440)%1440)||'0m'}`};
const place=()=>[S/60|0,S%60,E/60|0,E%60].forEach((v,k)=>cols()[k].scrollTop=v*40);
function timeSheet(){const f=F3();S=mins(f.time.value||'07:00');E=(S+(+f.dur.value||60))%1440;const col=n=>`<div class="wheel">${Array.from({length:n},(_,k)=>`<div>${two(k)}</div>`).join('')}</div>`;
 $('#wheel').innerHTML=`<div class="row"><h3 class="grow">Time</h3><button data-x="timeclear">Clear</button><button class="on" data-x="timeok">✓</button></div><h2 id="wh" style="text-align:center"></h2><div class="row"><small class="grow" style="text-align:center">Start</small><small class="grow" style="text-align:center">End</small></div><div class="wheels">${col(24)}${col(60)}<span style="width:24px"></span>${col(24)}${col(60)}</div><div class="chips">${[15,30,45,60,90,180].map(m=>`<button data-x="dur" data-v="${m}">${length(m)}</button>`).join('')}</div>`;
 $('#wheel').showModal();place();wheelHead();
 cols().forEach(c=>c.onscroll=()=>{const [a,b,d,e]=cols().map(x=>Math.round(x.scrollTop/40));S=a*60+b;E=d*60+e;wheelHead()})}

function logSheet(i,d){pop(`<div class="row"><h2 class="grow">Log ${esc(i.title)}</h2><button data-x="close">✕</button></div><div class="row"><input id="amt" type="number" min="0" step="any" inputmode="decimal" value="${val(i,d)}" style="font-size:36px;width:100%"><b>${esc(i.unit)}</b></div><p><small>Target: ${i.target} ${esc(i.unit)} · ${fmt(d)}</small></p><div class="row">${[1,5,10].map(n=>`<button class="grow" data-x="plus" data-v="${n}">+${n}</button>`).join('')}</div><button class="on" style="text-align:center" data-x="log" data-id="${i.id}" data-d="${d}">✓ Log</button>`)}

document.addEventListener('click',e=>{const b=e.target.closest('[data-x],[data-a=set],[data-a=reset]');if(!b)return;e.stopPropagation();e.preventDefault();
 const {x,a,id,d,v}=b.dataset,i=db.items.find(z=>z.id===id),done_=()=>{$('#pop').close();save();render()};
 if(a==='set'||a==='reset'){if(d>today())return alert('That day has not arrived yet.');if(a==='set'){if(i.type==='measure')return logSheet(i,d)}else if(confirm('Reset this day to zero?')){i.log[d]=0;save();render()}return}
 if(x==='close')return $('#pop').close();
 if(x==='menu')return pop(`<h3>${esc(i.title)}</h3>${[['edit','✎ Edit'],['share','↗ Share'],['archive','▾ Archive'],['delete','✕ Delete']].map(([k,t])=>`<button data-x="${k}" data-id="${id}" class="${k==='delete'?'danger':''}">${t}</button>`).join('')}<button data-x="close">Cancel</button>`);
 if(x==='edit'){$('#pop').close();return open(i)}
 if(x==='share')return share('',`${i.title}: ${streak(i)} streak, ${val(i,today())} ${i.unit||''} today`);
 if(x==='archive'){db.archive.push(i);db.items=db.items.filter(z=>z!==i);return done_()}
 if(x==='delete'){if(!confirm('Delete this item and its history?'))return;db.items=db.items.filter(z=>z!==i);return done_()}
 if(x==='archived'){$('#set').close();return pop(`<h3>Archived</h3>${db.archive.map(z=>`<button data-x="restore" data-id="${z.id}">Restore ${esc(z.title)}</button>`).join('')||'<p>Nothing archived.</p>'}<button data-x="close">Close</button>`)}
 if(x==='restore'){const z=db.archive.find(q=>q.id===id);db.items.push(z);db.archive=db.archive.filter(q=>q!==z);return done_()}
 if(x==='plus'){$('#amt').value=+$('#amt').value+ +v;return}
 if(x==='log'){const n=+$('#amt').value;if(!(n>=0))return;i.log[d]=n;return done_()}
 if(x==='time')return timeSheet();
 if(x==='dur'){E=(S+ +v)%1440;place();return wheelHead()}
 if(x==='timeok'||x==='timeclear'){const f=F3(),on=x==='timeok';f.time.value=on?clock(S):'';f.dur.value=on?(E-S+1440)%1440||'':'';$('#wheel').close();timeText()}
 if(x==='tasks'){tab='Tasks';render()}},true);

plan=()=>{const l=db.items.filter(i=>due(i,sel)),now=new Date(),nm=now.getHours()*60+now.getMinutes();
 const nodes=[{time:db.wake,icon:'⏰',title:'Wake up',a:'wake'},...l.filter(i=>i.time),{time:db.sleep,icon:'🌙',title:'Wind down',a:'sleep'}].sort((a,b)=>a.time.localeCompare(b.time));
 let end=null,marked=sel!==today(),h='';const mark=()=>{marked=true;return `<div class="nowline">${clock(nm)}</div>`};
 for(const i of nodes){const s=mins(i.time),len=+i.dur||0;if(!marked&&nm<s)h+=mark();
  if(end!==null){const g=s-end;h+=`<div class="free"><small>${g<0?'Overlaps the item above':g?'◷ '+length(g)+' gap':''}</small>${g>=30?`<div class="row"><button data-a="new" data-t="${clock(end)}">+ Plan this slot</button><button data-x="tasks" aria-label="Open tasks">☑</button></div>`:''}</div>`}
  const k=sel+i.a;h+=`<div class="slot"><small><span>${i.time}</span>${len?`<span>${clock(s+len)}</span>`:''}</small><span class="pill" style="min-height:${56+Math.min(len,240)*.6}px">${esc(i.icon)}</span><div ${i.a?'':`data-a="edit" data-id="${i.id}"`}>${len?`<small>${i.time} – ${clock(s+len)} · ${length(len)}</small><br>`:''}<b>${esc(i.title)}</b></div>${i.a?`<button class="circ ${db.anchors[k]?'on':''}" data-a="anchor" data-v="${k}" aria-label="Done">${db.anchors[k]?'✓':''}</button>`:i.note?'<span></span>':tick(i,sel)}</div>`;end=Math.max(end??0,s+len)}
 if(!marked)h+=mark();const rest=l.filter(i=>!i.time);
 return `<div class="g" style="grid-template-columns:repeat(7,1fr)">${W.map((n,k)=>{const d=add(monday(sel),k);return `<button data-a="day" data-v="${d}" class="${d===sel?'on':''}">${fmt(d,{weekday:'short'})}<br><b>${date(d).getDate()}</b></button>`}).join('')}</div><div class="row"><h3 class="grow">${fmt(sel,{weekday:'short',day:'numeric',month:'short'})}</h3><input type="date" id="jump" value="${sel}"><button data-a="share">Share</button></div>${h}${rest.length?'<h3>Any time</h3>'+rest.map(i=>task(i,sel)).join(''):''}`};

const render2=render;render=()=>{db.archive=db.archive||[];theme();render2();
 document.querySelectorAll('.card').forEach(c=>{const id=c.querySelector('[data-id]').dataset.id,i=db.items.find(z=>z.id===id),info=c.querySelector('.grow small');info.textContent=info.textContent.replace(' ⋮','');
  if(i.type==='measure'){info.textContent+=` · ${val(i,today())}/${i.target} ${i.unit}`;const m=c.querySelector('[data-a=minus]'),p=c.querySelector('[data-a=plus]');if(m){m.dataset.a='reset';m.textContent='↻'}if(p)p.dataset.a='set';
   c.querySelectorAll('.g [data-a=set]').forEach(b=>b.style.setProperty('--f',Math.min(100,val(i,b.dataset.d)/i.target*100)+'%'))}
  c.querySelector('.row').insertAdjacentHTML('beforeend',`<button data-x="menu" data-id="${id}" aria-label="More options">⋮</button>`)})};
const change=document.onchange;document.onchange=e=>{if(e.target.id==='theme'){db.theme=e.target.value;theme();save();return}change(e)};
document.addEventListener('click',e=>{if(e.target.closest('[data-a=settings]'))$('#theme').value=db.theme||'system'});
render();
