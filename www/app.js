const KEY='daytrack',$=s=>document.querySelector(s),P=globalThis.Capacitor?.isNativePlatform?.()?Capacitor.Plugins:null;
const W=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'],iso=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const date=s=>new Date(s+'T12:00'),add=(s,n)=>{const d=date(s);d.setDate(d.getDate()+n);return iso(d)},dow=s=>(date(s).getDay()+6)%7;function monday(s){return add(s,-((dow(s)-(db.week||0)+7)%7))}
const fmt=(s,o={day:'numeric',month:'short'})=>date(s).toLocaleDateString('en-GB',o),today=()=>iso(new Date());
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
let db={start:today(),wake:'07:00',sleep:'22:00',anchors:{},items:[]},broken=false,tab='Habits',sub='Measure',view='Timeline',q='',cat='',sel=today(),editing=null;
async function load(){try{const s=P?(await P.Preferences.get({key:KEY})).value:localStorage.getItem(KEY);if(s)db={...db,...JSON.parse(s)}}catch(e){broken=true;alert('Saved data could not be read. It will not be overwritten.')}render()}
async function save(){if(broken)return;try{const value=JSON.stringify(db);P?await P.Preferences.set({key:KEY,value}):localStorage.setItem(KEY,value)}catch(e){alert('Could not save your change.')}}
const val=(i,d)=>i.log[d]||0,done=(i,d)=>val(i,d)>=(i.type==='measure'||i.multi?i.target:1);
const count=(i,d)=>W.filter((_,n)=>done(i,add(monday(d),n))).length;
function due(i,d){if(i.repeat==='once')return i.date===d;if(d<i.date)return false;if(i.repeat==='days')return i.days.includes(dow(d));return i.repeat!=='week'||done(i,d)||count(i,d)<i.times}
function streak(i){let n=0,d=today();if(i.repeat==='week'){d=monday(d);if(count(i,d)<i.times)d=add(d,-7);while(d>=monday(i.date)&&count(i,d)>=i.times){n++;d=add(d,-7)}return n+' weeks'}
 if(!done(i,d))d=add(d,-1);while(d>=i.date){if(due(i,d)){if(!done(i,d))break;n++}d=add(d,-1)}return n+' days'}
const at=(i,d)=>`data-id="${i.id}" data-d="${d}"`;
const tick=(i,d)=>`<button class="circ ${done(i,d)?'on':''}" data-a="${i.type==='measure'?'set':'tick'}" ${at(i,d)} aria-label="Log ${esc(i.title)}">${done(i,d)?'✓':i.type==='measure'?val(i,d):''}</button>`;
function cell(i,d,text){return `<button data-a="${i.type==='measure'?'set':'tick'}" ${at(i,d)} class="${done(i,d)?'done':''} ${d===today()?'now':''}" ${d<i.date||d>today()?'disabled':''}>${text}</button>`}
function habit(i){const t=today(),m=i.type==='measure',mon=monday(t);let ctl='',body,info=streak(i);
 if(sub!=='Weekly')ctl=`<button data-a="minus" ${at(i,t)}>−</button><button data-a="${m?'plus':'tick'}" ${at(i,t)}>${m?'+':'✓'}</button>`;
 if(sub==='Measure'){const ws=[5,4,3,2,1,0].map(n=>add(mon,-7*n)).filter(w=>w>=monday(i.date<t?i.date:t));
  body=`<div class="g" style="grid-template-columns:30px repeat(${ws.length},minmax(0,56px))"><span></span>${ws.map(w=>`<small>${fmt(w)}</small>`).join('')}${W.map((n,k)=>`<small>${fmt(add(mon,k),{weekday:'short'})}</small>`+ws.map(w=>cell(i,add(w,k),val(i,add(w,k)))).join('')).join('')}<small>Total</small>${ws.map(w=>`<b>${+W.reduce((s,_,k)=>s+val(i,add(w,k)),0).toFixed(1)}</b>`).join('')}</div>`}
 else if(sub==='Tick'){const first=add(mon,-140);body=`<div class="row"><small class="grow">${fmt(first,{month:'short',year:'2-digit'})}</small><small>${fmt(t,{month:'short',year:'2-digit'})}</small></div><div class="g heat">${Array.from({length:147},(_,k)=>{const d=add(first,k);return `<i class="${done(i,d)?'done':''} ${d===t?'now':''}"></i>`}).join('')}</div>`}
 else{info+=` · ${count(i,t)}/${i.repeat==='week'?i.times:i.repeat==='days'?i.days.length:7} this week`;body=`<div class="g" style="grid-template-columns:repeat(7,1fr)">${W.map((_,k)=>`<small>${fmt(add(mon,k),{weekday:'short'})}</small>`).join('')}${W.map((_,k)=>{const d=add(mon,k);return cell(i,d,m?val(i,d):done(i,d)?'✓':'&nbsp;')}).join('')}</div>`}
 return `<div class="card" style="--c:${i.color}"><div class="row"><span class="ico">${esc(i.icon)}</span><div class="grow" data-a="edit" data-id="${i.id}"><b>${esc(i.title)}</b><br><small>🔥 ${info} ⋮</small></div>${ctl}</div>${body}</div>`}
