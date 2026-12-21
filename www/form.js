// form.js: the add/edit dialog. The static markup lives in index.html; the block below reshapes it once at load,
// then open() fills it in for each use. Wizard steps (new habits) and the goal picker are driven from here too.
const form=$('#form'),dlg=$('#dlg'),sec=n=>form.querySelector(`section[data-s="${n}"]`);
const PICK={unit:['hr','min','km','pages','glasses','reps','kcal','words','games'],cat:['Health','Fitness','Study','Work','Nutrition','Social','Finances','Morning','Evening']};
let step=0,wizard=false,snap='';
function setLabelText(l,t){const n=[...l.childNodes].find(x=>x.nodeType===3);if(n)n.textContent=t}
const sync=()=>{const f=F();setLabelText(f.target.closest('label'),f.avoid.checked?'At most':'Target');$('#m').hidden=f.type.value!=='measure';$('#wd').hidden=f.repeat.value!=='days';$('#pw').hidden=f.repeat.value!=='week'};
const chips=()=>document.querySelectorAll('.chips[data-for]').forEach(c=>{const k=c.dataset.for;c.innerHTML=PICK[k].map(v=>`<button type="button" data-k="${k}" data-v="${v}" class="${F()[k].value===v?'sel':''}">${v}</button>`).join('')});
const shot=()=>JSON.stringify([...new FormData(form)]);

// ---- one-time reshaping of the static markup ----
$('#form [name=time]').closest('.row').insertAdjacentHTML('beforebegin','<button type="button" id="timebtn" data-x="time"></button>');
$('#form [name=time]').closest('.row').style.display='none';
for(const [n,ic] of Object.entries({type:'◉',target:'◎',unit:'∑',repeat:'↻',times:'#',date:'▦',remind:'♪',cat:'▣',list:'≡',priority:'⚑',subs:'☑',notes:'✎'}))F()[n].closest('label').dataset.ic=ic;
const dateLab=F().date.closest('label'),notesLab=F().notes.closest('label'),subsLab=F().subs.closest('label'),catChips=form.querySelector('[data-for=cat]'),catLab=F().cat.closest('label'),remindLab=F().remind.closest('label');
dateLab.classList.add('datelab');notesLab.classList.add('noteslab');F().notes.insertAdjacentHTML('beforebegin','<button type="button" data-q="expand" aria-label="Expand notes" style="margin-left:auto">⤢</button>');F().notes.rows=3;
// yes/no choices are switches: the words on the left, the switch on the right
const asSwitch=x=>{const l=x.closest('label'),words=l.textContent.trim(),sp=document.createElement('span');sp.textContent=words;l.textContent='';l.className='swrow';l.append(sp,x);x.classList.add('tg');return l};
const noteLab=asSwitch(F().note),avoidLab=asSwitch(F().avoid);asSwitch(F().recurfrom);
F().notes.placeholder='Write a note';
subsLab.style.display='none';subsLab.insertAdjacentHTML('afterend','<div class="sublist"></div>');
const what=[['task','Task','Track it and tick it off here'],['note','Note','Just logging what you did'],['list','Task in my list','Also add it to your task list']];
sec(2).insertAdjacentHTML('afterend',`<div id="what"><small>What is this?</small>${what.map(([v,t,s])=>`<label><input type="radio" name="what" value="${v}"><span><b>${t}</b><br><small>${s}</small></span></label>`).join('')}</div>`);
F().title.closest('label').firstChild.textContent='';F().title.placeholder='Name';
dateLab.firstChild.textContent='Date';remindLab.firstChild.textContent='Reminder';
sec(0).parentElement.insertAdjacentHTML('afterbegin',`<button type="button" id="backbtn" class="icon" data-nav aria-label="Back">${svg('arrow_back')}</button>`);
// Footer: Cancel (soft red) and Save / Continue (green), with Delete underneath when editing.
$('#ok').className='btn-save grow';$('#ok').innerHTML=svg('check')+'Save';
$('[data-w=next]').className='btn-save grow';$('[data-w=next]').innerHTML='Continue'+svg('chevron_right');
$('[data-a=close]',form).className='btn-cancel';$('[data-a=close]',form).innerHTML=svg('close')+'Cancel';
$('#del').className='btn-delete';$('#del').innerHTML=svg('delete')+'Delete';
$('#m').insertAdjacentHTML('afterend','<div id="goal"></div>');
catLab.firstChild.textContent='Custom';F().cat.placeholder='Type your own category';
sec(2).insertAdjacentHTML('afterend','<div id="extras"></div>');$('#extras').append($('.sublist'),notesLab);
const TILE={date:['event','#57c278'],time:['schedule','#57c278'],remind:['notifications_active','#57c278'],repeat:['repeat','#4aa3f0'],recur:['repeat','#4aa3f0'],list:['layers','#2fb6a8'],priority:['outlined_flag','#9B9B9B'],type:['track_changes','#9B9B9B'],target:['track_changes','#9B9B9B'],unit:['straighten','#9B9B9B'],notes:['notes','#57c278']};
const tile=(n,c)=>`<span class="tile8" style="--t:${c}">${svg(n)}</span>`;
for(const [n,[ic,c]] of Object.entries(TILE))if(n!=='time')F()[n].closest('label').insertAdjacentHTML('afterbegin',tile(ic,c));
const timeText=()=>{const f=F(),t=f.time.value,d=+f.dur.value;$('#timebtn').innerHTML=`${tile(...TILE.time)}<span>◷ Time</span><b>${t?t+(d?' → '+clock(mins(t)+d)+' · '+length(d):''):'None'}</b>`};
const flagTile=()=>{const v=+F().priority.value||0,t=F().priority.closest('label').querySelector('.tile8');t.style.setProperty('--t',FL[v]);t.innerHTML=svg(v?'flag':'outlined_flag')};
const rep=F().repeat.closest('label'),listRow=()=>F().list.closest('.row'),recurLab=F().recur.closest('label'),fromLab=F().recurfrom.closest('label');
const recurSync=()=>{fromLab.hidden=!F().recur.value};

