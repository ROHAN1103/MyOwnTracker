// reminders.js: local notifications. Pure planning (upcoming) is separate from scheduling so it can be tested.
const N=P?.LocalNotifications;
const HORIZON_DAYS=30,MAX_NOTIFICATIONS=200,SNOOZE_MIN=10,ACTIONS='reminder';

// The notifications that should exist from `now` onwards: one per due, unfinished, timed item that has a reminder.
function upcoming(now=new Date()){const want=[],start=iso(now);
 for(let n=0;n<HORIZON_DAYS;n++){const d=add(start,n);
  for(const i of db.items){if(!i.time||i.note||i.remind==null||i.remind===''||!due(i,d)||(done(i,d)&&!i.avoid))continue;   // a habit to avoid is "done" by default, but still gets its check-in
   const at=new Date(new Date(d+'T'+i.time)-i.remind*6e4);if(at>now)want.push({title:i.title,body:i.avoid?'Check in: how is it going?':'Planned for '+i.time,schedule:{at,allowWhileIdle:true},actionTypeId:i.avoid?undefined:ACTIONS,extra:{id:i.id,d}})}}
 // Snoozed reminders come back at the time chosen, unless the item has been finished meanwhile.
 for(const z of db.snoozes||[]){const i=db.items.find(x=>x.id===z.id);if(i&&z.at>+now&&!done(i,z.d))want.push({title:i.title,body:'Snoozed reminder',schedule:{at:new Date(z.at),allowWhileIdle:true},actionTypeId:ACTIONS,extra:{id:z.id,d:z.d}})}
 for(const g of db.goals||[])for(const a of goalAlerts(g)){const at=new Date(a.date+'T'+GOAL_ALERT_TIME);if(at>now)want.push({title:a.title,body:a.body,schedule:{at,allowWhileIdle:true},extra:{goal:a.goal}})}
 return want.sort((a,b)=>a.schedule.at-b.schedule.at).slice(0,MAX_NOTIFICATIONS)}

// Checks (and, when `prompt` is true, asks for) notification permission.
async function notifyAllowed(prompt){if(!N)return false;
 try{let p=await N.checkPermissions();if(prompt&&p.display.startsWith('prompt'))p=await N.requestPermissions();return p.display==='granted'}catch(e){return false}}

async function remind(){if(!N)return;db.snoozes=(db.snoozes||[]).filter(z=>z.at>Date.now());const want=upcoming();
 try{const p=await N.getPending();if(p.notifications.length)await N.cancel(p);if(!want.length||!await notifyAllowed(false))return;
  await N.schedule({notifications:want.map((x,k)=>({...x,id:k+1}))})}catch(e){alert('Reminders could not be scheduled.')}}

// Several quick changes (for example ticking a few habits) collapse into one reschedule.
let remindTimer;
function scheduleReminders(delay=800){clearTimeout(remindTimer);remindTimer=setTimeout(()=>{queue=queue.then(remind)},delay)}

// Ask for permission at the moment someone picks a reminder, not silently on a later save.
$('#form').addEventListener('change',e=>{if(e.target.name==='remind'&&e.target.value!==''&&N)
 notifyAllowed(true).then(ok=>ok||toast('Notifications are off. Turn them on in Android settings to get reminders.'))});

// ---- notification buttons: Done and Snooze ----
// The notification carries the item id and day. Android may bring the app forward to handle a button; the work happens here.
async function onNotification(actionId,extra){await loaded;if(extra?.goal){const g=goalById(extra.goal);tab='Goals';render();if(g)goalDetail(g.id);return}const i=db.items.find(x=>x.id===extra?.id);if(!i)return;const d=extra.d||today();
 if(actionId==='done')return undoable('Done: '+i.title,()=>complete(i,d));
 if(actionId==='snooze'){db.snoozes=[...(db.snoozes||[]).filter(z=>!(z.id===i.id&&z.d===d)),{id:i.id,d,at:Date.now()+SNOOZE_MIN*6e4}];save();scheduleReminders(0);return toast(`Snoozed for ${SNOOZE_MIN} minutes`)}
 sel=d;tab='Plan';render()}                                   // tapping the notification itself opens that day
if(N){try{N.registerActionTypes({types:[{id:ACTIONS,actions:[{id:'done',title:'Done'},{id:'snooze',title:`Snooze ${SNOOZE_MIN} min`}]}]}).catch(()=>{});
 N.addListener('localNotificationActionPerformed',e=>onNotification(e.actionId,e.notification?.extra))}catch(e){}}