function habits(){const all=db.items.filter(i=>i.repeat!=='once'),cats=[...new Set(all.map(i=>i.cat).filter(Boolean))];if(!cats.includes(cat))cat='';
 const l=all.filter(i=>(!cat||i.cat===cat)&&(sub!=='Measure'||i.type==='measure')&&(sub!=='Tick'||i.type==='check'));
 return `<div class="row tabs">${['Measure','Tick','Weekly'].map(s=>`<button data-a="sub" data-v="${s}" class="${s===sub?'sel':''}">${s}</button>`).join('')}</div><p class="row">${cats.map(c=>`<button data-a="cat" data-v="${esc(c)}" class="${c===cat?'on':''}">${esc(c)}</button>`).join('')}</p>`+(l.map(habit).join('')||'<p>No habits here yet. Tap + to add one.</p>')}
const mins=t=>+t.slice(0,2)*60+ +t.slice(3);
function plan(){const l=db.items.filter(i=>due(i,sel)),nodes=[{time:db.wake,icon:'⏰',title:'Wake up',a:'wake'},...l.filter(i=>i.time),{time:db.sleep,icon:'🌙',title:'Wind down',a:'sleep'}].sort((a,b)=>a.time.localeCompare(b.time));let prev;
 const h=nodes.map(i=>{const g=prev?mins(i.time)-mins(prev):0;const gap=g>=60?`<div class="gap"><small>${Math.floor(g/60)}h ${g%60?g%60+'m ':''}gap</small><br><button data-a="new" data-t="${prev}">+ Plan this slot</button></div>`:'';prev=i.time;
  const k=sel+i.a,c=i.a?`<button class="circ ${db.anchors[k]?'on':''}" data-a="anchor" data-v="${k}" aria-label="Done">${db.anchors[k]?'✓':''}</button>`:tick(i,sel);
  return gap+`<div class="node" style="--c:${i.color||'var(--acc)'}"><small>${i.time}</small><span class="ico">${esc(i.icon)}</span><b ${i.a?'':`data-a="edit" data-id="${i.id}"`}>${esc(i.title)}</b>${c}</div>`}).join('');
 const rest=l.filter(i=>!i.time);
 return `<div class="g" style="grid-template-columns:repeat(7,1fr)">${W.map((n,k)=>{const d=add(monday(sel),k);return `<button data-a="day" data-v="${d}" class="${d===sel?'on':''}">${n}<br><b>${date(d).getDate()}</b></button>`}).join('')}</div>
 <div class="row"><h3 class="grow">${fmt(sel,{weekday:'short',day:'numeric',month:'short'})}</h3><input type="date" id="jump" value="${sel}"><button data-a="share">Share</button></div>${h}${rest.length?'<h3>Any time</h3>'+rest.map(i=>task(i,sel)).join(''):''}`}