// ---- sub-tasks ----
// One step per line in the hidden "subs" field. Rows can be edited in place, moved up and removed; pasting several lines adds several steps.
let subEdit=-1;
const subs=()=>F().subs.value.split('\n').filter(Boolean),setSubs=l=>{F().subs.value=l.join('\n')};
const subRow=(s,k)=>k===subEdit
 ?`<div class="subrow editing"><i></i><input id="editsub" value="${esc(s)}" enterkeyhint="done" autocomplete="off"><button type="button" class="btn-save icon sm" data-q="subsave" aria-label="Save">${svg('check')}</button></div>`
 :`<div class="subrow"><i></i><button type="button" class="subtext" data-q="editsub" data-v="${k}" aria-label="Edit: ${esc(s)}">${esc(s)}</button>${k?`<button type="button" class="icon sm ghost" data-q="subup" data-v="${k}" aria-label="Move up">${svg('arrow_up')}</button>`:''}<button type="button" class="icon sm ghost" data-q="unsub" data-v="${k}" aria-label="Remove sub-task">${svg('close')}</button></div>`;
function subList(){const l=subs();
 $('.sublist').innerHTML=`<div class="subhead"><span class="tile8" style="--t:#57c278">${svg('checklist')}</span><b>Sub-tasks</b>${l.length?`<span class="count">${l.length}</span>`:''}</div>`+
  (l.length?`<div class="subs">${l.map(subRow).join('')}</div>`:'<p class="subhint">Break it into small steps. Paste a list to add several at once.</p>')+
  `<div class="subadd"><input id="newsub" placeholder="Add a sub-task" enterkeyhint="done" autocomplete="off"><button type="button" class="btn-save icon sm" data-q="sub" aria-label="Add sub-task">${svg('add')}</button></div>`}
// Adds the typed step, or every non-empty line of pasted text (a text input strips line breaks, so paste passes the raw text).
function addSub(raw){const lines=(raw??$('#newsub').value).split(/\r?\n/).map(x=>x.trim()).filter(Boolean);if(!lines.length)return;setSubs([...subs(),...lines]);subList();$('#newsub').focus()}
function commitSub(){if(subEdit<0)return;const v=$('#editsub')?.value.trim(),k=subEdit,l=subs();subEdit=-1;if(v)l[k]=v;else l.splice(k,1);setSubs(l);subList()}
function moveSub(k){commitSub();const l=subs();if(k>0&&k<l.length){[l[k-1],l[k]]=[l[k],l[k-1]];setSubs(l);subList()}}

