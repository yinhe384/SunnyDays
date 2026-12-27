const {chromium}=require('playwright');
const assert=require('node:assert/strict'),{pathToFileURL}=require('node:url');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.TEST_BROWSER});
 try{
 const p=await browser.newPage({viewport:{width:393,height:852},deviceScaleFactor:2,timezoneId:'Asia/Shanghai',locale:'zh-CN',isMobile:true,hasTouch:true});
 const errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(3000);
 await p.clock.setFixedTime(new Date('2026-12-27T10:00:00+08:00'));
 await p.goto(pathToFileURL(require('path').resolve('app/src/main/assets/index.html')).href);
 const el=s=>p.locator(s).first(), tap=a=>el('[data-a="'+a+'"]').tap();
 const state=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('qingri.v1')));
 await p.evaluate(()=>{
   const db=initial();db.accent=2;
   db.items=['我的生日','毕业旅行','相识纪念日','每周组会','文献笔记'].map((title,i)=>({
    title,id:'e'+i,date:['2027-02-28','2027-06-30','2025-12-24','2026-12-27','2026-12-27'][i],
    repeat:['year','none','none','week','none'][i],cover:i%3,category:['生日','旅行','纪念日','工作','学习'][i],type:['day','day','day','plan','task'][i],done:[],alarm:-1,note:'测试'
   }));db.pin='e0';localStorage.setItem('qingri.v1',JSON.stringify(db))
 });
 await p.reload();
 const client=await p.context().newCDPSession(p);
 async function swipe(selector,dx=-148,dy=0){
   const element=el(selector);await element.scrollIntoViewIfNeeded();
   const b=await element.boundingBox(); const x=b.x+b.width*.7,y=b.y+b.height*.55;
   for(let i=0;i<=8;i++){
     await client.send('Input.dispatchTouchEvent',{type:i?'touchMove':'touchStart',touchPoints:[{x:x+dx*i/8,y:y+dy*i/8}]});
   }
   await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await p.waitForTimeout(270);
 }
 const open=async selector=>{await swipe(selector);assert.equal(await p.locator('.swipe.open').count(),1,selector)};
 const remove=async()=>{await el('.open .reveal').tap();await tap('remove');await p.evaluate(()=>document.getElementById('toast').hidden=true)};
 assert.equal((await state()).items.length,5);
 await open('.stack .swipe:nth-child(2)');await p.screenshot({path:'左滑删除.png',scale:'css'});
 await swipe('.stack .swipe:nth-child(2)',92,0);assert.equal(await p.locator('.swipe.open').count(),0);
 await open('.featured');await el('.open .reveal').tap();await tap('close');assert.equal((await state()).items.length,5);
 await open('.featured');await remove();assert.equal((await state()).pin,'');
 await open('.stack .swipe');await remove();assert.equal((await state()).items.length,3);
 await tap('filter:fest');await swipe('.stack .swipe:nth-child(3)',-10,-130);assert.equal(await p.locator('.swipe.open').count(),0);
 await p.evaluate(()=>document.getElementById('main').scrollTop=0);
 await open('.stack .swipe');await remove();assert.ok((await state()).holidays.h0.hidden);
 await tap('go:cal');await tap('view:day');await open('.agenda .swipe:has-text("每周组会")');await remove();
 await tap('go:tasks');await open('.agenda .swipe');await remove();assert.equal((await state()).items.length,1);
 await tap('go:home');await el('#hero').tap();await tap('edit');
 const chooser=p.waitForEvent('filechooser');await tap('photo');
 await (await chooser).setFiles('日历.png');await p.waitForSelector('.gallery.selected img');await tap('save');
 assert.match((await state()).items[0].cover,/^data:image\/jpeg/);
 await p.reload();await p.waitForSelector('#hero img');assert.equal(await el('#hero img').evaluate(img=>img.naturalWidth),800);
 await tap('search');await open('#results .swipe');await remove();assert.equal((await state()).items.length,0);
 assert.deepEqual(errors,[]);console.log('1.0 data, swiping, cancel, lists, photo and reload passed');
 }finally{await browser.close()}
})()