function task(i,d){const subs=(i.subs||[]).map((s,n)=>`<label class="row" style="margin:6px 0 6px 44px"><input type="checkbox" data-a="box" data-n="${n}" ${at(i,d)} ${i.sd[d+'|'+s]?'checked':''}>${esc(s)}</label>`).join('');
 return `<div class="row" style="margin-top:10px">${tick(i,d)}<span class="grow" data-a="edit" data-id="${i.id}">${esc(i.title)}${view==='All tasks'?` <small>${fmt(d)}</small>`:''}</span><small>›</small></div>${subs}`}
function list(){const all=db.items.filter(i=>i.repeat==='once'&&i.title.toLowerCase().includes(q.toLowerCase()));
 if(view==='All tasks')return all.sort((a,b)=>a.date.localeCompare(b.date)).map(i=>task(i,i.date)).join('')||'<p>No tasks found.</p>';
 return [...new Set([today(),add(today(),1),add(today(),2),...all.map(i=>i.date)])].sort().reverse().map(d=>{const l=all.filter(i=>i.date===d),f=l.filter(i=>done(i,d));
  return `<div style="border-left:2px solid var(--line);padding:0 0 18px 12px"><div class="row"><h3 class="grow">${d===today()?'🟢 ':''}${fmt(d,{day:'numeric',month:'short',weekday:'short'})}</h3><small>${f.length}/${l.length}</small><button data-a="move" data-v="${d}" aria-label="Move unfinished to next day">↷</button></div>${l.filter(i=>!done(i,d)).map(i=>task(i,d)).join('')}${f.length?`<details><summary>Completed ${f.length}</summary>${f.map(i=>task(i,d)).join('')}</details>`:''}<p><button data-a="new" data-v="${d}">+ Add task</button></p></div>`}).join('')}
function tasks(){return `<div class="row tabs">${['Timeline','All tasks'].map(s=>`<button data-a="view" data-v="${s}" class="${s===view?'sel':''}">${s}</button>`).join('')}</div><p><input id="q" placeholder="Search tasks" value="${esc(q)}" style="width:100%"></p><div id="list">${list()}</div>`}
function render(){$('#title').textContent='Today, '+fmt(today());$('#nav').innerHTML=['Habits','Plan','Tasks'].map(t=>`<button data-a="tab" data-v="${t}" class="${t===tab?'on':''}">${t}</button>`).join('');$('#main').innerHTML={Habits:habits,Plan:plan,Tasks:tasks}[tab]()}
const F=()=>$('#form').elements,sync=()=>{const f=F();$('#m').hidden=f.type.value!=='measure';$('#wd').hidden=f.repeat.value!=='days';$('#pw').hidden=f.repeat.value!=='week'};
function open(i,time,day){editing=i;const f=F();$('#form').reset();$('#wd').innerHTML=W.map((w,n)=>`<span><input type="checkbox" name="wd" value="${n}" ${i?.days?.includes(n)?'checked':''}>${w} </span>`).join('');
 const v=i||{icon:'⭐',color:'#8f8cff',type:'check',repeat:tab==='Habits'?'daily':'once',target:1,times:5,date:day||[sel,db.start].sort()[1],time:time||''};
 for(const k of ['title','icon','color','type','target','unit','repeat','times','date','time','cat','dur','remind','list','priority','notes','multi'])f[k].value=v[k]??'';f.subs.value=(i?.subs||[]).join('\n');$('#del').hidden=!i;sync();$('#dlg').showModal()}