// ---- open / slot / submit ----
function open(i,time,day){editing=i;subEdit=-1;const f=F();form.reset();const habitForm=i?i.repeat!=='once':tab==='Habits';
 $('#wd').innerHTML=W.map((_,n)=>`<span><input type="checkbox" name="wd" value="${n}" ${i?.days?.includes(n)?'checked':''}>${fmt(add('2024-01-01',n),{weekday:'short'})} </span>`).join('');
 const v=i||{icon:'⭐',color:'#8f8cff',type:'check',repeat:tab==='Habits'?'daily':'once',target:1,times:5,date:day||[habitForm?today():sel,db.start].sort()[1],time:time||'',remind:i?'':db.remindDefault};
 for(const k of ['title','icon','color','type','target','unit','repeat','times','date','time','cat','dur','remind','list','priority','notes','multi','recur'])f[k].value=v[k]??'';
 f.title.placeholder='Name';f.notes.placeholder='Write a note';f.subs.value=(i?.subs||[]).join('\n');$('#del').hidden=!i;sync();dlg.showModal();
 f.note.checked=!!i?.note;f.avoid.checked=!!i?.avoid;avoidLab.hidden=!habitForm;sync();noteLab.hidden=!(i&&(i.note||i.slot));   // only offered when editing a plan note or slot, so it can be switched back to a task
 f.recurfrom.checked=i?.recurFrom==='completion';
 if(!i)f.icon.value='i:star';$('#ft').textContent=(i?'Edit ':'New ')+(i?(i.repeat==='once'?'task':'habit'):habitForm?'habit':'task');
 dlg.className=habitForm?'full':'task';habitForm?sec(1).append(dateLab):sec(2).insertBefore(dateLab,$('#timebtn'));
 f.type.closest('label').style.display=habitForm?'none':'';subList();
 f.multi.value=i?.multi||'';
 habitForm?sec(1).append(catChips,catLab):(sec(2).insertBefore(catChips,listRow()),sec(2).insertBefore(catLab,listRow()));
 $('#what').classList.remove('off');wizard=habitForm&&!i;step=0;steps();chips();
 habitForm?sec(1).insertBefore(rep,$('#wd')):sec(2).insertBefore(rep,listRow());
 // Tasks repeat through the "Repeat" select below; habits use the goal wizard instead.
 // New habits go through the wizard. Editing one shows everything on a single page, with the goal picker in place of the Repeat select.
 const editHabit=habitForm&&!!i;dlg.classList.toggle('hedit',editHabit);rep.style.display=habitForm&&!editHabit?'':'none';recurLab.style.display=fromLab.style.display=habitForm?'none':'';
 if(!habitForm){sec(2).insertBefore(recurLab,listRow());sec(2).insertBefore(fromLab,listRow())}
 recurSync();if(editHabit){goal();$('#pw').hidden=true}
 if(!i)f.color.value=COLORS[1+db.items.length%7];
 timeText();preview();flagTile();enhance();setTimeout(()=>snap=shot())}
function slot(time){open(null,time||'',null);const f=F();dlg.className='planslot';$('#ft').textContent='Plan this slot';f.date.value=sel;f.time.value=time||clock((new Date().getHours()+1)*60);f.dur.value=60;f.repeat.value='once';f.what.value='task';f.title.placeholder='What are you working on?';sync();timeText();enhance()}
// Choosing "Note" in Plan this slot shows the notes box right there.
$('#what').addEventListener('change',()=>{const n=F().what.value==='note';dlg.classList.toggle('notemode',n);F().title.placeholder=n?'What did you do?':'What are you working on?';F().notes.placeholder=n?'Write your note here':'Write a note'});
form.onsubmit=e=>{const f=F(),o={};for(const k of ['title','icon','color','type','unit','repeat','date','time','cat','dur','remind','list','priority','notes','multi','recur'])o[k]=f[k].value.trim();o.note=f.note.checked;o.avoid=f.avoid.checked&&o.repeat!=='once';o.recurFrom=f.recurfrom.checked&&o.recur?'completion':'';if(o.repeat!=='once'){o.recur='';o.recurFrom=''}o.target=+f.target.value||1;o.times=+f.times.value||1;o.days=[...document.querySelectorAll('[name=wd]:checked')].map(x=>+x.value);o.subs=f.subs.value.split('\n').map(s=>s.trim()).filter(Boolean);
 if(!o.title||(o.repeat==='days'&&!o.days.length)){e.preventDefault();return alert('Add a name and at least one weekday if selected.')}
 let saved=editing;
 if(editing)Object.assign(editing,o);else{const it={id:uid(),log:{},sd:{},...o};db.items.push(it);saved=it;
  if(dlg.classList.contains('planslot')){const w=f.what.value;it.slot=w!=='list';it.note=w==='note'}}
 save();render();
 if(saved&&o.notes)toast('Note saved',{label:'View',ms:5000,fn:()=>noteSheet(saved)})};
form.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.id==='newsub'){e.preventDefault();addSub()}
 if(e.target.id==='editsub'){if(e.key==='Enter'){e.preventDefault();commitSub()}else if(e.key==='Escape'){e.preventDefault();e.stopPropagation();subEdit=-1;subList()}}});
form.addEventListener('focusout',e=>{if(e.target.id==='editsub'&&!e.relatedTarget?.closest?.('.sublist'))commitSub()});
form.addEventListener('paste',e=>{if(e.target.id!=='newsub')return;const t=e.clipboardData?.getData('text')||'';if(!/\n/.test(t.trim()))return;e.preventDefault();addSub(t)});

