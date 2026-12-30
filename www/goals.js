// goals.js: the Goals tab. A goal runs over days, months, quarters or years and can have steps on the way, each with an optional date.
// The data and the step rules live in core.js (cleanGoal, goalStats, goalMarks, goalAddStep ...); this file draws them and handles the taps.
document.body.insertAdjacentHTML('beforeend','<dialog id="goalpg" aria-label="Goal"></dialog>');
if(typeof ICON!=='undefined')ICON.Goals='<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>';
const GS={id:'',tab:'Active',e:null},GICONS=['🎯','🏆','🎓','💼','📚','💪','🏃','💰','🏠','✈️','🧠','🌱'],GDEFAULT={d:30,m:3,q:1,y:1};
const goalById=id=>db.goals.find(g=>g.id===id),goalFrame=f=>GOAL_FRAMES.find(x=>x[0]===f);
const frameText=g=>{const w=goalFrame(g.frame)[1].toLowerCase().replace(/s$/,'');return g.n+' '+w+(g.n>1?'s':'')};
const daysText=n=>Math.abs(n)+' day'+(Math.abs(n)===1?'':'s');
function stateText(g,s){return s.state==='done'?'Done '+fmt(g.done):s.state==='upcoming'?'Starts '+fmt(g.start):s.state==='overdue'?daysText(s.left)+' past the end':s.left===0?'Ends today':daysText(s.left)+' left'}
// The vertical timeline: start, the steps in order, a "Today" marker where today falls among them, and the end.
function goalNodes(g,t=today()){const out=[{k:'start',date:g.start}],act=goalStats(g,t).state==='active';let placed=!act;
 for(const st of g.steps){if(!placed&&(!st.due||st.due>t)){out.push({k:'today',date:t});placed=true}out.push({k:'step',step:st})}
 if(!placed)out.push({k:'today',date:t});out.push({k:'end',date:g.end});return out}
const gbar=(g,s)=>{const p=s.steps?s.pct:s.timePct;return `<div class="gbar" aria-hidden="true"><span style="width:${p}%"></span>${s.state==='active'?`<i style="left:${s.timePct}%"></i>`:''}</div>`};
function gcard({g,s}){const nx=g.steps.find(x=>!x.done);
 return `<div class="card gcard" style="--c:${g.color}!important" data-gx="open" data-id="${g.id}" role="button" tabindex="0"><div class="row"><span class="ico">${glyph(g.icon)}</span><div class="grow"><b>${esc(g.title)}</b><br><small>${frameText(g)} · ${fmt(g.start)} to ${fmt(g.end)}</small></div></div>${gbar(g,s)}<div class="row"><small class="grow">${s.steps?`${s.stepsDone} of ${s.steps} steps`:`${s.timePct}% of the time used`}</small><small>${stateText(g,s)}</small></div>${nx&&!g.done?`<small class="gnext">Next: ${esc(nx.title)}${nx.due?' · '+fmt(nx.due):''}</small>`:''}</div>`}
function goalsView(){const t=today(),all=db.goals.map(g=>({g,s:goalStats(g,t)})),act=all.filter(x=>x.s.state!=='done').sort((a,b)=>a.g.end<b.g.end?-1:1),dn=all.filter(x=>x.s.state==='done').sort((a,b)=>a.g.done<b.g.done?1:-1),l=GS.tab==='Done'?dn:act;
 return `<div class="row tabs" role="tablist">${[['Active',act.length],['Done',dn.length]].map(([n,c])=>`<button data-gx="tab" data-v="${n}" role="tab" aria-selected="${n===GS.tab}" class="${n===GS.tab?'sel':''}">${n} <small>${c}</small></button>`).join('')}</div>`+
 (l.length?l.map(gcard).join(''):GS.tab==='Done'?'<div class="empty"><h3>Nothing finished yet</h3><p>Goals you complete are kept here.</p></div>':`<div class="empty"><h3>No goals yet</h3><p>Set a goal for the next days, months, a quarter or a year. Add steps if it helps, or leave it as one target.</p><button class="on" data-gx="new">Set a goal</button></div>`)}

