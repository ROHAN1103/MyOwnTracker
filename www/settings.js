// settings.js: appearance (theme) and the settings dialog.
const root=document.documentElement,mq=matchMedia('(prefers-color-scheme: light)');
// Resolves "Follow phone" to light or dark, then sets the palette (data-theme), the light/dark mode, the browser colour
// and the Android status-bar icon style. The choice is mirrored to localStorage so boot.js can apply it before first paint.
function theme(){const id=themeById(db.theme)?db.theme:'system',t=themeById(id==='system'?(mq.matches?'light':'dark'):id),mode=t.dark?'dark':'light';
 root.dataset.theme=t.id;root.dataset.mode=mode;
 document.querySelector('meta[name=theme-color]')?.setAttribute('content',t.bg);
 try{localStorage.setItem('daytrack.theme',id+':'+mode)}catch(e){}
 try{P&&Capacitor.Plugins.SystemBars?.setStyle({style:t.dark?'DARK':'LIGHT'})?.catch(()=>{})}catch(e){}}
// The Appearance sheet: one card per theme, applied immediately so the sheet itself previews the choice.
function themesSheet(){const cur=themeById(db.theme)?db.theme:'system';
 const card=t=>{const sys=t.id==='system',bg=sys?'var(--card)':t.bg,ink=sys?'var(--ink)':t.ink,acc=sys?'var(--acc)':t.acc,pc=sys?'var(--bg)':t.card;
  return `<button class="tsw${sys?' sys':''}${t.id===cur?' sel':''}" data-x="settheme" data-v="${t.id}" aria-pressed="${t.id===cur}" style="--tb:${bg};--tc:${pc};--ti:${ink};--ta:${acc}"><span class="prev"><i></i><i></i><u></u></span><b>${esc(t.name)}</b></button>`};
 pop(`<div class="row"><h2 class="grow">Appearance</h2><button data-x="close" class="btn-save icon sm" aria-label="Done">${svg('check')}</button></div><div class="themes">${THEMES.map(card).join('')}</div>`);
 const v=$('#themeval');if(v)v.textContent=themeById(cur).name+' ›'}
mq.addEventListener('change',theme);

const srow=(ic,name,inner,open='<label',close='</label>')=>`${open} class="srow"><span class="tile">${svg(ic)}</span><span class="grow">${name}</span>${inner}${close}`;
const btn=(attr,ic,name)=>srow(ic,name,'',`<button ${attr}`,'</button>'),opts=l=>l.map(([v,t])=>`<option value="${v}">${t}</option>`).join('');
const sgroup=(title,rows)=>`<small>${title}</small><div class="group">${rows.join('')}</div>`;
$('#set').innerHTML=`<div class="row"><button type="button" data-a="shut" class="icon" aria-label="Back">${svg('arrow_back')}</button><h2 class="grow">Settings</h2></div>`+
 sgroup('Look',[srow('palette','Appearance','<span class="val" id="themeval"></span>','<button type="button" data-x="themes"','</button>')])+
 sgroup('Calendar',[srow('event','Week starts on',`<select id="week">${opts(['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'].map((n,k)=>[k,n]))}</select>`),
  srow('today','Schedule start date','<input type="date" id="start">'),srow('alarm','Wake up','<input type="time" id="wake">'),srow('bed','Wind down','<input type="time" id="sleep">')])+
 sgroup('Tasks',[srow('check','Swipe a task right',`<select id="swipeR">${opts(Object.entries(SWIPE).map(([k,v])=>[k,v.label]))}</select>`),srow('redo','Swipe a task left',`<select id="swipeL">${opts(Object.entries(SWIPE).map(([k,v])=>[k,v.label]))}</select>`)])+
 sgroup('Money',[srow('savings','Currency',`<select id="currency">${opts(CURRENCIES.map(c=>[c,c]))}</select>`),srow('lock','Passcode for expenses','<span class="val" id="lockval"></span>','<button type="button" data-x="lockmenu"','</button>')])+
 sgroup('Your data',[btn('data-a="backup"','ios_share','Share backup'),srow('restore','Restore backup','<input type="file" id="restore">'),btn('data-x="archived"','archive','Archived items'),srow('storage','Storage','<span class="val" id="storval"></span>','<button type="button" data-x="storage"','</button>'),btn('data-x="clearsheet"','delete','Clear data')]);
// Clear the file input shortly after use so choosing the same file again fires a change event.
$('#restore').addEventListener('change',e=>setTimeout(()=>e.target.value='',500));