// ---- wizard (new habits): name -> how to track -> when ----
const mode=()=>{const f=F();return f.repeat.value==='week'?'week':f.repeat.value==='days'?'days':f.multi.value?'multi':'daily'};
function goal(){const f=F(),m=mode(),meas=f.type.value==='measure',av=f.avoid.checked,key=m==='week'?'times':'target';
 $('#goal').innerHTML=`<div class="seg">${[['check','Yes / No'],['measure','Measurable']].map(([v,t])=>`<button type="button" data-t7="${v}" class="${f.type.value===v?'sel':''}">${t}</button>`).join('')}</div>`+
  `<p>Repeat goal</p><div class="goals">${[['daily',meas||av?'Every day':'Once a day'],...meas?[['days','Selected days']]:av?[]:[['multi','Multiple per day']],['week',av?'Clean days a week':'Weekly goal'],...meas?[]:[['days','Selected days']]].map(([v,t])=>`<button type="button" data-g="${v}" class="${v===m?'sel':''}">${t}</button>`).join('')}</div><p><small>${(av?{daily:meas?'Stay at or under your limit every day.':'Stay clear of it every day.',multi:'',week:'Stay clear of it on a set number of days each week.',days:'Pick the weekdays it counts on.'}:{daily:'Do it once every day.',multi:'Complete it several times each day, such as 8 glasses of water.',week:'Reach it on a set number of days each week.',days:'Pick the weekdays it repeats on.'})[m]}</small></p>`+
  (m==='multi'||m==='week'?`<div class="step"><button type="button" data-g="-">−</button><b>${f[key].value}<small>/${m==='week'?'week':'day'}</small></b><button type="button" data-g="+">+</button></div>`:'');
 const w=$('#wd');w.querySelector('.presets')?.remove();
 if(m==='days')w.insertAdjacentHTML('beforeend',`<div class="presets">${[['Weekdays','01234'],['Weekend','56'],['All','0123456']].map(([t,v])=>`<button type="button" class="grow" data-days="${v}">${t}</button>`).join('')}</div>`)}
function steps(){form.querySelectorAll('.off').forEach(x=>x.classList.remove('off'));dlg.classList.toggle('wiz',wizard);$('#bar').hidden=!wizard;
 $('#ok').hidden=wizard&&step<2;$('[data-w=next]').hidden=!wizard||step===2;$('[data-w=back]').hidden=true;if(!wizard)return;
 $('#bar').style.setProperty('--p',(step+1)/3*100+'%');$('#ft').textContent=['Name your habit','How do you track it?','When should it happen?'][step];if(step===1)goal();
 const page=[[F().title.closest('label'),$('#iconbtn')],[avoidLab,$('#m'),$('#goal'),$('#wd'),catChips,catLab],[dateLab,$('#timebtn'),remindLab]][step];
 form.querySelectorAll('section').forEach(s=>{[...s.children].forEach(c=>c.classList.toggle('off',!page.includes(c)));s.classList.toggle('off',![...s.children].some(c=>page.includes(c)))});
 $('#what').classList.add('off');dlg.scrollTop=0}
form.addEventListener('click',e=>{const b=e.target.closest('[data-k],[data-w]');if(!b)return;const f=F();
 if(b.dataset.k){f[b.dataset.k].value=b.dataset.v;chips()}else{if(b.dataset.w==='next'&&!f.title.value.trim())return alert('Give it a name first.');step+=b.dataset.w==='next'?1:-1;steps()}});
form.addEventListener('click',e=>{const g=e.target.closest('[data-g]')?.dataset.g;if(!g)return;const f=F();
 if(g==='-'||g==='+'){const m=mode(),k=m==='week'?f.times:f.target;k.value=Math.max(m==='multi'?2:1,Math.min(m==='week'?7:50,+k.value+(g==='+'?1:-1)))}
 else{f.multi.value=g==='multi'?'1':'';f.repeat.value=g==='week'?'week':g==='days'?'days':'daily';if(f.type.value==='check')f.target.value=g==='multi'?2:1;$('#m').hidden=f.type.value!=='measure';$('#wd').hidden=g!=='days';$('#pw').hidden=true}goal()});
form.addEventListener('click',e=>{const t=e.target.closest('[data-t7]'),p=e.target.closest('[data-days]'),f=F();
 if(t){f.type.value=t.dataset.t7;f.multi.value='';f.target.value=1;if(f.repeat.value!=='days'&&f.repeat.value!=='week')f.repeat.value='daily';$('#m').hidden=f.type.value!=='measure';steps()}
 if(p)document.querySelectorAll('[name=wd]').forEach(x=>x.checked=p.dataset.days.includes(x.value))});
form.addEventListener('change',e=>{if(e.target.name==='priority')flagTile();if(e.target.name==='recur')recurSync()});
