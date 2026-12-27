// Render the same vector paths as the Android launcher resources at different mask sizes.
const fs=require('fs');
const {chromium}=require('playwright');
function vector(name){
 const xml=fs.readFileSync('app/src/main/res/drawable/'+name+'.xml','utf8');
 return xml.slice(xml.indexOf('>')+1,xml.indexOf('</vector>'))
   .replaceAll('android:fillColor','fill').replaceAll('android:pathData','d')
   .replaceAll('android:fillType="evenOdd"','fill-rule="evenodd"')
   .replace(/<group android:scaleX="([^"]+)" android:scaleY="([^"]+)" android:translateX="([^"]+)" android:translateY="([^"]+)">/g,'<g transform="translate($3,$4) scale($1,$2)">')
   .replaceAll('</group>','</g>')
}
const normal=vector('calendar_paper')+vector('calendar_date');
const mono=vector('calendar_mono');
function icon(size,round=false,theme=''){
 const ink=theme==='dark'?'#cfbfff':'#154d41',bg=theme==='dark'?'#36295e':'#a8efda';
 return '<svg style="border-radius:'+(round?'50%':'24%')+';background:'+(theme?bg:'white')+'" width="'+size+'" height="'+size+'" viewBox="18 18 72 72">'+(theme?mono.replaceAll('#FFFFFF',ink):normal)+'</svg>'
}
(async()=>{
 const b=await chromium.launch({executablePath:process.env.TEST_BROWSER});
 try{
 const page=await b.newPage({viewport:{width:576,height:224},deviceScaleFactor:2});
 await page.setContent('<style>body{margin:0;background:#edf0f6;display:flex;align-items:center;justify-content:center;gap:34px;height:100vh}svg{box-shadow:0 3px 10px #22335412}aside{display:flex;flex-direction:column;gap:21px;align-items:center}</style>'+icon(138)+icon(138,true)+'<aside>'+icon(58)+icon(44,true)+'</aside><aside>'+icon(58,true,'light')+icon(58,false,'dark')+'</aside>');
 await page.screenshot({path:'晴日历-图标预览.png'});
 }finally{await b.close()}
})();
