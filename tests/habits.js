const {chromium}=require('playwright');
const assert=require('node:assert/strict'),{pathToFileURL}=require('node:url');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.TEST_BROWSER});
 try{
 const p=await browser.newPage({viewport:{width:393,height:852},deviceScaleFactor:2,timezoneId:'Asia/Shanghai',locale:'zh-CN',isMobile:true,hasTouch:true});
 const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.error(e)});p.setDefaultTimeout(3200);
 await p.clock.setFixedTime(new Date('2026-12-27T10:00:00+08:00'));
 await p.goto(pathToFileURL(require('path').resolve('app/src/main/assets/index.html')).href);
 const el=s=>p.locator(s).first(), tap=a=>el('[data-a="'+a+'"]').tap(), fill=(id,v)=>el('#'+id).fill(v);
 const state=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('qingri.v1')));
 const shot=async name=>{await p.evaluate(()=>document.getElementById('toast').hidden=true);await p.waitForTimeout(280);await p.screenshot({path:name+'.png',scale:'css'})};
 await tap('go:habits');await tap('add');await fill('h_title','早起');await el('#h_notify').check();await tap('hSave');
 let id=(await state()).habits[0].id;
 await tap('hTap:'+id+':2026-12-27');assert.equal((await state()).habits[0].log['2026-12-27'].v,1);
 await tap('hInfo:'+id);await tap('hRecord:'+id+':2026-12-26');await fill('hNote','休息日');await tap('hWrite:skip');
 assert.equal((await state()).habits[0].log['2026-12-26'].v,'skip');await tap('close');
 await tap('add');await tap('hMode:number');await fill('h_title','阅读');await fill('h_goal','20');await fill('h_unit','页');await tap('hColor:4');await tap('hSave');
 let id2=(await state()).habits[0].id;
 await tap('hTap:'+id2+':2026-12-27');await fill('hValue','21');await tap('hDelta:1');await tap('hWrite:ok');
 assert.equal((await state()).habits[0].log['2026-12-27'].v,22);
 await tap('go:cal');await tap('view:day');assert.equal(await p.locator('.hAgenda').count(),2);
 await tap('go:habits');await tap('hInfo:'+id);await tap('hArchive:'+id);await tap('hFilter:archive');
 await tap('hInfo:'+id);await tap('hArchive:'+id);await tap('hFilter:active');
 await tap('add');await fill('h_title','慢跑');await tap('pick:h_freq');await tap('choose:3');await fill('h_quota','3');await tap('hColor:2');await tap('hSave');
 assert.equal((await state()).habits[0].quota,3);
 await tap('hSettings');const [dl]=await Promise.all([p.waitForEvent('download'),tap('hCSV')]);assert.match(require('fs').readFileSync(await dl.path(),'utf8'),/休息日/);
 await tap('close');await p.reload();await tap('go:habits');assert.equal(await p.locator('.hCard').count(),3);
 await p.evaluate(()=>{
   db.habits.forEach((h,i)=>{
     h.start='2026-10-01';
     for(let n=1;n<88;n++){
       let d=plus(now,-n);
       if(i===0){if([1,3,6].includes(dow(d)))h.log[d]={v:1,note:''}}
       else if(i===1){if(n%10!==0)h.log[d]={v:20+(n*7)%17,note:''}}
       else if(n%9!==0)h.log[d]={v:1,note:''};
     }
   });
   db.habits[0].quota=4;
   db.habits[0].mode='number';db.habits[0].goal=3;db.habits[0].unit='公里';
   for(let r of Object.values(db.habits[0].log))r.v=3.5;
   persist();render()
 });
 await shot('习惯打卡');await tap('hInfo:'+id2);await shot('习惯统计');
 await tap('close');await p.emulateMedia({colorScheme:'dark'});await shot('习惯深色');
 await p.setViewportSize({width:320,height:640});
 assert.equal(await el('#main').evaluate(e=>e.scrollWidth<=e.clientWidth),true);
 await tap('hInfo:'+id2);await tap('hDelete:'+id2);await tap('hRemove:'+id2);assert.equal((await state()).habits.length,2);
 await p.reload();await tap('go:habits');assert.equal(await p.locator('.hCard').count(),2);
 assert.deepEqual(errors,[]);console.log('Habit list, editing, recording, history, quota, calendar, CSV, archive, persistence and removal passed')
 }finally{await browser.close()}
})()