function goalDetail(id){const g=goalById(id);if(!g)return $('#goalpg').open&&$('#goalpg').close();GS.id=id;const t=today(),s=goalStats(g,t),keep=$('#gs-title')?.value||'';
 const line=`<div class="gline" style="--c:${g.color}"><i class="gfill" style="width:${s.timePct}%"></i>${goalMarks(g).map(m=>`<b class="gdot ${stepState(m.step,t)}" style="left:${m.pos*100}%" title="${esc(m.step.title)}"></b>`).join('')}${s.state==='active'?`<u class="gnow" style="left:${s.timePct}%"></u>`:''}</div><div class="row"><small>${fmt(g.start)}</small><small class="grow" style="text-align:center">${s.state==='active'?'Today '+s.timePct+'%':''}</small><small>${fmt(g.end)}</small></div>`;
 const nodes=goalNodes(g,t).map(n=>n.k==='step'?(st=>`<div class="gstep ${stepState(st,t)}"><button class="circ ${st.done?'on':''}" data-gx="stp" data-sid="${st.id}" aria-label="${st.done?'Mark not done':'Mark done'}">${st.done?svg('check'):''}</button><span class="grow">${esc(st.title)}</span><button class="gdue" data-gx="sdue" data-sid="${st.id}">${st.due?fmt(st.due):'+ date'}</button><button class="icon sm" data-gx="sdel" data-sid="${st.id}" aria-label="Remove step">${svg('close')}</button></div>`)(n.step):
  `<div class="gnode ${n.k}"><small>${{start:'Start',today:'Today',end:'Goal ends'}[n.k]} · ${fmt(n.date)}</small></div>`).join('');
 $('#goalpg').innerHTML=`<div class="row"><button class="icon" data-gx="back" aria-label="Back">${svg('arrow_back')}</button><h2 class="grow">Goal</h2><button class="icon" data-gx="menu" aria-label="Goal options">${svg('more_vert')}</button></div>
 <div class="row gtitle" style="--c:${g.color}"><span class="ico">${glyph(g.icon)}</span><div class="grow"><h2>${esc(g.title)}</h2><small>${frameText(g)} · ${stateText(g,s)}</small></div></div>${line}
 <p class="gsum"><b>${s.steps?s.stepsDone+' of '+s.steps+' steps':'No steps'}</b>${g.done?'':s.steps&&s.stepsDone===s.steps?' · all steps done':''}</p>${g.notes?`<p class="gnotes">${esc(g.notes)}</p>`:''}
 <h3 class="sechead">Timeline</h3><div class="gtl" style="--c:${g.color}">${nodes}</div>
 <div class="row gadd"><input id="gs-title" maxlength="80" placeholder="Add a step" value="${esc(keep)}"><button data-gx="gdate" id="gs-dbtn">${GS.sdate?fmt(GS.sdate):'Date'}</button><input type="hidden" id="gs-date" data-kind="date" value="${GS.sdate||''}"><input type="hidden" id="gs-sdate" data-kind="date"><button class="on" data-gx="addstep">Add</button></div>
 <p><small>Steps are optional. Dates must fall between the start and the end.</small></p>
 <button class="${g.done?'':'on'} gwide" data-gx="finish">${g.done?'Reopen goal':'Mark goal as done'}</button>`;
 if(!$('#goalpg').open)$('#goalpg').showModal()}

