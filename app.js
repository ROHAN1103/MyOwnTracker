const KEY='daytrack', $=s=>document.querySelector(s), W=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
const iso=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const date=s=>new Date(s+'T12:00'), add=(s,n)=>{const d=date(s);d.setDate(d.getDate()+n);return iso(d)};
const dow=s=>(date(s).getDay()+6)%7, monday=s=>add(s,-dow(s));
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
let db={start:iso(new Date()),items:[]}, broken=false, tab='Plan', sel=iso(new Date()), cat='', editing=null;
try{const s=localStorage.getItem(KEY);if(s)db=JSON.parse(s)}catch(e){broken=true}
function save(){if(broken)return alert('Saved data could not be read, so nothing is being overwritten. Restore a backup.');
 try{localStorage.setItem(KEY,JSON.stringify(db))}catch(e){alert('Could not save: phone storage is full or blocked.')}}
const val=(i,d)=>i.log[d]||0, goal=i=>i.type==='measure'?i.target:1, done=(i,d)=>val(i,d)>=goal(i);
const weekCount=(i,d)=>W.filter((_,n)=>done(i,add(monday(d),n))).length;
function due(i,d){if(i.repeat==='once')return i.date===d;if(d<i.date)return false;
 if(i.repeat==='days')return i.days.includes(dow(d));if(i.repeat==='week')return done(i,d)||weekCount(i,d)<i.times;return true}
function streak(i){let n=0,d=sel;
 if(i.repeat==='week'){d=monday(sel);if(weekCount(i,d)<i.times)d=add(d,-7);while(d>=monday(i.date)&&weekCount(i,d)>=i.times){n++;d=add(d,-7)}return n+' week streak'}
 if(!done(i,d))d=add(d,-1);while(d>=i.date){if(due(i,d)){if(!done(i,d))break;n++}d=add(d,-1)}return n+' day streak'}
function card(i,d,extra=''){const id=`data-id="${i.id}" data-d="${d}"`,m=i.type==='measure';
 const ctl=m?`<button data-a="minus" ${id} aria-label="Less">−</button><button data-a="set" ${id} class="${done(i,d)?'on':''}">${val(i,d)}/${i.target} ${esc(i.unit)}</button><button data-a="plus" ${id} aria-label="More">+</button>`
 :`<button data-a="tick" ${id} class="${done(i,d)?'on':''}" aria-label="Done">${done(i,d)?'✓':'○'}</button>`;
 const subs=(i.subs||[]).map((s,n)=>`<label class="row"><input type="checkbox" data-a="sub" data-n="${n}" ${id} ${i.sd?.[d+'|'+s]?'checked':''}>${esc(s)}</label>`).join('');
 return `<div class="card"><div class="row"><div class="grow" data-a="edit" data-id="${i.id}"><b>${esc(i.title)}</b><br><small>${esc(i.cat)} ${i.repeat==='once'?d:streak(i)} ✎</small></div>${ctl}</div>${subs}${extra}</div>`}
const mins=t=>+t.slice(0,2)*60+ +t.slice(3);
function plan(){const l=db.items.filter(i=>due(i,sel)),t=l.filter(i=>i.time).sort((a,b)=>a.time.localeCompare(b.time));let h='',p=null;
 for(const i of t){if(p){const g=mins(i.time)-mins(p);if(g>=60)h+=`<div class="tl"><span></span><button data-a="new" data-t="${p}">${Math.floor(g/60)}h ${g%60}m gap · plan this slot</button></div>`}p=i.time;h+=`<div class="tl"><small>${i.time}</small>${card(i,sel)}</div>`}
 const r=l.filter(i=>!i.time);return h+(r.length?'<h3>Any time</h3>'+r.map(i=>card(i,sel)).join(''):'')||'<p>Nothing planned. Tap + to add your first item.</p>'}
function habits(){const l=db.items.filter(i=>i.repeat!=='once'),cats=[...new Set(l.map(i=>i.cat).filter(Boolean))];if(!cats.includes(cat))cat='';
 return `<div class="row">${cats.map(c=>`<button data-a="cat" data-c="${esc(c)}" class="${c===cat?'on':''}">${esc(c)}</button>`).join('')}</div>`+(l.filter(i=>!cat||i.cat===cat).map(i=>card(i,sel,`<div class="week">${W.map((w,n)=>{const d=add(monday(sel),n);return `<button data-a="${i.type==='check'?'tick':'go'}" data-id="${i.id}" data-d="${d}" class="${done(i,d)?'on':''}" ${d<i.date?'disabled':''}>${w[0]}<br>${i.type==='measure'?val(i,d):date(d).getDate()}</button>`}).join('')}</div>`)).join('')||'<p>No habits yet. Tap + and choose a repeat.</p>')}
