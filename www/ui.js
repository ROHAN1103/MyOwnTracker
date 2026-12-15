const PICK={icon:['⭐','📘','🏋️','🏃','🥗','💧','📚','💡','💪','🎵','🧘','😴','💻','🗣️','♟️','❤️'],
color:['#f87171','#fb923c','#60a5fa','#a78bfa','#d8a0ff','#6ee7a0','#5eead4','#f9a8d4'],
unit:['hr','min','km','pages','glasses','reps','kcal','words','games'],
cat:['Health','Fitness','Study','Work','Nutrition','Social','Finances','Morning','Evening']};
let step=0,wizard=false,last='';
const flag=i=>i.priority?`<span style="color:${['#60a5fa','#fbbf24','#f87171'][i.priority-1]}">⚑</span>`:'';
const chips=()=>document.querySelectorAll('.chips[data-for]').forEach(c=>{const k=c.dataset.for;c.innerHTML=PICK[k].map(v=>`<button type="button" data-k="${k}" data-v="${v}" class="${F()[k].value===v?'sel':''}" ${k==='color'?`style="background:${v}" aria-label="${v}"`:''}>${k==='color'?'':v}</button>`).join('')});
function steps(){document.querySelectorAll('[data-s]').forEach(s=>s.hidden=wizard&&+s.dataset.s!==step);$('#bar').hidden=!wizard;$('#bar').style.setProperty('--p',(step+1)/3*100+'%');
 $('[data-w=back]').hidden=!wizard||!step;$('[data-w=next]').hidden=!wizard||step===2;$('#ok').hidden=wizard&&step<2}
const baseOpen=open;open=(i,time,day)=>{baseOpen(i,time,day);const f=F();for(const k of ['dur','remind','priority','list','notes'])f[k].value=i?.[k]??'';f.note.checked=!!i?.note;
 wizard=!i&&tab==='Habits';step=0;steps();chips()};
$('#form').addEventListener('click',e=>{const b=e.target.closest('[data-k],[data-w]');if(!b)return;const f=F();
 if(b.dataset.k){f[b.dataset.k].value=b.dataset.v;chips()}else{if(b.dataset.w==='next'&&!f.title.value.trim())return alert('Give it a name first.');step+=b.dataset.w==='next'?1:-1;steps()}});
task=(i,d)=>{const s=i.subs||[],n=s.filter(x=>i.sd[d+'|'+x]).length;
 return `<div class="row" style="margin-top:10px">${i.note?'<span class="circ">📝</span>':tick(i,d)}<span class="grow" data-a="edit" data-id="${i.id}">${esc(i.title)} ${flag(i)}<br><small>${[i.time,view==='All tasks'?fmt(d):'',i.notes?'🗒':''].filter(Boolean).join(' · ')}</small></span><small>${s.length?n+'/'+s.length:''} ›</small></div>`+s.map((x,k)=>`<label class="row" style="margin:8px 0 0 44px"><input type="checkbox" data-a="box" data-n="${k}" ${at(i,d)} ${i.sd[d+'|'+x]?'checked':''}>${esc(x)}</label>`).join('')};
const group=(name,l,d)=>l.length?`<details open><summary><small>${esc(name)} ${l.length}</small></summary>${l.map(i=>task(i,d||i.date)).join('')}</details>`:'';
list=()=>{const all=db.items.filter(i=>(i.repeat==='once'||view==='Timeline')&&i.title.toLowerCase().includes(q.toLowerCase()));
 if(view==='All tasks'){const open_=all.filter(i=>!done(i,i.date));return ['High','Medium','Low','No'].map((n,k)=>group(n+' priority',open_.filter(i=>(+i.priority||0)===3-k))).join('')+group('Completed',all.filter(i=>done(i,i.date)))||'<p>No tasks yet. Tap + to add one.</p>'}
 const t=today(),days=[...new Set([0,1,2,3,4,5,6].map(n=>add(t,n)).concat(all.filter(i=>i.repeat==='once').map(i=>i.date)))].sort();
 return days.map(d=>{const l=all.filter(i=>due(i,d)),o=l.filter(i=>!done(i,d)),x=l.filter(i=>done(i,d)),names=[...new Set(o.map(i=>i.list||'My Tasks'))];
  return `<div class="rail ${d===t?'today':''}"><div class="row"><h3 class="grow">${fmt(d,{day:'numeric',month:'short',weekday:'short'})} ${d===t?'<small>TODAY</small>':''}</h3><small>${x.length}/${l.length}</small><button data-a="move" data-v="${d}" aria-label="Move unfinished tasks to next day">↷</button></div><div class="glass">${names.map(n=>group(n,o.filter(i=>(i.list||'My Tasks')===n),d)).join('')}${x.length?`<details><summary><small>Completed ${x.length}</small></summary>${x.map(i=>task(i,d)).join('')}</details>`:''}<p><button data-a="new" data-v="${d}">+ Add task</button></p></div></div>`}).join('')};
const ICON={Habits:'<circle cx="12" cy="12" r="9"/><path d="M8 12l3 3 5-6"/>',Plan:'<path d="M5 5h14M5 12h14M5 19h14"/>',Tasks:'<path d="M3 6l2 2 3-4M3 16l2 2 3-4M12 7h9M12 17h9"/>'};
const baseRender=render;render=()=>{baseRender();document.querySelectorAll('nav button').forEach(b=>b.innerHTML=`<svg viewBox="0 0 24 24">${ICON[b.dataset.v]}</svg> ${b.dataset.v===tab?tab:''}`);
 if(tab==='Plan')document.querySelectorAll('.node').forEach(n=>{const i=db.items.find(x=>x.id===n.querySelector('[data-id]')?.dataset.id);n.classList.add('glass');if(i?.dur)n.querySelector('b').insertAdjacentHTML('beforeend',`<br><small>${i.dur} min ${flag(i)}</small>`)});
 const key=tab+sub+view+sel,m=$('#main');if(key!==last){m.classList.remove('enter');void m.offsetWidth;m.classList.add('enter');last=key}};
const N=P?.LocalNotifications;
async function remind(){if(!N)return;const want=[];for(let n=0;n<15;n++){const d=add(today(),n);for(const i of db.items){if(!i.time||!i.remind&&i.remind!=='0'||i.remind===''||!due(i,d)||done(i,d))continue;const at=new Date(new Date(d+'T'+i.time)-i.remind*6e4);if(at>new Date())want.push({title:i.title,body:'Planned for '+i.time,schedule:{at,allowWhileIdle:true}})}}
 try{const p=await N.getPending();if(p.notifications.length)await N.cancel(p);if(!want.length)return;if((await N.requestPermissions()).display!=='granted')return;
  await N.schedule({notifications:want.sort((a,b)=>a.schedule.at-b.schedule.at).slice(0,60).map((x,k)=>({...x,id:k+1}))})}catch(e){alert('Reminders could not be scheduled.')}}
const baseSave=save;let queue=Promise.resolve();save=async()=>{await baseSave();queue=queue.then(remind)};
render();setTimeout(()=>{queue=queue.then(remind)},1000);