function goalRead(){const e=GS.e,q=s=>$('#pop '+s);if(!e||!q('#ge-title'))return;e.title=q('#ge-title').value;e.notes=q('#ge-notes').value;if(q('#ge-steps'))e.lines=q('#ge-steps').value;if(q('#ge-n'))e.n=Math.max(1,Math.round(+q('#ge-n').value)||1)}
function goalSheet(g){GS.e=g?{id:g.id,title:g.title,icon:g.icon,color:g.color,frame:g.frame,n:g.n,start:g.start,end:g.end,notes:g.notes,lines:''}:{title:'',icon:'🎯',color:COLORS[3],frame:'m',n:3,start:today(),end:add(today(),90),notes:'',lines:''};Object.assign(GS.e,{custom:false,iOpen:false,cOpen:false,itab:'i'});goalSheetDraw()}
const gpick=(v,cur,kind)=>`<button data-gx="${kind}" data-v="${v}" class="${v===cur?'sel':''}" aria-label="${v.replace('i:','')}"${kind==='gc'?` style="background:${v}"`:''}>${kind==='gc'?'':glyph(v)}</button>`;
function goalSheetDraw(){const e=GS.e,keep=$('#pop').scrollTop,f=goalFrame(e.frame),endD=e.custom?e.end:goalEnd(e.start,e.frame,Math.min(e.n,f[2])),names=Object.keys(MORE),long=d=>fmt(d,{day:'numeric',month:'short',year:'numeric'});
 const quick=['🎯','i:school','i:work','i:savings','i:fitness_center','i:menu_book','i:flag'].filter(v=>v[0]!=='i'||ICONS[v.slice(2)]);if(!quick.includes(e.icon))quick[6]=e.icon;
 const qc=COLORS.slice(1,8);if(!qc.includes(e.color)&&COLORS.includes(e.color))qc[6]=e.color;
 const iconPanel=!e.iOpen?'':`<div class="gpanel"><div class="seg">${[['i','Icons'],['e','Emojis']].map(([k,t])=>`<button data-gx="gtab" data-v="${k}" class="${k===e.itab?'sel':''}">${t}</button>`).join('')}</div>${e.itab==='e'?`<div class="gpick">${EMOJI.map(v=>gpick(v,e.icon,'gi')).join('')}</div>`:Object.entries(GROUPS).map(([n,l])=>`<h4>${n}</h4><div class="gpick">${l.map(x=>gpick('i:'+x,e.icon,'gi')).join('')}</div>`).join('')}</div>`;
 const colorPanel=!e.cOpen?'':`<div class="gpanel"><div class="gpick gsw">${COLORS.slice(8).map((v,k)=>`${gpick(v,e.color,'gc').replace('aria-label="'+v+'"','aria-label="'+(names[k]||v)+'" title="'+(names[k]||v)+'"')}`).join('')}</div></div>`;
 pop(`<div class="row"><h2 class="grow">${e.id?'Edit goal':'New goal'}</h2><button data-gx="close" class="icon sm" aria-label="Close">${svg('close')}</button></div>
 <label>Goal<input id="ge-title" maxlength="80" placeholder="e.g. Earn a professional certification" value="${esc(e.title)}"></label>
 <div class="row gmorehead"><b class="grow">Icon</b><button class="gmore" data-gx="gmore" data-v="i">${e.iOpen?'Fewer':'More'} ${e.iOpen?'▴':'▾'}</button></div><div class="gpick">${quick.map(v=>gpick(v,e.icon,'gi')).join('')}</div>${iconPanel}
 <div class="row gmorehead"><b class="grow">Colour</b><button class="gmore" data-gx="gmore" data-v="c">${e.cOpen?'Fewer':'More'} ${e.cOpen?'▴':'▾'}</button></div><div class="gpick gsw">${qc.map(v=>gpick(v,e.color,'gc')).join('')}</div>${colorPanel}
 <b class="gh">Time frame</b><div class="seg gframes">${[...GOAL_FRAMES.map(([k,n])=>[k,n]),['c','Custom']].map(([k,n])=>`<button data-gx="gf" data-v="${k}" class="${(e.custom?'c':e.frame)===k?'sel':''}">${n}</button>`).join('')}</div>
 ${e.custom?`<div class="row gdates"><div class="grow"><small>Starts</small><br><button data-gx="gstart">${long(e.start)}</button><input type="hidden" id="ge-date" data-kind="date" value="${e.start}"></div><div class="grow"><small>Ends</small><br><button data-gx="gend">${long(e.end)}</button><input type="hidden" id="ge-end" data-kind="date" value="${e.end}"></div></div><p><small>${dayDiff(e.start,e.end)>=1?daysText(dayDiff(e.start,e.end)):'The end must be after the start'}</small></p>`
 :`<div class="row gdates"><label class="grow">How many ${f[1].toLowerCase()}<input id="ge-n" type="number" min="1" max="${f[2]}" inputmode="numeric" value="${e.n}"></label><div class="grow"><small>Starts</small><br><button data-gx="gstart">${long(e.start)}</button><input type="hidden" id="ge-date" data-kind="date" value="${e.start}"></div></div><p><small>${e.n>f[2]?`Up to ${f[2]} ${f[1].toLowerCase()}.`:`Ends ${long(endD)}`}</small></p>`}
 ${e.id?'':`<label>Steps on the way, one per line (optional)<textarea id="ge-steps" rows="3" placeholder="First certification&#10;Second certification">${esc(e.lines)}</textarea></label>`}
 <label>Notes<textarea id="ge-notes" rows="2">${esc(e.notes)}</textarea></label><div class="row gactions"><button data-gx="close" class="grow">Cancel</button><button class="on grow" data-gx="save">Save goal</button></div>`);$('#pop').scrollTop=keep}
function goalSave(){goalRead();const e=GS.e;if(!e.title.trim())return toast('Give the goal a name first');let frame=e.frame,n=e.n;
 if(e.custom){frame='d';n=dayDiff(e.start,e.end);if(!(n>=1))return toast('The end date must be after the start date');if(n>3660)return toast('A goal can last up to 10 years')}
 else if(e.n>goalFrame(e.frame)[2])return toast(`A ${goalFrame(e.frame)[1].toLowerCase().replace(/s$/,'')} goal can last up to ${goalFrame(e.frame)[2]} ${goalFrame(e.frame)[1].toLowerCase()}`);
 const old=e.id&&goalById(e.id),lines=(e.lines||'').split('\n').map(s=>s.trim()).filter(Boolean).slice(0,GOAL_MAX_STEPS),
  c=cleanGoal({...(old||{id:uid(),steps:lines.map(title=>({title})),ts:Date.now()}),title:e.title,icon:e.icon,color:e.color,frame,n,start:e.start,notes:e.notes},new Set());
 if(!c)return toast('Check the name, length and start date');
 if(old){const cut=old.steps.filter(s=>s.due).length-c.steps.filter(s=>s.due).length;db.goals[db.goals.indexOf(old)]=c;if(cut>0)toast('Some step dates fell outside the new dates and were cleared')}else db.goals.push(c);
 $('#pop').close();save();render();if(!old)goalDetail(c.id)}

