const toast=m=>{document.querySelector('.toast')?.remove();const t=document.createElement('div');t.className='toast';t.textContent=m;([...document.querySelectorAll('dialog[open]')].pop()||document.body).append(t);setTimeout(()=>t.remove(),2500)};
window.alert=toast;let asked='',when=0;
window.confirm=m=>{if(m===asked&&Date.now()-when<8000){asked='';return true}asked=m;when=Date.now();toast(/Discard/.test(m)?'Go back again to discard':/Replace/.test(m)?'Choose the file again to replace your data':'Tap again to confirm');return false};
$('#restore').addEventListener('change',e=>setTimeout(()=>e.target.value='',500));
document.body.insertAdjacentHTML('beforeend','<dialog id="opt"></dialog>');
const dlg=$('#dlg'),form=$('#form'),FLAG=['','#60a5fa','#fbbf24','#f87171'];
let ctl=null,month='';
const label=c=>c.tagName==='SELECT'?(c.selectedOptions[0]?.text||'Select')+' ›':c.dataset.kind==='date'?(c.value?fmt(c.value,{day:'numeric',month:'short',year:'numeric'}):'Set date'):c.value||'Set time';
function enhance(){document.querySelectorAll('select,input[type=date],input[type=time]:not([name=time])').forEach(c=>{if(c.tagName!=='SELECT'){c.dataset.kind=c.type;c.type='hidden'}c.hidden=true;c.style.display='none';if(!c.nextElementSibling?.classList.contains('pick'))c.insertAdjacentHTML('afterend','<button type="button" class="pick" data-q="open"></button>')});
 document.querySelectorAll('.pick').forEach(b=>b.textContent=label(b.previousElementSibling))}
const head=t=>`<div class="row"><h3 class="grow">${t}</h3><button data-q="close">✕</button></div>`;
function calendar(){const first=month+'-01',start=monday(first);$('#opt').innerHTML=head(fmt(first,{month:'long',year:'numeric'}))+`<div class="row"><button class="grow" data-q="mon" data-v="-1">‹</button><button class="grow" data-q="set" data-v="${today()}">Today</button><button class="grow" data-q="mon" data-v="1">›</button></div><div class="cal">${W.map((_,k)=>`<small>${fmt(add(start,k),{weekday:'narrow'})}</small>`).join('')}${Array.from({length:42},(_,k)=>{const d=add(start,k);return d.slice(0,7)===month?`<button data-q="set" data-v="${d}" class="${d===ctl.value?'on':''}">${date(d).getDate()}</button>`:'<span></span>'}).join('')}</div>`}
function choose(c){ctl=c;const o=$('#opt');
 if(c.tagName==='SELECT'){let l=[...c.options];if(c.name==='priority')l.reverse();o.innerHTML=head('Choose')+l.map(x=>`<button class="o ${x.value===c.value?'sel':''}" data-q="set" data-v="${x.value}">${c.name==='priority'?`<span style="color:${FLAG[x.value]||'inherit'}">⚑</span>`:''}<span class="grow">${x.text}</span>${x.value===c.value?'✓':''}</button>`).join('')}
 else if(c.dataset.kind==='date'){month=(c.value||today()).slice(0,7);calendar()}
 else{const col=n=>`<div class="wheel">${Array.from({length:n},(_,k)=>`<div>${two(k)}</div>`).join('')}</div>`;o.innerHTML=head('Time')+`<div class="wheels">${col(24)}${col(60)}</div><button class="on" style="width:100%" data-q="time">✓ Done</button>`}
 o.showModal();if(c.dataset.kind==='time')o.querySelectorAll('.wheel').forEach((w,k)=>w.scrollTop=40*+(c.value||'07:00').split(':')[k])}
const pickSet=v=>{ctl.value=v;$('#opt').close();ctl.dispatchEvent(new Event('change',{bubbles:true}));enhance()};

