'use strict';
const has=(obj,key)=>typeof key==='string'&&Object.prototype.hasOwnProperty.call(obj,key);
const {months,terms}=globalThis.ephemeris;
const pad=n=>String(n).padStart(2,'0'), iso=d=>d.toISOString().slice(0,10);
const ms=s=>Date.parse(s+'T00:00:00Z'), dayNum=s=>ms(s)/86400000;
const plus=(s,n)=>iso(new Date(ms(s)+n*86400000)), diff=(s,t)=>dayNum(t)-dayNum(s);
const today=()=>{let d=new Date();return [d.getFullYear(),pad(d.getMonth()+1),pad(d.getDate())].join('-')};
const dow=s=>new Date(ms(s)).getUTCDay(), week=s=>'周'+'日一二三四五六'[dow(s)];
const fmt=(s,y=true)=>(y?s.slice(0,4)+'年':'')+Number(s.slice(5,7))+'月'+Number(s.slice(-2))+'日';
const valid=s=>typeof s==='string'&&/^\d{4}-\d\d-\d\d$/.test(s)&&s>='1901-01-01'&&s<='2100-12-31'&&Number.isFinite(ms(s))&&iso(new Date(ms(s)))===s;
function moveMonth(s,step){
  let [y,m,d]=s.split('-').map(Number);
  return iso(new Date(Date.UTC(y,m-1+step,Math.min(d,new Date(Date.UTC(y,m+step,0)).getUTCDate()))))
}
const lunarMonth=m=>(m<0?'闰':'')+'正二三四五六七八九十冬腊'[Math.abs(m)-1]+'月';
const lunarDay=d=>d===10?'初十':d===20?'二十':d===30?'三十':'初十廿'[Math.floor(d/10)]+'十一二三四五六七八九'[d%10];
function lunar(s){
  let l=0,r=months.length;
  while(l+1<r){let m=(l+r)>>1;if(months[m][0]<=s)l=m;else r=m}
  let [a,y,m]=months[l],d=diff(a,s)+1;
  return {y,m,d,text:lunarMonth(m)+lunarDay(d),short:d===1?lunarMonth(m):lunarDay(d)}
}
function lunarDates(m,d){
  return months.filter(x=>x[2]===m).map(([a,y,k,len])=>plus(a,Math.min(d,len)-1))
}
const festivals=[
 ['元旦','01-01','spark'],['腊八节',[12,8],'bowl'],['除夕',[1,0],'lantern'],['春节',[1,1],'packet'],
 ['元宵节',[1,15],'bowl'],['情人节','02-14','heart'],['妇女节','03-08','flower'],['清明节','清明','leaf'],
 ['劳动节','05-01','case'],['儿童节','06-01','gift'],['端午节',[5,5],'leaf'],['七夕节',[7,7],'heart'],
 ['教师节','09-10','book'],['中秋节',[8,15],'moon'],['国庆节','10-01','spark'],['重阳节',[9,9],'flower'],
 ['冬至','冬至','bowl'],['圣诞节','12-25','gift']
].map(([title,rule,icon],index)=>{
  let dates=Array.isArray(rule)?lunarDates(...rule):rule.includes('-')?Array.from({length:202},(_,i)=>(1900+i)+'-'+rule):Object.keys(terms).filter(s=>terms[s]===rule).sort();
  return {title,icon,dates,id:'h'+index,type:'day',category:'节日',date:dates[0],repeat:'festival',alarm:-1,cover:0,builtin:true}
});
const festivalMap={};
for(let f of festivals)for(let date of f.dates)festivalMap[date]=f.title;
function next(e,from){
  if(e.dates)return e.dates.find(d=>d>=from&&d>=e.date);
  if(e.date>=from)return e.date;
  switch(e.repeat){
    case 'day':return from;
    case 'week':return plus(from,(dow(e.date)-dow(from)+7)%7);
    case 'month':case 'year':{
      let n=(+from.slice(0,4)-Number(e.date.slice(0,4)))*12, step=e.repeat==='month'?1:12;
      if(step===1)n+=Number(from.slice(5,7))-Number(e.date.slice(5,7));
      let t=moveMonth(e.date,n);return t<from?moveMonth(e.date,n+step):t
    }
  }
}
function prepare(e){
  if(e.repeat!=='lunar')return e;
  let {m,d}=lunar(e.date);return {...e,dates:lunarDates(m,d).filter(s=>s>=e.date)}
}
function occurrence(e,from=today()){
  let date=next(e,from);
  return {e,date:date||e.date,days:diff(from,date||e.date)}
}
const cats=['生活','生日','纪念日','工作','学习','旅行','节日'];
const repeatNames={none:'不重复',day:'每天',week:'每周',month:'每月',year:'每年',lunar:'每年农历',festival:'每年'};
const types={day:'倒数日',plan:'日程',task:'待办'};
const reminders={'-1':'不提醒',0:'准时',10:'提前 10 分钟',30:'提前 30 分钟',60:'提前 1 小时',1440:'提前 1 天',4320:'提前 3 天',10080:'提前 1 周'};
const initial=()=>({version:1,items:[],habits:[],hSort:"manual",reverseDays:false,lateNight:false,holidays:{},showFest:true,showLunar:true,monday:true,theme:'auto',sort:'soon',pin:''});
function allEvents(db){
  const holidayList=festivals.filter(f=>db.showFest||db.holidays[f.id]?.saved).map(f=>({...f,...db.holidays[f.id]})).filter(f=>!f.hidden);
  return db.items.map(prepare).concat(holidayList)
}
function isPhoto(s){
  return typeof s==='string'&&s.length<220000&&/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+={0,2}$/.test(s)
}
function validateData(o){
  if(!o||o.version!==1||!Array.isArray(o.items)||o.items.length>2500)throw Error('备份格式或版本不支持');
  const data=initial(), ids=new Set();
  if(o.habits!==undefined)data.habits=checkHabits(o.habits);
  if(o.hSort&&has(hOrders,o.hSort))data.hSort=o.hSort;
  data.reverseDays=o.reverseDays===true;data.lateNight=o.lateNight===true;
  const string=(s,n)=>typeof s==='string'?s.slice(0,n):'';
  const time=s=>typeof s==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(s)?s:'';
  const cover=e=>[0,1,2,3].includes(e.cover)||isPhoto(e.cover)?e.cover:0;
  const alarm=e=>Number.isInteger(e.alarm)&&has(reminders,String(e.alarm))?e.alarm:-1;
  for(let e of o.items){
    if(!e||typeof e.id!=='string'||!/^e[a-zA-Z0-9_-]{1,60}$/.test(e.id)||ids.has(e.id)||!valid(e.date)||!string(e.title,60).trim()||!has(types,e.type)||!has(repeatNames,e.repeat)||e.repeat==='festival')throw Error('备份中有无效记录');
    ids.add(e.id);
    data.items.push({id:e.id,title:string(e.title,60),date:e.date,category:string(e.category,12)||'生活',type:e.type,repeat:e.repeat,cover:cover(e),alarm:alarm(e),time:time(e.time),end:time(e.end),note:string(e.note,2000),place:string(e.place,100),done:Array.isArray(e.done)?e.done.filter(valid):[],color:Number.isInteger(e.color)&&e.color>=0&&e.color<7?e.color:0})
  }
  for(let f of festivals){
    let h=o.holidays?.[f.id];
    if(h)data.holidays[f.id]={alarm:alarm(h),cover:cover(h),hidden:!!h.hidden,saved:!!h.saved}
  }
  for(let k of ['showFest','showLunar','monday'])if(typeof o[k]==='boolean')data[k]=o[k];
  if(['auto','dark','light'].includes(o.theme))data.theme=o.theme;
  if(['soon','late','new'].includes(o.sort))data.sort=o.sort;
  if(typeof o.pin==='string'&&(ids.has(o.pin)||festivals.some(f=>f.id===o.pin)))data.pin=o.pin;
  return data
}
if(typeof module!=='undefined'){Object.assign(globalThis,{valid,has,plus,moveMonth,diff,dow});Object.assign(globalThis,require('./habit-model.js'))}
if(typeof module!=='undefined')module.exports={valid,plus,diff,moveMonth,lunar,festivals,next,prepare,occurrence,validateData,initial,terms};
