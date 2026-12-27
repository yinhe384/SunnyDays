const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.TEST_BROWSER});
 try{
 const p=await b.newPage({viewport:{width:393,height:852},timezoneId:'Asia/Shanghai',locale:'zh-CN',isMobile:true,hasTouch:true});
 p.setDefaultTimeout(4000);
 const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.error(e)});
 await p.clock.setFixedTime(new Date('2026-12-27T10:00:00+08:00'));
 await p.addInitScript(()=>{
   window.Android={bars:()=>{},enabled:()=>true,load:()=>localStorage.getItem('old')||'{"version":1,"items":[{"id":"eleave","type":"day","title":"旅行","repeat":"none","date":"2027-01-01"}]}',
     store:(data,rules)=>{localStorage.setItem('old',data);window.rules=JSON.parse(rules);return true}}
 });
 await p.goto(require('url').pathToFileURL(require('path').resolve('app/src/main/assets/index.html')).href);
 const row={id:1,uuid:'cba987',type:0,name:'写作',freq_num:1,freq_den:1,color:8,archived:0,reminder_days:127,reminder_hour:19,reminder_min:30,records:[['2026-12-25',2,'完成'],['2026-12-26',3,'休息']]};
 const numeric={...row,id:2,uuid:'ba9876',type:1,name:'步行',target_type:0,unit:'公里',target_value:7,freq_den:7,records:[['2026-12-24',3500,''],['2026-12-25',3700,'']]};
 const load=()=>p.evaluate(rows=>receiveLoop(JSON.stringify(rows)),[row,numeric]);
 const tap=a=>p.locator('[data-a="'+a+'"]').first().tap();
 await load();await tap('close');assert.equal(await p.evaluate(()=>db.habits.length),0);
 await load();await tap('hMerge');await load();assert.equal(await p.evaluate(()=>db.habits.length),2);
 assert.equal(await p.evaluate(()=>db.items[0].title),'旅行');
 assert.equal(await p.evaluate(()=>db.habits[1].log['2026-12-24'].v),3.5);
 assert.equal(await p.evaluate(()=>db.habits[0].log['2026-12-26'].v),'skip');
 assert.equal(await p.evaluate(()=>rules.rules.find(r=>r.id==='uloopcba987').time),'19:30');
 assert(await p.evaluate(()=>rules.rules.find(r=>r.id==='uloopba9876').done.includes(now)));
 await p.reload();await tap('go:habits');await tap('hInfo:uloopba9876');await tap('hEdit:uloopba9876');await p.locator('#h_goal').fill('10');await tap('hSave');
 assert.equal(await p.evaluate(()=>db.habits[1].goal),10);
 assert(!await p.evaluate(()=>rules.rules.find(r=>r.id==='uloopba9876').done.includes(now)));
 const hit=p.locator('[data-a="hTap:uloopcba987:2026-12-27"]'),box=await hit.boundingBox();
 await p.mouse.move(box.x+10,box.y+10);await p.mouse.down();await p.waitForTimeout(600);await p.mouse.up();
 assert(await p.locator('#hNote').isVisible());await tap('hWrite:miss');
 assert.equal(await p.evaluate(()=>hState(db.habits[0],now)),'miss');
 await p.evaluate(()=>openHabitLink('uloopcba987'));await tap('hWrite:ok');
 assert(await p.evaluate(()=>rules.rules.find(r=>r.id==='uloopcba987').done.includes(now)));
 const before=await p.evaluate(()=>JSON.stringify(db));await p.evaluate(v=>importData(v),before);await tap('restoreYes');
 assert.deepEqual(await p.evaluate(()=>db),JSON.parse(before));
 assert.deepEqual(errors,[]);console.log('Synthetic Loop rows, deduplication, quantity conversion, native bridge, long press and backup passed')
 }finally{await b.close()}
})()
