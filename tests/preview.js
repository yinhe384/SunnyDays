const {chromium}=require('playwright');
const {pathToFileURL}=require('url');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.TEST_BROWSER});
 try{
 const p=await browser.newPage({viewport:{width:393,height:852},deviceScaleFactor:2,timezoneId:'Asia/Shanghai',locale:'zh-CN',hasTouch:true,isMobile:true});
 p.on('pageerror',e=>{console.error(e);process.exitCode=1});
 await p.goto(pathToFileURL(require('path').resolve('app/src/main/assets/index.html')).href);
 const shot=async name=>p.screenshot({path:name+'.png',scale:'css'});
 const click=async a=>p.locator('[data-a="'+a+'"]').first().click({timeout:2000});
 await shot('首页');await click('go:cal');await shot('日历');
 await click('add');await p.waitForTimeout(350);await shot('新建日程');
 console.log(await p.locator('body').innerText().then(t=>t.slice(-200)))
 } finally {await browser.close()}
})()
