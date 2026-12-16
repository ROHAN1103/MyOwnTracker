// Times the HTML builders (what render() runs on every tap) with a heavy data set: 30 habits x 3 years of logs + 300 tasks.
const { sandbox } = require('../test/helpers');
const s = sandbox(['core.js', 'icons.js', 'sheets.js', 'timer.js', 'views.js']);
s.run(`(()=>{const t=today(),big=[];
 for(let h=0;h<30;h++){const log={};for(let n=0;n<1100;n++)if((n+h)%3)log[add(t,-n)]=h%2?1:2+(n%3);big.push({id:'p'+h,title:'Habit '+h,icon:'i:star',color:'#78b0ff',type:h%2?'check':'measure',repeat:h%5===0?'week':'daily',times:3,target:2,unit:'km',date:add(t,-1100),log,sd:{},days:[],subs:[],cat:''})}
 for(let k=0;k<300;k++)big.push({id:'q'+k,title:'Task '+k,icon:'i:star',color:'#9B9B9B',type:'check',repeat:'once',date:add(t,k%40-20),target:1,log:{},sd:{},days:[],subs:[],cat:''});
 db.items=big})()`);
const time = (label, code) => { s.run(code); const a = process.hrtime.bigint(); for (let i = 0; i < 5; i++) s.run(code); console.log(label.padEnd(26), (Number(process.hrtime.bigint() - a) / 5e6).toFixed(1).padStart(7), 'ms'); };
console.log('items:', s.run('db.items.length'), '| data:', (s.run('JSON.stringify(db).length') / 1024 | 0), 'KB');
time('repair()', 'repair()');
time('Habits / Tick', "sub='Tick';habits()");
time('Habits / Measure', "sub='Measure';habits()");
time('Habits / Weekly', "sub='Weekly';habits()");
time('Plan', 'plan()');
time('Tasks / Timeline', "view='Timeline';tasks()");
time('Tasks / All tasks', "view='All tasks';tasks()");
time('JSON.stringify(db)', 'JSON.stringify(db)');
time('streakOf x30 habits', 'db.items.filter(i=>i.repeat!=="once").forEach(streakOf)');
