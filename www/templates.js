// templates.js: starter habits offered on first launch and from the empty Habits screen. Everything is built in; nothing is fetched.
const TEMPLATES=[
 {title:'Drink water',icon:'i:water_drop',color:'#78b0ff',detail:'8 glasses a day',type:'check',multi:'1',target:8,repeat:'daily'},
 {title:'Exercise',icon:'i:fitness_center',color:'#78d8a0',detail:'3 times a week',type:'check',repeat:'week',times:3},
 {title:'Read',icon:'i:menu_book',color:'#a18cff',detail:'10 pages a day',type:'measure',unit:'pages',target:10,repeat:'daily'},
 {title:'Walk',icon:'i:directions_walk',color:'#ffa06b',detail:'30 minutes a day',type:'measure',unit:'min',target:30,repeat:'daily'},
 {title:'Meditate',icon:'i:self_improvement',color:'#d28aff',detail:'Once a day',type:'check',repeat:'daily'},
 {title:'Journal',icon:'i:edit',color:'#f47c7c',detail:'Once a day',type:'check',repeat:'daily'},
 {title:'Sleep on time',icon:'i:bed',color:'#66d9e0',detail:'Once a day',type:'check',repeat:'daily'},
];
function templatesSheet(){pop(`<div class="row"><h2 class="grow">Start with a few habits</h2><button data-x="close" class="icon sm" aria-label="Close">${svg('close')}</button></div><p><small>Tick the ones you want. You can change or delete them later.</small></p>
 <div class="tpl">${TEMPLATES.map((t,k)=>`<label class="row" style="--c:${t.color}"><input type="checkbox" name="tpl" value="${k}"><span class="ico tint">${glyph(t.icon)}</span><span class="grow"><b>${esc(t.title)}</b><br><small>${esc(t.detail)}</small></span></label>`).join('')}</div>
 <div class="foot"><button class="btn-save" data-x="addtemplates">${svg('check')}Add selected</button><button data-x="close">Not now</button></div>`)}
function addTemplates(){const picked=[...document.querySelectorAll('#pop [name=tpl]:checked')].map(x=>TEMPLATES[+x.value]);
 if(!picked.length)return alert('Tick at least one habit.');
 const seen=new Set(db.items.map(i=>i.id)),made=picked.map(t=>cleanItem({...t,date:today(),days:[],subs:[],log:{},sd:{}},seen)).filter(Boolean);
 $('#pop').close();undoable(`Added ${made.length} habit${made.length>1?'s':''}`,()=>{db.items.push(...made);tab='Habits';sub='Today'})}
// First launch only: offer the starter habits once.
function firstRun(){if(db.onboarded||db.items.length||db.archive.length)return;db.onboarded=true;save();templatesSheet()}
