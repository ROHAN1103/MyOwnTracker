// avoid.js: habits you want to avoid or keep to a minimum (smoking, fast food, scrolling).
// They are ordinary habits with avoid:true (rules in core.js). This file has the Build / Avoid choice when creating a habit,
// the craving sheet and the icons for things to avoid.

// ---- icons (drawn here: a picture of the thing, struck through) ----
const SLASH='<path d="M4 4l16 16" stroke="currentColor" stroke-width="2.2" fill="none" stroke-linecap="round"/>',
 LINE=(d,w=1.6)=>`<path d="${d}" stroke="currentColor" stroke-width="${w}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
Object.assign(ICONS,{
 block:'<path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zM4 12c0-4.42 3.58-8 8-8 1.85 0 3.55.63 4.9 1.69L5.69 16.9C4.63 15.55 4 13.85 4 12zm8 8c-1.85 0-3.55-.63-4.9-1.69L18.31 7.1C19.37 8.45 20 10.15 20 12c0 4.42-3.58 8-8 8z"/>',
 no_smoking:'<path d="M2 15h11v3H2zM14.5 15H16v3h-1.5zM17.5 15H19v3h-1.5zM20.5 15H22v3h-1.5z"/>'+LINE('M17 11c0-2 1.6-2 1.6-4M21 11c0-2 1.2-2 1.2-4')+SLASH,
 no_fastfood:'<path d="M3.5 10.5C3.5 7 7.3 4.5 12 4.5s8.5 2.5 8.5 6zM3 12.5h18V14H3zM4 15.5h16v.8A2.7 2.7 0 0117.3 19H6.7A2.7 2.7 0 014 16.3z"/>'+SLASH,
 no_drinks:'<path d="M6 4h12l-1.3 14.3A2 2 0 0114.7 20H9.3a2 2 0 01-2-1.7z"/>'+SLASH,
 no_alcohol:'<path d="M10 2h4v4.2c0 1 1.6 1.8 1.6 4V20a2 2 0 01-2 2h-3.2a2 2 0 01-2-2V10.2c0-2.2 1.6-3 1.6-4z"/>'+SLASH,
 no_coffee:'<path d="M3.5 7h12.5v6a5 5 0 01-5 5H8.5a5 5 0 01-5-5zM3 20.5h14V22H3z"/>'+LINE('M16 9h1.5a2.5 2.5 0 010 5H16',1.8)+SLASH,
 no_sweets:'<path d="M12 8a4 4 0 100 8 4 4 0 000-8zM2.5 8.5L8 12l-5.5 3.5zM21.5 8.5L16 12l5.5 3.5z"/>'+SLASH,
 no_sugar:LINE('M12 3.2l7.8 3.9v9.8L12 20.8l-7.8-3.9V7.1zM4.5 7.2L12 11l7.5-3.8M12 11v9.6',1.8)+SLASH,
 no_phone:'<path fill-rule="evenodd" d="M8 2h8a2 2 0 012 2v16a2 2 0 01-2 2H8a2 2 0 01-2-2V4a2 2 0 012-2zm.5 2.5v13h7v-13z"/>'+SLASH,
 no_social:'<path d="M4 4h16a1.5 1.5 0 011.5 1.5v10A1.5 1.5 0 0120 17h-8l-5 4v-4H4a1.5 1.5 0 01-1.5-1.5v-10A1.5 1.5 0 014 4z"/>'+SLASH,
 no_gaming:'<path d="M7 7.5h10a5 5 0 015 5v1.5a3 3 0 01-5.2 2L15.3 14H8.7l-1.5 2A3 3 0 012 14v-1.5a5 5 0 015-5zM7.5 10v1.3H6.2v1.4h1.3V14h1.4v-1.3h1.3v-1.4H8.9V10zM16 11a1 1 0 100 2 1 1 0 000-2z"/>'+SLASH,
 no_screen:'<path fill-rule="evenodd" d="M3 4.5h18A1.5 1.5 0 0122.5 6v11a1.5 1.5 0 01-1.5 1.5H3A1.5 1.5 0 011.5 17V6A1.5 1.5 0 013 4.5zM4 7v9.5h16V7zM8 20h8v1.5H8z"/>'+SLASH,
 no_shopping:'<path d="M5.5 8h13l1 12.5h-15z"/>'+LINE('M8.5 8V6.5a3.5 3.5 0 017 0V8',1.8)+SLASH,
 no_spending:LINE('M12 3.2a8.8 8.8 0 100 17.6 8.8 8.8 0 000-17.6zM12 7v10M9.4 9.6h3.8a1.6 1.6 0 010 3.2h-2.6a1.6 1.6 0 000 3.2h3.8',1.8)+SLASH,
 no_late:'<path d="M12.5 3a9 9 0 108.5 12A7.5 7.5 0 0112.5 3z"/>'+SLASH,
});
Object.assign(GROUPS,{Avoid:['block','no_smoking','no_fastfood','no_drinks','no_alcohol','no_coffee','no_sweets','no_sugar','no_phone','no_social','no_gaming','no_screen','no_shopping','no_spending','no_late']});
EMOJI.push(...'🚬 🍔 🍟 🍕 🍺 🍷 🍬 🍩 🍫 🥤 🎮 📺 📱 🛍️ 💸 🎰'.split(' '));

// ---- creating a habit: Yes / No or Measurable, then Build or Avoid ----
let newKind='check';
const opt=(attrs,color,mark,title,sub)=>`<button class="opt" ${attrs} style="--o:${color}"><span class="otile" aria-hidden="true">${mark}</span><span class="otext"><b>${title}</b><small>${sub}</small></span></button>`;
function habitChooser(){pop(`<h2>New habit</h2>${opt('data-q="kind" data-v="check"','#57c278',svg('check'),'Yes / No','Tick it off each day')}${opt('data-q="kind" data-v="measure"','#4aa3f0',svg('bar_chart'),'Measurable','Track numbers, pages or time')}<button data-x="close" class="btn-cancel">Cancel</button>`)}
function aimSheet(kind){newKind=kind;
 pop(`<h2>What is your aim?</h2>${opt('data-x="aim" data-v="build"','#57c278',svg('add'),'Build it','Do it regularly and keep the streak')}${opt('data-x="aim" data-v="avoid"','#e8708f',svg('block'),'Avoid it','Quit it, or keep it to a minimum')}<button data-x="close" class="btn-cancel">Cancel</button>`)}

// ---- craving: a five-minute wait ----
const CRAVING_MS=5*60*1000;let qTimer=0;const stopQTimer=()=>{clearInterval(qTimer);qTimer=0};
$('#pop').addEventListener('close',stopQTimer);
const cravingsIn=(i,pre)=>Object.entries(i.cravings||{}).reduce((s,[k,v])=>k.startsWith(pre)?s+v:s,0);
const plural=(n,w)=>n+' '+w+(n===1?'':'s');
function cravingSheet(id){const i=db.items.find(x=>x.id===id);if(!i)return;const t=today();i.cravings=i.cravings||{};i.cravings[t]=Math.min(1000,(i.cravings[t]||0)+1);save();
 pop(`<div class="row"><h2 class="grow">Hold on</h2><button data-x="close" class="icon sm" aria-label="Close">${svg('close')}</button></div>
  <div class="qbig"><b id="qtimer" role="timer" aria-live="off">5:00</b><span>Cravings usually pass in a few minutes</span></div>
  <p class="muted">Drink some water, take a few slow breaths, or walk around. That is ${plural(cravingsIn(i,t.slice(0,7)),'craving')} logged this month.</p>
  <button class="btn-save wide" data-x="craving-done" data-id="${i.id}">${svg('check')}I got through it</button><button class="wide" data-x="craving-slip" data-id="${i.id}">I slipped</button>`);
 stopQTimer();const end=Date.now()+CRAVING_MS,tick=()=>{const el=$('#qtimer');if(!el){stopQTimer();return}const left=Math.max(0,end-Date.now()),s=Math.ceil(left/1000);
  el.textContent=left?`${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`:'Well done';if(!left)stopQTimer()};
 qTimer=setInterval(tick,500)}

// ---- handlers ([data-x] clicks routed from sheets.js; returns false when not ours) ----
function avoidAct(x,v,id){
 switch(x){
  case 'newhabit':habitChooser();return true;
  case 'aim':$('#pop').close();open(null);F().type.value=newKind;F().avoid.checked=v==='avoid';sync();if(wizard&&step===1)goal();return true;
  case 'craving':cravingSheet(id);return true;
  case 'craving-done':{const i=db.items.find(z=>z.id===id);stopQTimer();$('#pop').close();toast(i?`Craving beaten. ${plural(cravingsIn(i,today().slice(0,7)),'craving')} this month.`:'Well done');return true}
  case 'craving-slip':{const i=db.items.find(z=>z.id===id);stopQTimer();$('#pop').close();if(i)undoable('Logged. Keep going.',()=>{i.log[today()]=val(i,today())+1},8000);return true}
 }
 return false}
