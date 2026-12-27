const {chromium}=require('playwright');
const assert=require('node:assert/strict'),{pathToFileURL}=require('node:url');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.TEST_BROWSER});
 try{
 const p=await browser.newPage({viewport:{width:393,height:852},deviceScaleFactor:2,timezoneId:'Asia/Shanghai',locale:'zh-CN',isMobile:true,hasTouch:true});
 const errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(2500);
 await p.clock.setFixedTime(new Date('2026-12-27T10:00:00+08:00'));
 await p.goto(pathToFileURL(require('path').resolve('app/src/main/assets/index.html')).href);
 const el=s=>p.locator(s).first(), click=a=>el('[data-a="'+a+'"]').click(),fill=async(id,v)=>{
   const type=await el('#'+id).getAttribute('data-kind');
   if(!type)return el('#'+id).fill(v);
   await click('pick:'+id);
   if(type==='date'){
     await click('dateMode:year');await click('choose:'+Number(v.slice(0,4)));
     await click('dateMode:month');await click('choose:'+Number(v.slice(5,7)));
     await click('choose:'+v)
   }else{
     await click('clockPart:h:'+v.slice(0,2));await click('clockPart:m:'+v.slice(-2))
   }
   await click('pickOK')
 },set=async(id,v)=>{
   const choices=JSON.parse(await el('#'+id).getAttribute('data-choices'));
   await click('pick:'+id);await click('choose:'+choices.findIndex(([k])=>k===v))
 };
 const shot=async name=>{await p.waitForTimeout(260);await p.screenshot({path:name+'.png',scale:'css'})};
 const state=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('qingri.v1')));
 assert.equal(await el('.tabs .selected').innerText(),'我的日子');
 assert.doesNotMatch(await el('#main').innerText(),/元旦/);
 await click('add');await fill('title','我的生日');await fill('date','2000-02-29');await set('category','生日');await set('repeat','year');await set('alarm','1440');await click('cover:1');await el('#pin').check();await click('save');
 let db=await state(),id=db.items[0].id;assert.equal(db.pin,id);assert.equal(db.items[0].cover,1);
 await p.reload();assert.match(await el('#hero').innerText(),/2027年2月28日/);
 await click('add');await fill('title','毕业旅行');await fill('date','2027-06-30');await set('category','旅行');await click('save');
 await click('add');await fill('title','相识纪念日');await fill('date','2025-12-24');await set('category','纪念日');await click('save');
 await p.evaluate(()=>document.getElementById('toast').hidden=true);await shot('个人示例');
 await click('filter:all');assert.match(await el('.stack').innerText(),/我的生日/);assert.match(await el('.stack').innerText(),/元旦/);
 await click('filter:own');assert.doesNotMatch(await el('.stack').innerText(),/元旦/);
 await el('#hero').click();await click('edit');await fill('title','妈妈的生日');await click('save');assert.equal((await state()).items[0].title,'妈妈的生日');
 await click('alerts');assert.match(await el('#sheet').innerText(),/2月27日/);await click('close');
 await click('go:cal');await click('today');await click('add');await fill('title','每周组会');await set('repeat','week');await fill('end','10:30');await fill('place','会议室 302');await click('save');
 await click('view:week');await click('step:1');assert.match(await el('#main').innerText(),/每周组会/);
 await click('view:day');assert.match(await el('#main').innerText(),/会议室 302/);
 await click('go:tasks');await click('add');await fill('title','整理文献');await set('repeat','day');await click('save');await el('.tick').click();assert.match(await el('#main').innerText(),/12月28日/);
 await click('tasks:done');assert.match(await el('#main').innerText(),/整理文献/);await el('.tick').click();
 await click('go:home');await click('search');await fill('query','妈妈');await el('#results .grow').click();await click('delete');await click('remove');assert.equal((await state()).items.some(x=>x.id===id),false);
 await click('add');await fill('title','农历生日');await click('lunar');await set('ly','2027');await set('lm','1');await set('ld','1');await click('chooseLunar');await set('repeat','lunar');await click('save');
 assert.equal((await state()).items[0].date,'2027-02-06');
 await click('go:prefs');await click('calc');await fill('offset','-7');assert.equal(await el('#stop').getAttribute('value'),'2026-12-20');await click('close');
 await set('theme','dark');await click('holidays');await el('#showFest').uncheck();await click('close');
 await click('go:cal');await click('today');await click('view:month');await p.evaluate(()=>document.getElementById('toast').hidden=true);await shot('深色日历');
 await click('go:prefs');
 const [dl]=await Promise.all([p.waitForEvent('download'),click('backup')]);let backup=require('fs').readFileSync(await dl.path(),'utf8');
 const [ics]=await Promise.all([p.waitForEvent('download'),click('ics')]);assert.match(require('fs').readFileSync(await ics.path(),'utf8'),/RRULE:FREQ=WEEKLY/);
 await p.evaluate(b=>importData(b),backup);await click('restoreYes');assert.deepEqual(await state(),JSON.parse(backup));
 await p.setViewportSize({width:320,height:680});await click('go:home');
 assert.equal(await el('#main').evaluate(e=>e.scrollWidth<=e.clientWidth),true);
 await click('add');await fill('title','答辩倒计时');await fill('date','2026-12-29');await el('#allday').uncheck();await fill('time','11:05');await el('#pin').check();await click('save');
 await el('#hero').click();assert.match(await el('#countdown').innerText(),/2 天 +01:05:00/);
 await click('close');await p.reload();assert.match(await el('#hero').innerText(),/11:05/);
 await p.addInitScript(()=>{
   window.Android={palette:d=>JSON.stringify({accent:d?'#bcdccb':'#265c44',bg:'#f6fbf8'}),night:()=>false,bars:()=>{},enabled:()=>true,load:()=>localStorage.getItem('qingri.v1'),store:(raw,rules,req)=>{window.rules=JSON.parse(rules);return true}}
 });
 await p.reload();await p.waitForFunction(()=>window.rules);const rules=await p.evaluate(()=>window.rules);
 assert.equal(await p.evaluate(()=>document.body.style.getPropertyValue('--accent')),'#bcdccb');
 assert.equal(rules.rules.find(e=>e.id===rules.pin).time,'11:05');
 assert.equal(rules.rules.find(e=>e.repeat==='lunar').dates[0],'2027-02-06');
 assert.deepEqual(errors,[]);console.log('UI flows, backup, ICS, small screen passed.');
 }finally{await browser.close()}
})()
