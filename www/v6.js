db.week=db.week||0;
const habit1=habit;habit=i=>{if(sub!=='Tick')return habit1(i);const h=habit1(i),t=today(),first=add(monday(t),-175);
 const cols=Array.from({length:26},(_,c)=>{const w=add(first,c*7);return `<small>${fmt(w,{month:'short'})}<br>${date(w).getDate()}</small>`+W.map((_,k)=>{const d=add(w,k);return `<button data-a="tick" ${at(i,d)} class="${done(i,d)?'done':''} ${d===t?'now':''}" ${d<i.date||d>t?'disabled':''} aria-label="${fmt(d)}"></button>`}).join('')}).join('');
 const days='<span></span>'+W.map((_,k)=>`<span>${k%2?'':fmt(add(first,k),{weekday:'narrow'})}</span>`).join('');
 return h.slice(0,h.indexOf('<div class="row"><small class="grow">'))+`<div class="hmwrap"><div class="days">${days}</div><div class="hm">${cols}</div></div></div>`};

sec(0).parentElement.insertAdjacentHTML('afterbegin','<button type="button" id="backbtn" data-nav aria-label="Back">←</button>');
$('#m').insertAdjacentHTML('afterend','<div id="goal"></div>');
const catChips=form.querySelector('[data-for=cat]'),catLab=F3().cat.closest('label');
const mode=()=>{const f=F3();return f.repeat.value==='week'?'week':f.repeat.value==='days'?'days':f.multi.value?'multi':'daily'};
function goal(){const f=F3(),m=mode(),meas=f.type.value==='measure',key=m==='week'?'times':'target';
 $('#goal').innerHTML=`<p>Repeat goal</p><div class="goals">${[['daily',meas?'Every day':'Once a day'],meas?['days','Selected days']:['multi','Multiple per day'],['week','Weekly goal'],...meas?[]:[['days','Selected days']]].map(([v,t])=>`<button type="button" data-g="${v}" class="${v===m?'sel':''}">${t}</button>`).join('')}</div><p><small>${{daily:'Do it once every day.',multi:'Complete it several times each day, such as 8 glasses of water.',week:'Reach it on a set number of days each week.',days:'Pick the weekdays it repeats on.'}[m]}</small></p>`+(m==='multi'||m==='week'?`<div class="step"><button type="button" data-g="-">−</button><b>${f[key].value}<small>/${m==='week'?'week':'day'}</small></b><button type="button" data-g="+">+</button></div>`:'')}
form.addEventListener('click',e=>{const g=e.target.closest('[data-g]')?.dataset.g;if(!g)return;const f=F3();
 if(g==='-'||g==='+'){const m=mode(),k=m==='week'?f.times:f.target;k.value=Math.max(m==='multi'?2:1,Math.min(m==='week'?7:50,+k.value+(g==='+'?1:-1)))}
 else{f.multi.value=g==='multi'?'1':'';f.repeat.value=g==='week'?'week':g==='days'?'days':'daily';if(f.type.value==='check')f.target.value=g==='multi'?2:1;$('#m').hidden=f.type.value!=='measure';$('#wd').hidden=g!=='days';$('#pw').hidden=true}goal()});
steps=()=>{form.querySelectorAll('.off').forEach(x=>x.classList.remove('off'));dlg.classList.toggle('wiz',wizard);$('#bar').hidden=!wizard;
 $('#ok').hidden=wizard&&step<2;$('[data-w=next]').hidden=!wizard||step===2;$('[data-w=back]').hidden=true;if(!wizard)return;
 $('#bar').style.setProperty('--p',(step+1)/3*100+'%');$('#ft').textContent=['Name your habit','How do you track it?','When should it happen?'][step];if(step===1)goal();
 const page=[[F3().title.closest('label'),$('#iconbtn')],[$('#m'),$('#goal'),$('#wd'),catChips,catLab],[dateLab,$('#timebtn'),F3().remind.closest('label')]][step];
 form.querySelectorAll('section').forEach(s=>{[...s.children].forEach(c=>c.classList.toggle('off',!page.includes(c)));s.classList.toggle('off',![...s.children].some(c=>page.includes(c)))});
 $('#what').classList.add('off');dlg.scrollTop=0};
let snap='';const shot=()=>JSON.stringify([...new FormData(form)]);
const open5=open;open=(i,...a)=>{open5(i,...a);const habitForm=i?i.repeat!=='once':tab==='Habits';F3().multi.value=i?.multi||'';
 habitForm?sec(1).append(catChips,catLab):sec(2).insertBefore(catChips,F3().list.closest('.row'));if(!habitForm)sec(2).insertBefore(catLab,F3().list.closest('.row'));
 $('#what').classList.remove('off');wizard=habitForm;step=0;steps();setTimeout(()=>snap=shot())};

let quit=0;const App=P&&Capacitor.Plugins.App;
function goBack(){for(const id of ['#opt','#icons','#wheel','#pop','#set'])if($(id).open)return $(id).close();
 if(dlg.open){if(dlg.classList.contains('expand'))return dlg.classList.remove('expand');if(wizard&&step){step--;return steps()}
  if(F3().title.value&&shot()!==snap&&!confirm('Discard'))return;return dlg.close()}
 if(tab!=='Habits'){tab='Habits';return render()}if(sub!=='Measure'){sub='Measure';return render()}
 if(Date.now()-quit<2000)return App?.exitApp();quit=Date.now();toast('Swipe back again to exit')}
App?.addListener('backButton',goBack);
document.addEventListener('click',e=>{if(e.target.closest('[data-nav]')){e.stopPropagation();goBack()}},true);

$('#theme').parentElement.insertAdjacentHTML('afterend',`<label>Week starts on<select id="week">${['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'].map((n,k)=>`<option value="${k}">${n}</option>`).join('')}</select></label>`);
document.addEventListener('click',e=>{if(e.target.closest('[data-a=settings]')){$('#week').value=db.week||0;enhance()}});
const change2=document.onchange;document.onchange=e=>{if(e.target.id==='week'){db.week=+e.target.value;save();render();return}change2(e)};
const render5=render;render=()=>{render5();document.querySelectorAll('.hm').forEach(h=>h.scrollLeft=h.scrollWidth)};render();
catLab.firstChild.textContent='Custom';F3().cat.placeholder='Type your own category';
const render6=render;render=()=>{render6();document.querySelectorAll('.card').forEach(c=>{const i=db.items.find(z=>z.id===c.querySelector('[data-id]')?.dataset.id);if(i?.multi)c.querySelector('.grow small').textContent+=` · ${val(i,today())}/${i.target} today`})};render();
