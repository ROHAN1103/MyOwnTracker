// daycard.js: a picture of one day's timeline, with finished and open items marked, to share or save.
// Drawn on a canvas (no libraries, no network). dayModel() decides what is on the card; renderDayCard() draws it.

// ---- what goes on the card ----
function dayModel(d,{habits=true}={}){
 const items=db.items.filter(i=>due(i,d)&&(habits||i.repeat==='once'));
 const row=i=>{const sub=(i.subs||[]).length?`${i.subs.filter(s=>i.sd[d+'|'+s]).length}/${i.subs.length} steps`:'';
  const amount=i.type==='measure'?`${+val(i,d).toFixed(1)}/${i.target} ${i.unit||''}`.trim():i.multi?`${val(i,d)}/${i.target}`:'';
  return {id:i.id,time:i.time||'',end:i.time&&+i.dur?clock(mins(i.time)+ +i.dur):'',title:i.title,icon:i.icon,color:i.color,habit:i.repeat!=='once',
   state:i.note?'note':done(i,d)?'done':'open',meta:[+i.dur?length(+i.dur):'',sub,amount].filter(Boolean).join(' · ')}};
 const anchor=(a,title,icon,time)=>({time,title,icon,color:'#9B9B9B',a,anchor:true,state:db.anchors[d+a]?'done':'open',meta:'',end:''});
 const timeline=[anchor('wake','Wake up','i:alarm',db.wake),...items.filter(i=>i.time).map(row),anchor('sleep','Wind down','i:dark_mode',db.sleep)].sort((a,b)=>pos(a)-pos(b));
 const untimed=items.filter(i=>!i.time).map(row),any=untimed.filter(r=>!r.habit),hab=untimed.filter(r=>r.habit);
 const counted=[...timeline.filter(r=>!r.anchor),...any,...hab].filter(r=>r.state!=='note');
 return {day:d,timeline,any,hab,total:counted.length,done:counted.filter(r=>r.state==='done').length}}

// The same day as plain text (used by "Share as text").
function dayText(d){const m=dayModel(d),mark=r=>r.state==='done'?'✓':r.state==='note'?'•':'○';
 return [fmt(d,{weekday:'long',day:'numeric',month:'long'})+(m.total?` · ${m.done}/${m.total} done`:''),
  ...m.timeline.filter(r=>!r.anchor).map(r=>`${mark(r)} ${r.time} ${r.title}`),...m.any.map(r=>`${mark(r)} ${r.title}`),...m.hab.map(r=>`${mark(r)} ${r.title} (habit)`)].join('\n')}

// ---- colours ----
const hexRGB=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),rgbHex=c=>'#'+c.map(v=>Math.round(v).toString(16).padStart(2,'0')).join('');
const mix=(a,b,t)=>{const x=hexRGB(a),y=hexRGB(b);return rgbHex(x.map((v,k)=>v*t+y[k]*(1-t)))};   // t of a, the rest of b
function cardPalette(id){const th=themeById(id==='current'?(db.theme==='system'?(matchMedia('(prefers-color-scheme: light)').matches?'light':'dark'):db.theme):id)||themeById('dark');
 return {bg:th.bg,card:th.card,ink:th.ink,mute:mix(th.ink,th.bg,.62),line:mix(th.ink,th.bg,.16),acc:th.acc,good:th.dark?'#52c07f':'#21894d',onGood:th.dark?'#07210f':'#ffffff'}}

// ---- drawing ----
const CARD_W=1080,CARD_PAD=56,CARD_MAX_ROWS=28;
const pathsOf=name=>[...(ICONS[name]||'').matchAll(/ d="([^"]+)"/g)].map(m=>m[1]);
function drawGlyph(ctx,icon,cx,cy,size,color){
 if(icon?.startsWith('i:')){ctx.save();ctx.translate(cx-size/2,cy-size/2);ctx.scale(size/24,size/24);ctx.fillStyle=color;for(const p of pathsOf(icon.slice(2)))ctx.fill(new Path2D(p));ctx.restore()}
 else{ctx.save();ctx.font=`${size*.9}px sans-serif`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=color;ctx.fillText(icon||'⭐',cx,cy+size*.04);ctx.restore()}}
function roundRect(ctx,x,y,w,h,r){ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath()}
// Breaks text into at most `max` lines that fit `width`, ending the last one with … when it is cut.
function wrapText(ctx,text,width,max){const words=String(text).split(/\s+/).filter(Boolean),lines=[];let cur='';
 for(const w of words){const t=cur?cur+' '+w:w;if(ctx.measureText(t).width<=width||!cur)cur=t;else{lines.push(cur);cur=w}}
 if(cur)lines.push(cur);if(lines.length>max){lines.length=max;let l=lines[max-1];while(l.length>1&&ctx.measureText(l+'…').width>width)l=l.slice(0,-1);lines[max-1]=l+'…'}
 return lines}
