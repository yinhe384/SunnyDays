const {chromium}=require('playwright');
const assert=require('node:assert/strict'),{pathToFileURL}=require('node:url');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.TEST_BROWSER});
 try{
 const p=await browser.newPage({viewport:{width:393,height:852},deviceScaleFactor:2,timezoneId:'Asia/Shanghai',locale:'zh-CN',isMobile:true,hasTouch:true});
 const errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(3200);
 await p.clock.setFixedTime(new Date('2026-12-27T10:00:00+08:00'));
 await p.addInitScript(()=>{
   const dark={bg:'#101512',paper:'#1e2722',ink:'#e6eee9',muted:'#b3c4bb',line:'#34413a',accent:'#77dbab',onAccent:'#063923',tint:'#145139',onTint:'#98f7c5'};
   const light={bg:'#f5fbf7',paper:'#ffffff',ink:'#14211b',muted:'#506259',line:'#e2eee7',accent:'#006c49',onAccent:'#ffffff',tint:'#b7f3d3',onTint:'#09271c'};
   window.Android={bars:()=>{},palette:d=>JSON.stringify(d?dark:light),night:()=>false,enabled:()=>false,load:()=>localStorage.getItem('qingri.v1')||'{"version":1,"items":[],"theme":"dark"}',store:raw=>{localStorage.setItem('qingri.v1',raw);return true}}
 });
 await p.goto(pathToFileURL(require('path').resolve('app/src/main/assets/index.html')).href);
 const el=s=>p.locator(s).first(), tap=a=>el('[data-a="'+a+'"]').tap();
 const shot=async name=>{await p.waitForTimeout(300);await p.screenshot({path:name+'.png',scale:'css'})};
 const check=async(dark=true)=>{
   const res=await p.evaluate(()=>{
     const panel=document.querySelector('#pickPanel');
     return [getComputedStyle(panel).backgroundColor,panel.scrollWidth<=panel.clientWidth,document.querySelectorAll('select,input[type=date],input[type=time]').length]
   });
   assert.deepEqual(res,[dark?'rgb(16, 21, 18)':'rgb(245, 251, 247)',true,0])
 };
 await tap('go:prefs');await tap('pick:theme');await check();await shot('深色外观');
 await tap('choose:1');await tap('pick:theme');await check(false);await shot('浅色外观');
 await tap('choose:2');await tap('calc');await tap('pick:start');await check();
 await tap('dateMode:year');await tap('choose:2000');await tap('dateMode:month');await tap('choose:2');await tap('choose:2000-02-29');await tap('pickOK');
 assert.equal(await el('#start').getAttribute('value'),'2000-02-29');
 await tap('pick:stop');await tap('pickToday');await tap('pickCancel');assert.equal(await el('#stop').getAttribute('value'),'2027-04-06');
 await tap('close');await tap('go:cal');await tap('jump');await tap('pick:jumpDate');await tap('shift:1');await tap('choose:2027-01-13');await tap('pickOK');await tap('jumpTo');
 await tap('add');await el('#title').fill('毕业答辩');await tap('pick:date');await check();await shot('深色日期');
 await tap('dateMode:year');await p.keyboard.press('Escape');await p.keyboard.press('Escape');
 assert.equal(await el('#title').inputValue(),'毕业答辩');assert.equal(await el('#date').getAttribute('value'),'2027-01-13');
 await tap('pick:time');await tap('clockPart:h:14');await tap('clockPart:m:30');await shot('深色时间');await tap('pickOK');
 await tap('pick:end');await tap('pickOK');assert.equal(await el('#end').getAttribute('value'),'15:30');
 await tap('pick:end');await tap('clearEnd');assert.equal(await el('#end').getAttribute('value'),'');
 await tap('pick:repeat');await check();await tap('choose:2');
 await tap('pick:alarm');await check();await shot('深色提醒');await tap('choose:2');
 await tap('pick:category');await check();await tap('choose:4');
 await tap('lunar');await tap('pick:ly');await check();await tap('choose:125');
 await tap('pick:lm');await check();await el('#pickPanel button:has-text("闰六月")').tap();
 await tap('pick:ld');await check();await tap('choose:0');await tap('chooseLunar');
 assert.equal(await el('#date').getAttribute('value'),'2025-07-25');assert.equal(await el('#title').inputValue(),'毕业答辩');
 await tap('close');await tap('go:home');await tap('filter:fest');await el('.card').tap();
 await tap('pick:festivalAlarm');await check();await p.touchscreen.tap(80,110);
 assert.equal(await el('#pickLayer').isHidden(),true);assert.equal(await el('#sheet').isVisible(),true);await tap('close');
 await p.setViewportSize({width:320,height:585});await tap('add');await tap('pick:date');await check();await tap('pickCancel');await tap('pick:category');await check();
 await tap('pickCancel');await tap('close');await tap('go:prefs');await tap('pick:theme');await tap('choose:0');
 assert.equal(await p.evaluate(()=>document.body.classList.contains('dark')),false);
 assert.deepEqual(errors,[]);console.log('Appearance, all picker families, draft preservation, cancel, back, small-screen and palette tests passed');
 }finally{await browser.close()}
})()
