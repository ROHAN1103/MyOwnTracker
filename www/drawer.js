// drawer.js: the ☰ menu. Collapsible groups (the open/closed state is remembered) with shortcuts to every tool.
document.body.insertAdjacentHTML('beforeend','<dialog id="drawer" aria-label="Menu"></dialog>');
const DRAWER_KEY='daytrack.drawer';
const drawerState=()=>{try{return JSON.parse(localStorage.getItem(DRAWER_KEY))||{tools:true}}catch(e){return {tools:true}}};
function drawerSheet(){const st=drawerState(),todayM=moneyStats(today(),today()),t=db.timer;
 const item=(k,ic,label,note='',attr='data-x')=>`<button ${attr}="${k}" class="ditem">${svg(ic)}<span class="grow">${label}</span>${note?`<small>${esc(note)}</small>`:''}</button>`;
 const group=(id,title,items)=>`<details class="dgroup" data-g="${id}"${st[id]?' open':''}><summary>${title}</summary>${items.join('')}</details>`;
 $('#drawer').innerHTML=`<div class="row"><h2 class="grow">Daytrack</h2><button data-x="close-drawer" class="icon sm" aria-label="Close menu">${svg('close')}</button></div>`+
  group('tools','Tools',[item('d-timer','timer','Timer',t?clockText(timerMs(t))+(t.running?'':' · paused'):''),item('d-money','savings','Expenses',todayM.out&&!db.lock?'Today '+moneyFmt(todayM.out):db.lock?'Locked':''),item('d-export','ios_share','Export expenses (CSV)'),item('d-card','ios_share','Today card')])+
  group('plan','Plan and tasks',[item('d-goals','flag','Goals',db.goals.filter(g=>!g.done).length?db.goals.filter(g=>!g.done).length+' active':''),item('templates','add','Starter habits'),item('archived','archive','Archived items')])+
  group('app','App and data',[item('themes','palette','Appearance'),item('backup','ios_share','Share backup','','data-a'),item('settings','settings','Settings','','data-a')]);
 if(!$('#drawer').open)$('#drawer').showModal()}
// Remember which groups are open, and close on a tap outside the panel.
$('#drawer').addEventListener('toggle',e=>{const g=e.target.closest?.('.dgroup');if(!g)return;const st=drawerState();st[g.dataset.g]=g.open;try{localStorage.setItem(DRAWER_KEY,JSON.stringify(st))}catch(_){}},true);
$('#drawer').addEventListener('click',e=>{if(e.target===$('#drawer'))$('#drawer').close()});

// Keeps the open tool screens and the header timer chip up to date after any change (called at the end of render()).
function sheetsRefresh(){timerTick();if($('#goalpg').open&&typeof goalDetail==='function')goalDetail(GS.id);if($('#timer').open)timerSheet();if($('#money').open)moneyRender();
 const pp=document.querySelector('#pop [data-plan]');if(pp&&$('#pop').open)planSheet(pp.dataset.plan)}