function drawStatus(ctx,state,cx,cy,P){const r=30;ctx.save();
 if(state==='done'){ctx.fillStyle=P.good;ctx.beginPath();ctx.arc(cx,cy,r,0,7);ctx.fill();drawGlyph(ctx,'i:check',cx,cy,34,P.onGood)}
 else if(state==='note'){drawGlyph(ctx,'i:notes',cx,cy,34,P.mute)}
 else{ctx.lineWidth=5;ctx.strokeStyle=mix(P.ink,P.bg,.4);ctx.beginPath();ctx.arc(cx,cy,r-2.5,0,7);ctx.stroke()}
 ctx.restore()}

// Lays out (and, when draw is true, paints) the whole card. Returns the height used.
function paintCard(ctx,m,P,draw){const W=CARD_W,pad=CARD_PAD,F=(w,s)=>`${w} ${s}px RS, system-ui, sans-serif`;let y=pad;
 if(draw){ctx.fillStyle=P.bg;ctx.fillRect(0,0,W,1e5)}      // background (the canvas is cropped to the height afterwards)
 // header: weekday, date, and a progress ring
 const d=m.day;ctx.textBaseline='alphabetic';
 if(draw){ctx.fillStyle=P.ink;ctx.font=F(700,76);ctx.fillText(fmt(d,{weekday:'long'}),pad,y+66);ctx.fillStyle=P.mute;ctx.font=F(400,38);ctx.fillText(fmt(d,{day:'numeric',month:'long',year:'numeric'}),pad,y+122)}
 if(draw&&m.total){const cx=W-pad-84,cy=y+72,r=70;ctx.lineWidth=18;ctx.lineCap='round';ctx.strokeStyle=P.line;ctx.beginPath();ctx.arc(cx,cy,r,0,7);ctx.stroke();
  if(m.done){ctx.strokeStyle=P.good;ctx.beginPath();ctx.arc(cx,cy,r,-Math.PI/2,-Math.PI/2+Math.PI*2*m.done/m.total);ctx.stroke()}
  ctx.fillStyle=P.ink;ctx.font=F(700,40);ctx.textAlign='center';ctx.fillText(`${m.done}/${m.total}`,cx,cy+10);ctx.font=F(400,22);ctx.fillStyle=P.mute;ctx.fillText('done',cx,cy+38);ctx.textAlign='left'}
 y+=170;if(draw){ctx.fillStyle=P.line;ctx.fillRect(pad,y,W-2*pad,3)}y+=40;
 // rows
 let n=0,more=0;const room=()=>n<CARD_MAX_ROWS;
 const card=(r,x0,withTime)=>{if(!room()){more++;return}n++;
  const x1=W-pad,w=x1-x0,tx=x0+138,maxW=x1-tx-100;ctx.font=F(600,36);const lines=wrapText(ctx,r.title,maxW,2),mh=r.meta?36:0,h=Math.max(124,34+lines.length*46+mh+30),cy=y+h/2;
  if(draw){
   if(withTime){ctx.textAlign='right';ctx.fillStyle=P.ink;ctx.font=F(700,34);ctx.fillText(r.time,pad+130,cy+(r.end?-2:12));if(r.end){ctx.fillStyle=P.mute;ctx.font=F(400,26);ctx.fillText(r.end,pad+130,cy+34)}ctx.textAlign='left';
    ctx.fillStyle=r.state==='done'?P.good:mix(P.ink,P.bg,.35);ctx.beginPath();ctx.arc(pad+172,cy,10,0,7);ctx.fill()}
   ctx.fillStyle=P.card;roundRect(ctx,x0,y,w,h,28);ctx.fill();
   ctx.save();roundRect(ctx,x0,y,w,h,28);ctx.clip();ctx.fillStyle=r.color||P.acc;ctx.fillRect(x0,y,12,h);ctx.restore();
   ctx.fillStyle=mix(r.color||P.acc,P.card,.2);ctx.beginPath();ctx.arc(x0+72,cy,36,0,7);ctx.fill();drawGlyph(ctx,r.icon,x0+72,cy,40,r.color||P.acc);
   const done=r.state==='done';ctx.fillStyle=done?P.mute:P.ink;ctx.font=F(600,36);
   lines.forEach((l,k)=>{const ly=y+34+k*46+34;ctx.fillText(l,tx,ly);if(done){const lw=ctx.measureText(l).width;ctx.fillRect(tx,ly-12,lw,3)}});
   if(r.meta){ctx.fillStyle=P.mute;ctx.font=F(400,27);ctx.fillText(r.meta,tx,y+34+lines.length*46+30)}
   drawStatus(ctx,r.state,x1-60,cy,P)}
  y+=h+18};
 const heading=t=>{if(!room())return;y+=10;if(draw){ctx.fillStyle=P.mute;ctx.font=F(700,26);ctx.fillText(t.split('').join(String.fromCharCode(8202)),pad,y+22)}y+=48};
 // timeline with its vertical line
 const y0=y;for(const r of m.timeline)card(r,pad+210,true);
 if(draw&&n>1){ctx.fillStyle=P.line;ctx.fillRect(pad+170,y0+40,4,Math.max(0,y-y0-110))}      // drawn after the cards: thin, behind nothing important
 if(m.any.length){heading('ANY TIME');for(const r of m.any)card(r,pad,false)}
 if(m.hab.length){heading('HABITS');for(const r of m.hab)card(r,pad,false)}
 if(more){if(draw){ctx.fillStyle=P.mute;ctx.font=F(500,30);ctx.fillText(`+ ${more} more`,pad,y+30)}y+=60}
 // footer
 y+=24;if(draw){ctx.fillStyle=P.line;ctx.fillRect(pad,y,W-2*pad,3);ctx.fillStyle=P.mute;ctx.font=F(600,28);ctx.fillText('Daytrack',pad,y+58);ctx.textAlign='right';ctx.font=F(400,26);ctx.fillText('Made with Daytrack',W-pad,y+58);ctx.textAlign='left'}
 return y+100}

