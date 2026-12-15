const top8=t=>add(monday(t),-42);
cell=(i,d,text)=>d>today()?'<span class="e"></span>':`<button data-a="${i.type==='measure'?'set':'tick'}" ${at(i,d)} class="${done(i,d)?'done':''} ${d===today()?'now':''}" aria-label="${fmt(d)}">${text}</button>`;
const unit8=(i,n)=>`${+n.toFixed(1)}<i>${esc(i.unit)}</i>`;
habit=i=>{const t=today(),m=i.type==='measure',mon=monday(t),days=W.map((_,k)=>fmt(add(mon,k),{weekday:'short'}));let ctl='',body,info=streak(i);
 if(sub!=='Weekly')ctl=`<button data-a="minus" ${at(i,t)}>−</button><button data-a="${m?'plus':'tick'}" ${at(i,t)}>${m?'+':'✓'}</button>`;
 if(sub==='Measure'){const ws=[6,5,4,3,2,1,0].map(n=>add(mon,-7*n));
  body=`<div class="g" style="grid-template-columns:28px repeat(7,minmax(0,1fr))"><span></span>${ws.map(w=>`<small>${fmt(w)}</small>`).join('')}${days.map((n,k)=>`<small>${n}</small>`+ws.map(w=>{const d=add(w,k);return cell(i,d,unit8(i,val(i,d)))}).join('')).join('')}<small>Total</small>${ws.map(w=>`<b>${unit8(i,W.reduce((s,_,k)=>s+val(i,add(w,k)),0))}</b>`).join('')}</div>`}
 else if(sub==='Tick'){const first=add(mon,-133);let prev='';
  body=`<div class="hm2"><small></small>${W.map((_,k)=>`<small>${k%2?'':fmt(add(mon,k),{weekday:'narrow'})}</small>`).join('')}${Array.from({length:20},(_,c)=>{const w=add(first,c*7),mo=fmt(w,{month:'short'}),start=mo!==prev;const head=start&&c<19||c===0?mo:'';prev=mo;
   return `<small>${head}</small>`+W.map((_,k)=>{const d=add(w,k);return d>t?'<span></span>':`<button data-a="tick" ${at(i,d)} class="${done(i,d)?'done':''} ${d===t?'now':''} ${start&&c?'ms':''}" aria-label="${fmt(d)}"></button>`}).join('')}).join('')}</div>`}
 else{info+=` · ${count(i,t)}/${i.repeat==='week'?i.times:i.repeat==='days'?i.days.length:7} this week`;
  body=`<div class="rule"></div><div class="g" style="grid-template-columns:repeat(7,minmax(0,1fr));gap:6px;margin-top:8px">${days.map(n=>`<small>${n}</small>`).join('')}${W.map((_,k)=>{const d=add(mon,k);return cell(i,d,m?unit8(i,val(i,d)):done(i,d)?'✓':'&nbsp;')}).join('')}</div>`}
 return `<div class="card" style="--c:${i.color}"><div class="row"><span class="ico">${esc(i.icon)}</span><div class="grow" data-a="edit" data-id="${i.id}"><b>${esc(i.title)}</b><br><small>🔥 ${info}</small></div>${ctl}</div>${body}</div>`};

const goal8=goal;goal=()=>{goal8();const w=$('#wd'),p=$('#goal [data-days]')?.parentElement;w.querySelector('.presets')?.remove();if(p){p.className='presets';w.append(p)}};

const TILE={date:['event','#57c278'],time:['schedule','#57c278'],remind:['notifications_active','#57c278'],repeat:['repeat','#4aa3f0'],list:['layers','#2fb6a8'],priority:['outlined_flag','#9B9B9B'],type:['track_changes','#9B9B9B'],target:['track_changes','#9B9B9B'],unit:['straighten','#9B9B9B'],notes:['notes','#57c278']},FL=['#9B9B9B','#3ea6ff','#ffa726','#ef5350'];
const tile=(n,c)=>`<span class="tile8" style="--t:${c}">${svg(n)}</span>`;
for(const [n,[ic,c]] of Object.entries(TILE))if(n!=='time')F3()[n].closest('label').insertAdjacentHTML('afterbegin',tile(ic,c));
new MutationObserver(()=>{const t=$('#timebtn');if(!t.querySelector('.tile8'))t.insertAdjacentHTML('afterbegin',tile(...TILE.time))}).observe($('#timebtn'),{childList:true});
const flagTile=()=>{const v=+F3().priority.value||0,t=F3().priority.closest('label').querySelector('.tile8');t.style.setProperty('--t',FL[v]);t.innerHTML=svg(v?'flag':'outlined_flag')};
form.addEventListener('change',e=>{if(e.target.name==='priority')flagTile()});
const choose8=choose;choose=c=>{choose8(c);if(c.name==='priority')$('#opt').querySelectorAll('.o').forEach(o=>{const v=+o.dataset.v||0;o.firstElementChild.style.color=FL[v];o.firstElementChild.innerHTML=svg(v?'flag':'outlined_flag')})};

sec(2).insertAdjacentHTML('afterend','<div id="extras"></div>');$('#extras').append($('.sublist'),notesLab);
const open8=open;open=(i,...a)=>{open8(i,...a);const habitForm=i?i.repeat!=='once':tab==='Habits',rep=F3().repeat.closest('label');
 habitForm?sec(1).insertBefore(rep,$('#wd')):sec(2).insertBefore(rep,F3().list.closest('.row'));
 if(!i){F3().color.value=COLORS[1+db.items.length%7];preview()}flagTile();enhance()};
render();
