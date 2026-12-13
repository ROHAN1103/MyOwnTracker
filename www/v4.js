const COLORS=['#D0C8B6','#f47c7c','#ffa06b','#78b0ff','#a18cff','#d28aff','#78d8a0','#66d9e0'];
const EMOJI='😊 💪 🏃 🚴 🧘 🏊 ⚽ 🏸 🥗 🍎 🍳 ☕ 💧 💊 😴 🛌 📚 📘 ✍️ 📝 💻 🧠 🎓 🗣️ ♟️ 🧩 🎵 🎸 🎨 📷 🌱 🌞 🌙 🙏 ❤️ ⭐ 🔥 💡 💰 🏠 🧹 🐶 📞 👨‍👩‍👧 🎯 ⏰ ✅ 🚭 📵'.split(' ');
const svg=n=>`<svg class="ic" viewBox="0 0 24 24">${ICONS[n]||ICONS.star}</svg>`,glyph=v=>v?.startsWith('i:')?svg(v.slice(2)):esc(v||'⭐');
const custom=c=>COLORS.slice(1).includes(c);
document.body.insertAdjacentHTML('beforeend','<dialog id="icons"></dialog>');
let kind='i';
function preview(){const f=F3(),b=$('#iconbtn');b.innerHTML=`<span class="ico">${glyph(f.icon.value)}</span><b>Icon and colour</b>`;custom(f.color.value)?b.style.setProperty('--c',f.color.value):b.style.removeProperty('--c')}
function picker(){const f=F3(),cur=f.icon.value,c=custom(f.color.value)?f.color.value:COLORS[0],top=$('#icons').scrollTop;
 const cell=(v,h)=>`<button type="button" data-p="icon" data-v="${v}" class="${v===cur?'sel':''}" aria-label="${v.replace('i:','')}">${h}</button>`;
 $('#icons').style.setProperty('--tint',c);
 $('#icons').innerHTML=`<div class="row"><h2 class="grow">Choose icon style</h2><button data-p="close">✓</button></div><div class="seg">${[['i','Icons'],['e','😊 Emojis']].map(([k,t])=>`<button data-p="kind" data-v="${k}" class="${k===kind?'sel':''}">${t}</button>`).join('')}</div>`+(kind==='i'?`<div class="sw">${COLORS.map(x=>`<button data-p="color" data-v="${x}" style="background:${x}" class="${x===c?'sel':''}" aria-label="Colour ${x}"></button>`).join('')}</div>`+Object.entries(GROUPS).map(([g,l])=>`<h3>${g} <small>${l.length}</small></h3><div class="icons">${l.map(n=>cell('i:'+n,svg(n))).join('')}</div>`).join(''):`<div class="icons">${EMOJI.map(e=>cell(e,e)).join('')}</div>`);
 $('#icons').scrollTop=top}
document.addEventListener('click',e=>{if(e.target.closest('[data-x=icons]')){kind=F3().icon.value.startsWith('i:')||!F3().icon.value?'i':'e';picker();$('#icons').showModal();return}
 const b=e.target.closest('[data-p]');if(!b)return;const {p,v}=b.dataset;if(p==='close')return $('#icons').close();if(p==='kind')kind=v;else F3()[p].value=v;picker();preview()},true);
const open3=open;open=(i,...a)=>{open3(i,...a);if(!i)F3().icon.value='i:star';$('#ft').textContent=(i?'Edit ':'New ')+(i?(i.repeat==='once'?'task':'habit'):tab==='Habits'?'habit':'task');preview()};
const render3=render;render=()=>{render3();
 document.querySelectorAll('.card,.slot').forEach(el=>{const i=db.items.find(z=>z.id===el.querySelector('[data-id]')?.dataset.id),s=el.querySelector('.ico,.pill');
  if(i&&custom(i.color)){el.style.setProperty('--c',i.color,'important');s.classList.add('tint')}
  const t=i?i.icon:{'⏰':'i:alarm','🌙':'i:dark_mode'}[s.textContent];if(t)s.innerHTML=glyph(t)})};
render();