$('#form').onsubmit=e=>{const f=F(),o={};for(const k of ['title','icon','color','type','unit','repeat','date','time','cat','dur','remind','list','priority','notes','multi'])o[k]=f[k].value.trim();o.note=f.note.checked;o.target=+f.target.value||1;o.times=+f.times.value||1;o.days=[...document.querySelectorAll('[name=wd]:checked')].map(x=>+x.value);o.subs=f.subs.value.split('\n').map(s=>s.trim()).filter(Boolean);
 if(!o.title||(o.repeat==='days'&&!o.days.length)){e.preventDefault();return alert('Add a name and at least one weekday if selected.')}
 if(editing)Object.assign(editing,o);else db.items.push({id:String(Date.now()),log:{},sd:{},...o});save();render()};
async function share(name,text,file){try{if(!P)return alert(text);if(!file)return await P.Share.share({text});const r=await P.Filesystem.writeFile({path:name,data:text,directory:'CACHE',encoding:'utf8'});await P.Share.share({files:[r.uri]})}catch(e){if(!/cancel/i.test(e.message))alert('Sharing failed.')}}
document.onclick=e=>{const b=e.target.closest('[data-a]');if(!b)return;const {a,id,d,t,n,v}=b.dataset,i=db.items.find(x=>x.id===id);
 if(a==='new')return open(null,t,v);if(a==='edit')return open(i);if(a==='close')return $('#dlg').close();if(a==='shut')return $('#set').close();
 if(a==='settings'){$('#start').value=db.start;$('#wake').value=db.wake;$('#sleep').value=db.sleep;return $('#set').showModal()}
 if(a==='backup')return share('daytrack-backup.json',JSON.stringify(db),true);
 if(a==='share')return share('',[fmt(sel),...db.items.filter(x=>due(x,sel)).map(x=>`${done(x,sel)?'✓':'○'} ${x.time||''} ${x.title}`)].join('\n'));
 if(a==='del'){if(!confirm('Delete this item and its history?'))return;db.items=db.items.filter(x=>x!==editing);$('#dlg').close();save()}
 else if(a==='tab')tab=v;else if(a==='sub')sub=v;else if(a==='view')view=v;else if(a==='cat')cat=cat===v?'':v;else if(a==='day')sel=v;
 else if(a==='anchor'){db.anchors[v]=!db.anchors[v];save()}
 else if(a==='move'){db.items.filter(x=>x.repeat==='once'&&x.date===v&&!done(x,v)).forEach(x=>{const to=add(v,1);if(x.log[v])x.log[to]=x.log[v];(x.subs||[]).forEach(s=>x.sd[to+'|'+s]=x.sd[v+'|'+s]);x.date=to});save()}
 else{if(d>today())return alert('That day has not arrived yet.');
  if(a==='tick')i.log[d]=done(i,d)?0:val(i,d)+1;if(a==='plus')i.log[d]=val(i,d)+1;if(a==='minus')i.log[d]=Math.max(0,val(i,d)-1);
  if(a==='set'){const x=prompt(`${i.title} (${i.unit})`,val(i,d));if(x===null||!(+x>=0))return;i.log[d]=+x}
  if(a==='box')i.sd[d+'|'+i.subs[n]]=b.checked;save()}
 render()};
document.oninput=e=>{if(e.target.id==='q'){q=e.target.value;$('#list').innerHTML=list()}};
document.onchange=e=>{const x=e.target;if(x.form?.id==='form')return sync();if(x.id==='jump'&&x.value){sel=x.value;render()}
 if(['start','wake','sleep'].includes(x.id)&&x.value){db[x.id]=x.value;save();render()}
 if(x.id==='restore'&&x.files[0])x.files[0].text().then(s=>{const o=JSON.parse(s);if(!Array.isArray(o.items))throw 0;if(!confirm('Replace all data with this backup?'))return;db={...db,...o};db.items.forEach(i=>{i.icon=i.icon||'⭐';i.color=i.color||'#8f8cff';i.sd=i.sd||{}});broken=false;save();render()}).catch(()=>alert('Not a Daytrack backup.'))};
load();
