'use strict';
// Days are ISO local dates. A record is absent, skipped, or a measured value (zero is meaningful).
const hFrequencies={daily:'每天',days:'指定星期',interval:'每隔 N 天',week:'每周 N 次',month:'每月 N 次',cycle:'每 N 天完成 M 次',sumWeek:'每周累计',sumMonth:'每月累计'};
const hOrders={manual:'手动顺序',name:'按名称',color:'按颜色',status:'未完成优先',score:'按习惯强度'};
const hDow=[1,2,3,4,5,6,0];
const hWeekName=i=>'日一二三四五六'[i];
const hBase=()=>({mode:'yes',title:'',question:'',description:'',unit:'',limit:'min',goal:1,color:3,
  freq:'daily',days:[1,2,3,4,5],interval:2,quota:1,time:'',notifyDays:[...hDow],archived:false,log:{}});
const hNum=v=>typeof v==='number'&&isFinite(v)&&v>=0&&v<=999999999;
function checkHabits(input){
  const ids=new Set();
  if(!Array.isArray(input)||input.length>500)throw Error('习惯数量无效');
  return input.map(src=>{
    const h={...hBase(),...src};
    if(typeof h.id!=='string'||!/^u[a-zA-Z0-9_-]{1,60}$/.test(h.id)||ids.has(h.id)||!valid(h.start)||
      (hSum(h)&&h.mode!=='number')||!['yes','number'].includes(h.mode)||!['min','max'].includes(h.limit)||!hNum(h.goal)||
      !Number.isInteger(h.color)||h.color<0||h.color>6||!has(hFrequencies,h.freq)||
      !Number.isInteger(h.interval)||h.interval<1||h.interval>365||
      !Number.isInteger(h.quota)||h.quota<1||h.quota>hMax(h)||
      ![h.days,h.notifyDays].every(a=>Array.isArray(a)&&a.length>0&&a.length<=7&&a.every(n=>hDow.includes(n)))||
      typeof h.time!=='string'||(h.time&&!/^([01]\d|2[0-3]):[0-5]\d$/.test(h.time))||
      !h.log||typeof h.log!=='object'||Array.isArray(h.log))throw Error('无效习惯');
    ids.add(h.id);
    const out={};
    for(const key of [...Object.keys(hBase()),'id','start'])out[key]=h[key];
    for(const [key,len] of Object.entries({title:60,question:120,description:1000,unit:12})){
      if(typeof h[key]!=='string')throw Error('无效习惯字段');
      out[key]=h[key].slice(0,len)
    }
    if(h.time&&((h.freq==='days'&&!h.days.some(i=>h.notifyDays.includes(i)))||
      (h.freq==='interval'&&h.interval%7===0&&!h.notifyDays.includes(dow(h.start)))))throw Error('计划日与提醒日无重合');
    if(!out.title.trim())throw Error('无效名称');
    out.archived=!!h.archived;out.log={};
    for(const [d,r] of Object.entries(h.log)){
      if(!valid(d)||d<h.start||!r||!(r.v==='skip'||(hNum(r.v)&&(h.mode==='number'||r.v===1||r.v===0))))throw Error('无效打卡');
      out.log[d]={v:r.v,note:typeof r.note==='string'?r.note.slice(0,1000):''}
    }
    return out
  })
}
function hSum(h){return h.freq==='sumWeek'||h.freq==='sumMonth'}
function hMax(h){return h.freq==='week'?7:h.freq==='month'?31:h.freq==='cycle'?h.interval:1}
function hPlanned(h,d){
  return d>=h.start&&(h.freq==='days'?h.days.includes(dow(d)):h.freq==='interval'?diff(h.start,d)%h.interval===0:true)
}
function hState(h,d){
  const r=h.log[d];if(!r)return 'blank';
  return r.v==='skip'?'skip':(h.mode==='yes'?r.v===1:h.limit==='max'?r.v<=h.goal:r.v>=h.goal)?'ok':'miss'
}
function hPeriod(h,d){
  let a=d,b=d;
  if(h.freq==='week'||h.freq==='sumWeek'){a=plus(d,-((dow(d)+6)%7));b=plus(a,6)}
  if(h.freq==='month'||h.freq==='sumMonth'){a=d.slice(0,8)+'01';b=plus(moveMonth(a,1),-1)}
  if(h.freq==='cycle'){a=plus(h.start,Math.floor(diff(h.start,d)/h.interval)*h.interval);b=plus(a,h.interval-1)}
  return [a<h.start?h.start:a,b]
}
function hProgress(h,d){
  if(d<h.start)return {n:0,goal:1,satisfied:false};
  const [a,b]=hPeriod(h,d);
  let n=0,skip=0,logged=0;
  for(let i=a;i<=d;i=plus(i,1)){
    const state=hState(h,i);
    if(hSum(h)){
      if(state==='ok'||state==='miss'){logged++;n+=h.log[i].v}
    }else if(state==='ok')n++;
    if(state==='skip')skip++
  }
  if(hSum(h)){
    n=Number(n.toFixed(6));
    return {n,goal:h.goal,satisfied:logged>0&&(h.limit==='min'?n>=h.goal:n<=h.goal),skip,a,b,logged}
  }
  const goal=Math.min(h.quota,diff(a,b)+1);
  return {n,goal,satisfied:n>=goal,skip,a,b}
}
function hDue(h,d){
  if(h.archived||!hPlanned(h,d)||hState(h,d)==='skip')return false;
  if(hSum(h))return !h.log[d]&&(h.limit==='max'||!hProgress(h,d).satisfied);
  return !hProgress(h,d).satisfied
}
function hStats(h,end){
  let streak=0,best=0,score=0,total=0,count=0,opportunities=0,done=0;
  const weekdays=Array(7).fill(0),trend=[];
  const records=Object.keys(h.log).filter(d=>d<=end).sort();
  for(const day of records){
    const r=h.log[day];
    if(r.v==='skip')continue;
    total+=r.v;count++;
    if(hState(h,day)==='ok'){done++;weekdays[dow(day)]++}
  }
  // A skipped period neither advances nor breaks a streak. Leave an unfinished current period open.
  let cursor=h.start;
  while(cursor<=end){
    if(!hPlanned(h,cursor)){cursor=plus(cursor,1);continue}
    const [,b]=hPeriod(h,cursor),d=b<end?b:end;
    const p=hProgress(h,d);
    const neutral=hSum(h)?p.skip>0&&p.logged===0:p.skip>0&&p.n+p.skip>=p.goal;
    if((p.satisfied&&(!hSum(h)||h.limit==='min'||b<=end))||(!neutral&&(b<end||(p.a===p.b&&hState(h,d)==='miss')))){
      opportunities++;
      streak=p.satisfied?streak+1:0;
      best=Math.max(streak,best);
      score=score*.86+(p.satisfied?14:0);
    }
    if(diff(d,end)<90)trend.push([d,Math.round(score)]);
    cursor=plus(b,1)
  }
  return {total:Math.round(total*1000)/1000,count,done,best,streak,score:Math.round(score),weekdays,trend,opportunities}
}
function hRemind(h,from){
  if(!h.time||h.archived)return;
  let d=h.start>from?h.start:from;
  // At most seven intervals are needed to visit all reachable weekdays.
  for(let i=0;i<Math.max(740,8*h.interval)&&valid(d);i++,d=plus(d,1)){
    if(h.notifyDays.includes(dow(d))&&hDue(h,d))return d
  }
}
function hRule(h,date){
  const done=Object.keys(h.log).filter(d=>hSum(h)||['ok','skip'].includes(hState(h,d)));
  if(date>=h.start){
    const p=hProgress(h,date);
    if(p.satisfied&&(!hSum(h)||h.limit==='min'))for(let i=date;i<=p.b;i=plus(i,1))if(i!==date||!done.includes(i))done.push(i)
  }
  return {id:h.id,type:'habit',title:h.title,date:h.start,repeat:'day',time:h.time||'09:00',alarm:h.time?0:-1,
    days:h.freq==='days'?h.days:hDow,interval:h.freq==='interval'?h.interval:1,notifyDays:h.notifyDays,skips:Object.keys(h.log).filter(d=>h.log[d].v==='skip'),done}
}
if(typeof module!=='undefined')module.exports={hBase,hOrders,checkHabits,hDue,hState,hProgress,hStats,hRule,hRemind,hPlanned};