function tasks(){const l=db.items.filter(i=>i.repeat==='once').sort((a,b)=>a.date.localeCompare(b.date));
 const sec=(n,f)=>{const x=l.filter(f);return x.length?`<h3>${n}</h3>`+x.map(i=>card(i,i.date)).join(''):''};
 return sec('Overdue',i=>i.date<sel&&!done(i,i.date))+sec('Selected day',i=>i.date===sel)+sec('Upcoming',i=>i.date>sel)+sec('Completed earlier',i=>i.date<sel&&done(i,i.date))||'<p>No tasks yet. Tap + to add one.</p>'}
function settings(){return `<div class="card"><label>Schedule start date <input type="date" id="start" value="${db.start}"></label><br><small>New items start on this date unless you choose another.</small></div>
<div class="card row"><button data-a="backup">Download backup</button><label>Restore backup <input type="file" id="restore" accept=".json"></label></div>`}
function render(){$('#title').textContent=tab;$('#day').value=sel;
 $('#nav').innerHTML=['Plan','Habits','Tasks','Settings'].map(t=>`<button data-a="tab" data-t="${t}" class="${t===tab?'on':''}">${t}</button>`).join('');
 const strip=tab==='Plan'?`<div class="week">${W.map((w,n)=>{const d=add(monday(sel),n);return `<button data-a="go" data-d="${d}" class="${d===sel?'on':''}">${w}<br>${date(d).getDate()}</button>`}).join('')}</div>`:'';
 $('#main').innerHTML=strip+{Plan:plan,Habits:habits,Tasks:tasks,Settings:settings}[tab]()}
const F=()=>$('#form').elements;
function sync(){const f=F();$('#m').hidden=f.type.value!=='measure';$('#wd').hidden=f.repeat.value!=='days';$('#pw').hidden=f.repeat.value!=='week';$('#dl').textContent=f.repeat.value==='once'?'Date':'Starts on'}
function open(i,time){editing=i;const f=F();$('#form').reset();
 $('#wd').innerHTML=W.map((w,n)=>`<span><input type="checkbox" name="wd" value="${n}" ${i?.days?.includes(n)?'checked':''}> ${w}</span>`).join('');
 if(i)for(const k of ['title','type','target','unit','repeat','times','date','time','cat'])f[k].value=i[k]??'';
 else{f.date.value=sel>db.start?sel:db.start;f.time.value=time||''}
 f.subs.value=(i?.subs||[]).join('\n');$('#del').hidden=!i;sync();$('#dlg').showModal()}
$('#form').onsubmit=e=>{const f=F(),o={};for(const k of ['title','type','unit','repeat','date','time','cat'])o[k]=f[k].value.trim();
 o.target=+f.target.value||1;o.times=+f.times.value||1;o.days=[...document.querySelectorAll('[name=wd]:checked')].map(x=>+x.value);o.subs=f.subs.value.split('\n').map(s=>s.trim()).filter(Boolean);
 if(!o.title||(o.repeat==='days'&&!o.days.length)){e.preventDefault();return alert('Add a name and, for selected weekdays, at least one day.')}
 if(editing)Object.assign(editing,o);else db.items.push({id:String(Date.now()),log:{},sd:{},...o});save();render()};
$('#form').onchange=sync;
document.onclick=e=>{const b=e.target.closest('[data-a]');if(!b)return;const {a,id,d,t,n,c}=b.dataset,i=db.items.find(x=>x.id===id);
 if(a==='new')return open(null,t);if(a==='edit')return open(i);if(a==='close')return $('#dlg').close();
 if(a==='del'){if(confirm('Delete this item and its history?')){db.items=db.items.filter(x=>x!==editing);$('#dlg').close();save();render()}return}
 if(a==='backup'){const l=document.createElement('a');l.href=URL.createObjectURL(new Blob([JSON.stringify(db)],{type:'application/json'}));l.download=`daytrack-${iso(new Date())}.json`;l.click();return}
 if(a==='tab')tab=t;else if(a==='go')sel=d;else if(a==='cat')cat=cat===c?'':c;
 else{if(d>iso(new Date()))return alert('That day has not arrived yet.');
  if(a==='tick')i.log[d]=done(i,d)?0:1;
  if(a==='plus')i.log[d]=val(i,d)+1;if(a==='minus')i.log[d]=Math.max(0,val(i,d)-1);
  if(a==='set'){const v=prompt(`${i.title} (${i.unit})`,val(i,d));if(v===null||!(+v>=0))return;i.log[d]=+v}
  if(a==='sub'){i.sd=i.sd||{};i.sd[d+'|'+i.subs[n]]=b.checked}
  save()}
 render()};
document.onchange=e=>{const x=e.target;if(x.id==='day'&&x.value){sel=x.value;render()}if(x.id==='start'&&x.value){db.start=x.value;save()}
 if(x.id==='restore'&&x.files[0])x.files[0].text().then(s=>{const o=JSON.parse(s);if(!Array.isArray(o.items))throw 0;if(!confirm('Replace all current data with this backup?'))return;db=o;broken=false;save();render()}).catch(()=>alert('That is not a Daytrack backup file.'))};
render();
navigator.storage?.persist?.();
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js');
