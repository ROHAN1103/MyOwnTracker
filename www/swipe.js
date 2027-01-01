// swipe.js: swipe gestures on task cards. What each direction does is chosen in Settings (db.swipeR, db.swipeL).
// The same actions are always available from the card's menu, so nothing depends on the gesture.
function swipeAct(i,d,a){const t=today();
 if(a==='complete'){if(done(i,d))return undoable('Marked not done',()=>{i.log[d]=0});
  const early=d>t;return undoable(early?'Done today':isRecurring(i)?'Done. Next: '+fmt(nextDate(i)):'Done',()=>early?doneToday(i):complete(i,d))}
 if(a==='next'){const to=add(i.date,1);return undoable('Moved to '+fmt(to),()=>rescheduleTo(i,to))}
 if(a==='archive')return undoable('Archived',()=>{db.archive.push(i);db.items=db.items.filter(z=>z!==i)},10000);
 if(a==='delete')return undoable('Deleted',()=>{db.items=db.items.filter(z=>z!==i)},10000)}

let dragActive=false;   // set by reorder.js while a task is being dragged
(function(){
 const COMMIT=96,MAX=150;let st=null,swallow={w:null,until:0};
 const action=(dx,w)=>w?.dataset.step?(dx>0?db.stepSwipeR:db.stepSwipeL):dx>0?db.swipeR:db.swipeL,live=a=>!!a&&a!=='none';
 // A drag must not also count as a tap on the card it moved (taps elsewhere, such as the Undo button, are never blocked).
 document.addEventListener('click',e=>{if(performance.now()<swallow.until&&swallow.w&&e.target.closest?.('.swipe')===swallow.w){e.stopImmediatePropagation();e.preventDefault()}},true);
 document.addEventListener('pointerdown',e=>{if(dragActive)return;const w=e.target.closest?.('.swipe');if(!w||(e.pointerType==='mouse'&&e.button!==0))return;
  st={w,card:w.querySelector('.tcard'),x:e.clientX,y:e.clientY,id:e.pointerId,on:false,dx:0}});
 document.addEventListener('pointermove',e=>{if(dragActive){st=null;return}if(!st||e.pointerId!==st.id)return;const dx=e.clientX-st.x,dy=e.clientY-st.y;
  if(!st.on){if(Math.abs(dy)>12&&Math.abs(dy)>Math.abs(dx)){st=null;return}            // a vertical scroll, not a swipe
   if(Math.abs(dx)>10&&Math.abs(dx)>Math.abs(dy)*1.4){st.on=true;st.w.classList.add('dragging');try{st.w.setPointerCapture(e.pointerId)}catch(_){}}else return}
  const on=live(action(dx,st.w)),x=Math.max(-MAX,Math.min(MAX,on?dx:dx*.15));st.dx=x;      // no action set for that side: only a little resistance
  st.card.style.transform=`translateX(${x}px)`;st.w.dataset.dir=dx>0?'right':'left';st.w.classList.toggle('ready',on&&Math.abs(x)>=COMMIT)});
 function finish(e,cancelled){if(!st||e.pointerId!==st.id)return;const s=st;st=null;if(!s.on)return;
  swallow={w:s.w,until:performance.now()+350};s.w.classList.remove('dragging');
  const a=action(s.dx,s.w),go=!cancelled&&live(a)&&Math.abs(s.dx)>=COMMIT;
  if(!go){s.card.style.transform='';s.w.classList.remove('ready');delete s.w.dataset.dir;return}
  s.card.style.transform=`translateX(${s.dx>0?'110%':'-110%'})`;                       // slide away, then do it
  setTimeout(()=>{if(s.w.dataset.step)return goalStepSwipe(s.w.dataset.step,a);const i=db.items.find(z=>z.id===s.w.dataset.id);if(i)swipeAct(i,s.w.dataset.d,a);else render()},170)}
 document.addEventListener('pointerup',e=>finish(e,false));
 document.addEventListener('pointercancel',e=>finish(e,true));
})();