// The + button: handled at window level so it runs before the other + handlers and nothing else opens.
window.addEventListener?.('click',e=>{if(tab==='Goals'&&e.target.closest('#add')&&!e.target.closest('dialog')){e.stopImmediatePropagation();e.preventDefault();goalSheet()}},true);
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-gx]');if(!b)return;const {gx:a,id,sid,v}=b.dataset,g=goalById(id||GS.id),warn=m=>m&&toast(m);
 if(a==='new')return goalSheet();if(a==='tab'){GS.tab=v;return render()}if(a==='open')return goalDetail(id);if(a==='back')return $('#goalpg').close();if(a==='close')return $('#pop').close();
 if(['gi','gc','gf','gmore','gtab'].includes(a)){goalRead();const e=GS.e;if(a==='gi')e.icon=v;if(a==='gc')e.color=v;if(a==='gtab')e.itab=v;if(a==='gmore')e[v==='i'?'iOpen':'cOpen']=!e[v==='i'?'iOpen':'cOpen'];
  if(a==='gf'){if(v==='c'){e.custom=true;e.end=goalEnd(e.start,e.frame,Math.min(e.n,goalFrame(e.frame)[2]))}else{if(e.custom)e.n=GDEFAULT[v];else e.n=GDEFAULT[v];e.custom=false;e.frame=v}}return goalSheetDraw()}
 if(a==='gstart'){goalRead();return choose($('#ge-date'))}if(a==='gend'){goalRead();return choose($('#ge-end'))}if(a==='save')return goalSave();if(!g)return;
 if(a==='gdate')return choose($('#gs-date'));
 if(a==='sdue'){const el=$('#gs-sdate');el.dataset.sid=sid;el.value=g.steps.find(s=>s.id===sid)?.due||g.start;return choose(el)}
 if(a==='addstep'){const el=$('#gs-title'),err=goalAddStep(g,el.value,GS.sdate);if(err)return warn(err);GS.sdate='';save();el.value='';goalDetail(g.id);render();return $('#gs-title').focus()}
 if(a==='stp'){goalToggleStep(g,sid);save();render();if(g.steps.length&&g.steps.every(s=>s.done)&&!g.done)toast('All steps done',{label:'Mark goal done',fn:()=>{goalToggleDone(g);save();render()}});return}
 if(a==='sdel'){const s=g.steps.find(x=>x.id===sid);return undoable('Step removed',()=>{g.steps=g.steps.filter(x=>x!==s)})}
 if(a==='finish'){const was=g.done;return undoable(was?'Goal reopened':'Goal marked as done',()=>goalToggleDone(g))}
 if(a==='menu')return pop(`<h3>${esc(g.title)}</h3><button data-gx="edit">${svg('edit')}Edit goal</button><button data-gx="finish2">${svg('check')}${g.done?'Reopen goal':'Mark as done'}</button><button data-gx="del" class="danger">${svg('close')}Delete goal</button><button data-gx="close" class="btn-cancel">Cancel</button>`);
 if(a==='edit'){$('#pop').close();return goalSheet(g)}if(a==='finish2'){$('#pop').close();return undoable(g.done?'Goal reopened':'Goal marked as done',()=>goalToggleDone(g))}
 if(a==='del'){$('#pop').close();return ask('Delete this goal?',`"${g.title}" and its steps will be removed.`,'Delete',true).then(ok=>{if(!ok)return;$('#goalpg').close();undoable('Goal deleted',()=>{db.goals=db.goals.filter(x=>x!==g)})})}});
document.addEventListener('change',e=>{const x=e.target;
 if(x.id==='ge-date'){goalRead();GS.e.start=x.value;if(GS.e.custom&&GS.e.end<=x.value)GS.e.end=add(x.value,30);return goalSheetDraw()}if(x.id==='ge-end'){goalRead();GS.e.end=x.value;return goalSheetDraw()}if(x.id==='ge-n'){goalRead();return goalSheetDraw()}
 if(x.id==='gs-date'){GS.sdate=x.value;const b=$('#gs-dbtn');if(b)b.textContent=fmt(x.value)}
 if(x.id==='gs-sdate'){const g=goalById(GS.id),err=goalSetStepDue(g,x.dataset.sid,x.value);if(err)return toast(err);save();render()}});
document.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.matches?.('[data-gx=open]')){e.preventDefault();e.target.click()}if(e.key==='Enter'&&e.target.id==='gs-title'){e.preventDefault();document.querySelector('[data-gx=addstep]').click()}});
