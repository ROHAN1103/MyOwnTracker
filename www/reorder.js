// reorder.js: press and hold a task in the Tasks timeline, then drag it to a new place. Dropping on another day moves it there.
// (The Move up / Move down buttons in the task menu do the same job without dragging.)
(function(){
 const HOLD=380,SLOP=16;   // a finger always drifts a little while it holds: allow 16px before it counts as a scroll or swipe
 let p=null,drag=null,raf=0,until=0;
 const eligible=w=>!!w&&w.dataset.open==='1'&&tab==='Tasks'&&view==='Timeline';
 const inside=(r,x,y)=>x>=r.left&&x<=r.right&&y>=r.top&&y<=r.bottom;
 document.addEventListener('contextmenu',e=>{if(e.target.closest?.('.swipe'))e.preventDefault()});     // no text-selection menu on a long press
 document.addEventListener('touchmove',e=>{if(drag)e.preventDefault()},{passive:false});                  // keep the page still under the finger
 // The tap that ends a drag must not also open the task.
 document.addEventListener('click',e=>{if(performance.now()<until&&e.target.closest?.('.swipe')){e.stopImmediatePropagation();e.preventDefault()}},true);
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&drag){e.stopPropagation();finish(null,true)}},true);

 document.addEventListener('pointerdown',e=>{if(drag)return;const w=e.target.closest?.('.swipe');if(!eligible(w)||(e.pointerType==='mouse'&&e.button!==0))return;
  p={w,x:e.clientX,y:e.clientY,id:e.pointerId,timer:0};
  if(e.target.closest('[data-grip]')){e.preventDefault();begin();return}      // the grip starts a drag at once, no hold needed
  p.timer=setTimeout(begin,HOLD)});
 document.addEventListener('pointermove',e=>{
  if(drag){if(e.pointerId===drag.id)move(e);return}
  if(p&&e.pointerId===p.id&&Math.hypot(e.clientX-p.x,e.clientY-p.y)>SLOP){clearTimeout(p.timer);p=null}});      // moved too soon: it is a swipe or a scroll
 document.addEventListener('pointerup',e=>{if(p&&e.pointerId===p.id){clearTimeout(p.timer);p=null}if(drag&&e.pointerId===drag.id)finish(e,false)});
 document.addEventListener('pointercancel',e=>{if(p&&e.pointerId===p.id){clearTimeout(p.timer);p=null}if(drag&&e.pointerId===drag.id)finish(e,true)});

 function begin(){const s=p;p=null;if(!s)return;dragActive=true;
  drag={w:s.w,id:s.id,x0:s.x,y0:s.y,x:s.x,y:s.y,sy0:scrollY,orig:s.w.getBoundingClientRect(),target:null,host:null,after:false,line:document.createElement('div')};
  drag.line.className='dropline';document.body.append(drag.line);drag.w.classList.add('lifting');try{drag.w.setPointerCapture(s.id)}catch(_){}
  document.body.classList.add('dragging-task');tick()}
 // Scroll the page when the finger nears the top or bottom edge.
 function tick(){if(!drag)return;const y=drag.y;if(y<90)scrollBy(0,-14);else if(y>innerHeight-120)scrollBy(0,14);place(drag.x,drag.y);drawLine();raf=requestAnimationFrame(tick)}
 // The line sits on the edge of the item the card would land next to (kept in place while the page scrolls).
 function drawLine(){const l=drag.line;if(!drag.host){l.style.display='none';return}const r=drag.host.getBoundingClientRect();l.style.cssText=`display:block;left:${r.left}px;width:${r.width}px;top:${(drag.after?r.bottom+2:r.top-4)}px`}
 function place(x,y){if(!drag)return;drag.w.style.transform=`translate(${x-drag.x0}px,${y-drag.y0+(scrollY-drag.sy0)}px) scale(1.02)`}
 function move(e){drag.x=e.clientX;drag.y=e.clientY;place(drag.x,drag.y);locate(drag.x,drag.y)}
 // Works out where the card would land: before or after the item under the finger, or at the end of the day under it.
 function locate(x,y){document.querySelectorAll('.rail.droptarget').forEach(r=>r.classList.remove('droptarget'));
  const own=drag.orig,el=document.elementFromPoint(x,y),rail=el?.closest('.rail[data-day]');let t=null,host=null,after=false;
  if(rail&&!inside(own,x,y)){
   const cards=[...rail.querySelectorAll('.tcard[data-ref]')].filter(c=>c.dataset.ref!==drag.w.dataset.id&&c.closest('.swipe')?.dataset.open!=='0'&&c.getBoundingClientRect().height>0);
   if(cards.length){let best=null,bd=Infinity;for(const c of cards){const r=c.getBoundingClientRect(),d=Math.abs(y-(r.top+r.height/2));if(d<bd){bd=d;best=c}}
    const r=best.getBoundingClientRect();after=y>r.top+r.height/2;host=best.closest('.swipe')||best;t={day:rail.dataset.day,refId:best.dataset.ref,after}}
   else{host=rail.querySelector('.glass > p')||rail.querySelector('.glass');after=false;t={day:rail.dataset.day,refId:null,after:false}}
   rail.classList.add('droptarget')}
  drag.host=host;drag.after=after;drag.target=t;drawLine()}
 function finish(e,cancel){const d=drag;if(!d)return;drag=null;dragActive=false;cancelAnimationFrame(raf);until=performance.now()+400;
  document.body.classList.remove('dragging-task');d.line.remove();d.w.classList.remove('lifting');d.w.style.transform='';
  document.querySelectorAll('.rail.droptarget').forEach(r=>r.classList.remove('droptarget'));
  if(cancel||!d.target)return;
  const i=db.items.find(x=>x.id===d.w.dataset.id),ref=d.target.refId?db.items.find(x=>x.id===d.target.refId):null,day=d.target.day;if(!i)return;
  const err=dropError(i,day);if(err)return toast(err);
  undoable(day===i.date?'Reordered':'Moved to '+fmt(day),()=>dropTask(i,day,ref,d.target.after),10000)}
})();