const sec=n=>form.querySelector(`section[data-s="${n}"]`),dateLab=F3().date.closest('label'),notesLab=F3().notes.closest('label'),subsLab=F3().subs.closest('label');
dateLab.classList.add('datelab');notesLab.classList.add('noteslab');F3().notes.insertAdjacentHTML('beforebegin','<button type="button" data-q="expand" aria-label="Expand notes" style="margin-left:auto">⤢</button>');F3().notes.rows=3;
subsLab.style.display='none';subsLab.insertAdjacentHTML('afterend','<div class="sublist"></div>');
const what=[['task','Task','Track it and tick it off here'],['note','Note','Just logging what you did'],['list','Task in my list','Also add it to your task list']];
sec(2).insertAdjacentHTML('afterend',`<div id="what"><small>What is this?</small>${what.map(([v,t,s])=>`<label><input type="radio" name="what" value="${v}"><span><b>${t}</b><br><small>${s}</small></span></label>`).join('')}</div>`);
const subs=()=>F3().subs.value.split('\n').filter(Boolean);
function subList(){$('.sublist').innerHTML=`<b>☑ Sub-tasks</b>${subs().map((s,k)=>`<div class="subrow"><i></i><span>${esc(s)}</span><button type="button" data-q="unsub" data-v="${k}" aria-label="Remove">✕</button></div>`).join('')}<div class="subrow"><input id="newsub" placeholder="Add sub-task" style="flex:1;min-width:0"><button type="button" data-q="sub">+</button></div>`}
function addSub(){const v=$('#newsub').value.trim();if(!v)return;F3().subs.value=[...subs(),v].join('\n');subList();$('#newsub').focus()}
form.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.id==='newsub'){e.preventDefault();addSub()}});

const open4=open;open=(i,time,day)=>{open4(i,time,day);const habit=i?i.repeat!=='once':tab==='Habits';
 dlg.className=habit?'full':'task';habit?sec(1).append(dateLab):sec(2).insertBefore(dateLab,$('#timebtn'));
 F3().type.closest('label').style.display=habit&&!i?'none':'';subList();enhance()};
function slot(time){open(null,time||'',null);const f=F3();dlg.className='planslot';$('#ft').textContent='Plan this slot';f.date.value=sel;f.time.value=time||clock((new Date().getHours()+1)*60);f.dur.value=60;f.repeat.value='once';f.what.value='task';f.title.placeholder='What are you working on?';sync();timeText();enhance()}
form.addEventListener('submit',e=>{if(e.defaultPrevented||!dlg.classList.contains('planslot'))return;const it=db.items[db.items.length-1],w=F3().what.value;it.slot=w!=='list';it.note=w==='note';save();render()});
const list2=list;list=()=>{const all=db.items;db.items=all.filter(i=>!i.slot&&!i.note);const h=list2();db.items=all;return h};

document.addEventListener('click',e=>{
 if(e.target.closest('#add')&&tab==='Habits'){e.stopPropagation();return pop(`<h2>New habit</h2><button data-q="kind" data-v="check">✓ Yes / No<br><small>Tick it off each day</small></button><button data-q="kind" data-v="measure">▥ Measurable<br><small>Track numbers, pages or time</small></button><button data-x="close">Cancel</button>`)}
 if(tab==='Plan'&&e.target.closest('#add,[data-a=new]')){e.stopPropagation();return slot(e.target.closest('[data-t]')?.dataset.t)}
 const b=e.target.closest('[data-q]');if(!b)return;e.stopPropagation();e.preventDefault();const {q:a,v}=b.dataset;
 if(a==='open')choose(b.previousElementSibling);else if(a==='close')$('#opt').close();else if(a==='set')pickSet(v);
 else if(a==='mon'){const d=date(month+'-01');d.setMonth(d.getMonth()+ +v);month=iso(d).slice(0,7);calendar()}
 else if(a==='time'){const [h,m]=[...$('#opt').querySelectorAll('.wheel')].map(w=>Math.round(w.scrollTop/40));pickSet(two(h)+':'+two(m))}
 else if(a==='kind'){$('#pop').close();open(null);F3().type.value=v;sync()}
 else if(a==='sub')addSub();else if(a==='unsub'){F3().subs.value=subs().filter((_,k)=>k!=v).join('\n');subList()}
 else if(a==='expand')b.textContent=dlg.classList.toggle('expand')?'⤡':'⤢'},true);

const TABS=['Measure','Tick','Weekly'];let x0=null,y0=0;
$('#main').addEventListener('pointerdown',e=>{x0=e.clientX;y0=e.clientY});
$('#main').addEventListener('pointerup',e=>{if(x0===null||tab!=='Habits'||e.target.closest('.hm'))return;const dx=e.clientX-x0,dy=e.clientY-y0;x0=null;if(Math.abs(dx)<60||Math.abs(dx)<2*Math.abs(dy))return;const n=TABS.indexOf(sub)+(dx<0?1:-1);if(TABS[n]){sub=TABS[n];render()}});
const render4=render;render=()=>{render4();enhance()};render();
F3().title.closest('label').firstChild.textContent='';F3().title.placeholder='Name';
dateLab.firstChild.textContent='Date';F3().remind.closest('label').firstChild.textContent='Reminder';