// Returns a canvas with the day drawn on it. opts: {theme:'current'|theme id, habits:true|false}
async function renderDayCard(d,{theme='current',habits=true}={}){
 try{await Promise.all([document.fonts.load('600 36px RS'),document.fonts.load('700 36px RS'),document.fonts.load('400 36px RS')])}catch(e){}
 const m=dayModel(d,{habits}),P=cardPalette(theme);
 const probe=document.createElement('canvas').getContext('2d'),H=Math.ceil(paintCard(probe,m,P,false));
 const c=document.createElement('canvas');c.width=CARD_W;c.height=H;paintCard(c.getContext('2d'),m,P,true);return c}

// ---- sharing ----
async function shareImage(url,name){const b64=url.split(',')[1];
 if(P){try{const r=await P.Filesystem.writeFile({path:name,data:b64,directory:'CACHE'});await P.Share.share({files:[r.uri]})}catch(e){if(!/cancel/i.test(e.message))alert('Sharing failed.')}return}
 const bin=atob(b64),u=new Uint8Array(bin.length);for(let k=0;k<bin.length;k++)u[k]=bin.charCodeAt(k);const file=new File([u],name,{type:'image/png'});
 if(navigator.canShare?.({files:[file]})){try{await navigator.share({files:[file]});return}catch(e){if(e.name==='AbortError')return}}
 const a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove()}

// ---- the "Share day" sheet: preview, options, share ----
document.body.insertAdjacentHTML('beforeend','<dialog id="share" aria-label="Share day"></dialog>');
let cardOpts={theme:'current',habits:true},cardDay='',cardUrl='';
async function dayCardSheet(d){cardDay=d;const dlg=$('#share');
 dlg.innerHTML=`<div class="row"><h2 class="grow">Share this day</h2><button data-x="close-share" class="icon sm" aria-label="Close">${svg('close')}</button></div>
  <div class="seg" role="group" aria-label="Card colours">${[['current','Current'],['light','Light'],['dark','Dark']].map(([v,t])=>`<button data-x="cardtheme" data-v="${v}" class="${cardOpts.theme===v?'sel':''}" aria-pressed="${cardOpts.theme===v}">${t}</button>`).join('')}</div>
  <label class="check"><input type="checkbox" id="cardhabits" ${cardOpts.habits?'checked':''}> Include habits</label>
  <div class="cardprev"><img id="cardimg" alt="Preview of the day card" hidden><p id="cardwait">Drawing…</p></div>
  <div class="cardbtns"><button class="btn-save" data-x="cardshare">${svg('ios_share')}${P?'Share or save':'Share'}</button>${P?'':`<button data-x="carddl">Download</button>`}<button data-x="cardtext">Share as text</button></div>`;
 if(!dlg.open)dlg.showModal();
 const c=await renderDayCard(d,cardOpts);cardUrl=c.toDataURL('image/png');const img=$('#cardimg');if(img){img.src=cardUrl;img.hidden=false;$('#cardwait').hidden=true}}
