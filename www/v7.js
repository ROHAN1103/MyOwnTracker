const MORE={Red:'#e5484d',Pink:'#f49ac1',Rose:'#e8708f',Magenta:'#d65db1',Indigo:'#7b83eb',Sky:'#8ecdf7',Teal:'#4fc3b0',Mint:'#a8e6cf',Green:'#5cb85c',Lime:'#c5e063',Yellow:'#f7d65a',Amber:'#f5b342',Orange:'#f58634',Brown:'#c09a7b',Olive:'#b5b35c',Slate:'#94a7bd'};
const MAIN=COLORS.length;COLORS.push(...Object.values(MORE));let moreOpen=false;
const picker1=picker;picker=()=>{picker1();const sw=$('#icons .sw');if(!sw)return;const names=Object.keys(MORE);
 sw.insertAdjacentHTML('afterend',`<details class="more" ${moreOpen?'open':''}><summary>More colours</summary><div class="sw"></div></details>`);
 const d=sw.nextElementSibling;[...sw.children].slice(MAIN).forEach((b,k)=>{b.title=names[k];b.setAttribute('aria-label',names[k]);d.lastChild.append(b)});d.ontoggle=()=>moreOpen=d.open};

$('#add').innerHTML=svg('add');
const cell1=cell;cell=(i,d,t)=>d<i.date||d>today()?'<span class="e"></span>':cell1(i,d,t);
const habit2=habit;habit=i=>{let h=habit2(i);if(sub!=='Tick')return h;const box=document.createElement('div');box.innerHTML=h;
 const t=today(),weeks=Math.min(26,Math.max(1,Math.round((date(monday(t))-date(monday(i.date<t?i.date:t)))/6048e5)+1)),hm=box.querySelector('.hm');
 [...hm.children].slice(0,(26-weeks)*8).forEach(x=>x.remove());hm.querySelectorAll('button[disabled]').forEach(x=>x.outerHTML='<span></span>');return box.innerHTML};

const task1=task;task=(i,d)=>`<div class="tcard" ${custom(i.color)?`style="--c:${i.color}"`:''}>${task1(i,d)}</div>`;

const goal1=goal;goal=()=>{goal1();const f=F3();$('#goal').insertAdjacentHTML('afterbegin',`<div class="seg">${[['check','Yes / No'],['measure','Measurable']].map(([v,t])=>`<button type="button" data-t7="${v}" class="${f.type.value===v?'sel':''}">${t}</button>`).join('')}</div>`);
 if(mode()==='days')$('#goal').insertAdjacentHTML('beforeend',`<div class="row">${[['Weekdays','01234'],['Weekend','56'],['All','0123456']].map(([t,v])=>`<button type="button" class="grow" data-days="${v}">${t}</button>`).join('')}</div>`)};
form.addEventListener('click',e=>{const t=e.target.closest('[data-t7]'),p=e.target.closest('[data-days]'),f=F3();
 if(t){f.type.value=t.dataset.t7;f.multi.value='';f.target.value=1;if(f.repeat.value!=='days'&&f.repeat.value!=='week')f.repeat.value='daily';$('#m').hidden=f.type.value!=='measure';steps()}
 if(p)document.querySelectorAll('[name=wd]').forEach(x=>x.checked=p.dataset.days.includes(x.value))});

const mid=w=>{const k=Math.round(w.scrollTop/40);[...w.children].forEach((c,n)=>c.className=n===k?'mid':Math.abs(n-k)===1?'near':'')};
document.addEventListener('scroll',e=>{if(e.target.classList?.contains('wheel'))mid(e.target)},true);
new MutationObserver(()=>setTimeout(()=>document.querySelectorAll('.wheel').forEach(mid),30)).observe(document.body,{subtree:true,attributes:true,attributeFilter:['open']});

const set=$('#set'),sgroup=(t,ids)=>{const g=document.createElement('div');g.className='group';set.insertAdjacentHTML('beforeend',`<small>${t}</small>`);set.append(g);for(const [el,ic,name] of ids){el.classList.add('srow');el.insertAdjacentHTML('afterbegin',`<span class="tile">${svg(ic)}</span><span class="grow">${name}</span>`);g.append(el)}};
const lab=id=>$(id).closest('label'),restoreLab=lab('#restore'),backup=$('[data-a=backup]'),arch=$('[data-x=archived]'),els={theme:lab('#theme'),week:lab('#week'),start:lab('#start'),wake:lab('#wake'),sleep:lab('#sleep')},backLab=backup.closest('label');
for(const l of [...Object.values(els),restoreLab])[...l.childNodes].forEach(n=>n.nodeType===3&&n.remove());
backup.textContent='';arch.textContent='';set.innerHTML='';set.insertAdjacentHTML('beforeend','<div class="row"><button type="button" data-a="shut" aria-label="Back">←</button><h2 class="grow">Settings</h2></div>');
sgroup('Look',[[els.theme,'palette','Appearance']]);sgroup('Calendar',[[els.week,'event','Week starts on'],[els.start,'today','Schedule start date'],[els.wake,'alarm','Wake up'],[els.sleep,'bed','Wind down']]);
sgroup('Your data',[[backup,'ios_share','Share backup'],[restoreLab,'restore','Restore backup'],[arch,'archive','Archived items']]);

function repair(){for(const i of [...db.items,...(db.archive||[])]){i.log=i.log||{};i.sd=i.sd||{};i.days=i.days||[];i.subs=i.subs||[];i.type=i.type==='measure'?'measure':'check';if(i.type==='measure'){i.multi='';i.target=+i.target||1}i.cat=''}}
const render7=render;render=()=>{repair();render7();const m=$('#main');if(!m.querySelector('.card,.slot,.tcard,.rail'))m.querySelectorAll(':scope>p:not(:empty)').forEach(p=>p.style.cssText='text-align:center;margin-top:30vh;color:var(--mute)')};
render();
