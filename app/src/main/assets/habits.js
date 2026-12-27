'use strict';
const habitStatsCache=new WeakMap();
function habitSnapshot(h,d){
  const old=habitStatsCache.get(h);
  if(old?.day===d)return old.stats;
  const stats=hStats(h,d);habitStatsCache.set(h,{day:d,stats});return stats
}
let hFilter='active',hOffset=0,hMonth='',hForm,recordHabit,recordDay,recordFrom='',hRange=30;
const hBy=id=>db.habits.find(h=>h.id===id);
const hToday=()=>db.lateNight&&new Date().getHours()<3?plus(now,-1):now;
const hPeriodUnit=h=>({week:'周',sumWeek:'周',month:'月',sumMonth:'月',cycle:'期',daily:'天'})[h.freq]||'次';
function hLabel(h){
 switch(h.freq){
  case 'sumWeek':return '每周累计';case 'sumMonth':return '每月累计';
  case 'days':return hDow.filter(i=>h.days.includes(i)).map(i=>'周'+hWeekName(i)).join('、');
  case 'interval':return '每 '+h.interval+' 天';
  case 'month':return '每月 '+h.quota+' 次';
  case 'week':return '每周 '+h.quota+' 次';
  case 'cycle':return '每 '+h.interval+' 天 '+h.quota+' 次';
  default:return '每天'
 }
}
const hGoal=h=>h.mode==='yes'?'':(h.limit==='max'?'至多 ':'至少 ')+h.goal+' '+esc(h.unit);
const hStatusText={ok:'已完成',miss:'未完成',skip:'已跳过',blank:'未记录'};
const hColor=h=>'style="--habit:'+colors[h.color]+'"';
const hField=(id,v,placeholder,max=60)=>`<input class="field" id="${id}" value="${esc(v)}" placeholder="${placeholder}" maxlength="${max}">`;
const hNumber=(id,v,step='1')=>`<input type="number" inputmode="${step==='1'?'numeric':'decimal'}" step="${step}" min="0" id="${id}" value="${v}">`;
function hDayBtn(h,d,compact=false){
 const state=hState(h,d),r=h.log[d],allow=d<=hToday()&&valid(d)&&(!h.archived||!!r);
 let label=state==='ok'?ic('check',compact?15:19):state==='skip'?'–':state==='miss'?ic('close',17):'';
 if(h.mode==='number'&&r&&state!=='skip'&&!compact)label=String(r.v).length<=4?String(r.v):state==='ok'?ic('check',17):ic('edit',15);
 if(!r&&!hPlanned(h,d))label='·';
 return btn('hTap:'+h.id+':'+d,label,'hDay '+(hSum(h)&&typeof r?.v==='number'?'logged':state)+(!r&&!hPlanned(h,d)?' rest':'')+(r?.note?' annotated':''),
   `aria-label="${esc(h.title)} ${fmt(d)} ${hStatusText[state]}" ${allow?'':'disabled'}`)
}
function hRow(h,d){
 const value=h.log[d]?.v,st=hSum(h)&&typeof value==='number'?'logged':hState(h,d);
 return swipeRow(h,d,`<div class="card hAgenda" ${hColor(h)}><i class="bullet"></i>${btn('hInfo:'+h.id,'<strong class="clip">'+esc(h.title)+'</strong><small>习惯 · '+(h.time?h.time+' · ':'')+(h.mode==='number'&&typeof value==='number'?value+' '+esc(h.unit)+' · ':'')+(hStatusText[st]||'已记录')+'</small>','grow')}${hDayBtn(h,d)}</div>`)
}
function hEvents(d){return db.habits.filter(h=>h.log[d]||hDue(h,d))}
function habits(){
 const today=hToday(),active=db.habits.filter(h=>!h.archived),planned=active.filter(h=>hPlanned(h,today)&&hState(h,today)!=='skip');
 const left=planned.filter(h=>hDue(h,today)).length,done=planned.length-left,percent=planned.length?Math.round(done*100/planned.length):0;
 const last=plus(today,-hOffset*7),dates=Array.from({length:7},(_,i)=>plus(last,i-6));if(db.reverseDays)dates.reverse();
 const metric=h=>habitSnapshot(h,today);
 let rows=db.habits.filter(h=>hFilter==='archive'?h.archived:!h.archived&&(hFilter!=='due'||hDue(h,today)));
 if(db.hSort!=='manual')rows.sort((a,b)=>({name:()=>a.title.localeCompare(b.title,'zh-CN'),color:()=>a.color-b.color,
   score:()=>metric(b).score-metric(a).score,status:()=>Number(hDue(b,today))-Number(hDue(a,today))})[db.hSort]());
 const overview=`<div class="hSummary"><div class="grow"><strong>今日进度</strong><div><b>${done}</b> / ${planned.length} 项</div><small>${left?'还有 '+left+' 项待完成':planned.length?'今天的目标已完成':'今天没有安排'}</small></div><div class="hRing" style="--ratio:${percent}%"><strong>${percent}%</strong></div></div>`;
 const tabs=seg('hFilter',{active:'全部习惯',due:'今日待打卡',archive:'已归档'},hFilter);
 const range=`<div class="row hRange">${icon('hPrev','left','上七天')}<strong class="grow">${fmt(plus(last,-6),false)} — ${fmt(last,false)}</strong>${hOffset?btn('hNow','今天','mini')+icon('hNext','right','下七天'):''}</div>`;
 const cards=rows.map(h=>{
   const p=hProgress(h,today),score=metric(h),unit=hPeriodUnit(h),num=h.log[today]?.v;
   const status=h.archived?'已归档':today<h.start?'尚未开始':hState(h,today)==='skip'?'已跳过':hSum(h)&&h.log[today]?'已记录':p.satisfied?'已达标':!hPlanned(h,today)?'休息日':h.mode==='number'&&typeof num==='number'?num+' '+esc(h.unit):'待打卡';
   const goal=[hLabel(h),hGoal(h),h.time].filter(Boolean).join(' · ');
   return swipeRow(h,today,`<div class="hCard" ${hColor(h)}>
   ${btn('hInfo:'+h.id,'<i class="bullet"></i><div class="grow"><strong class="clip">'+esc(h.title)+'</strong><small class="clip">'+goal+'</small></div><span class="hStatus">'+status+'</span>'+ic('right',16),'hCardTitle')}
   <div class="hWeek">${dates.map(d=>'<div class="'+(d===today?'hCurrent':'')+'"><small>'+(d===today?'今天':hWeekName(dow(d))+' '+Number(d.slice(-2)))+'</small>'+hDayBtn(h,d)+'</div>').join('')}</div>
   <div class="hMeta"><span>${hSum(h)?'本'+unit+' '+(p.n||0)+' / '+h.goal+' '+esc(h.unit):['week','month','cycle'].includes(h.freq)?'本'+unit+' '+p.n+'/'+p.goal+' 次':'连续 '+score.streak+' '+unit}</span><span>强度 ${score.score}%</span></div></div>`)
 }).join('');
 return header('习惯',fmt(today,false)+' '+week(today),icon('search','search','搜索')+icon('hSettings','sort','习惯设置'))+
   (active.length&&hFilter!=='archive'?overview:'')+tabs+(cards?range+'<div class="stack">'+cards+'</div><p class="hint">轻点日期打卡，长按可跳过、补记或写备注。点习惯名查看统计。</p>':
   empty('habit',hFilter==='archive'?'还没有归档的习惯':hFilter==='due'?'今天没有待打卡项':'从一个小目标开始',hFilter==='active'?'记录每天的坚持，查看长期变化。':'',hFilter==='archive'?'':'hNew','新建习惯'))
}
function hDayChoice(key,values){
 return '<div class="hDays" id="'+key+'">'+hDow.map(i=>btn('hToggle:'+key+':'+i,hWeekName(i),values.includes(i)?'chosen':'','aria-pressed="'+values.includes(i)+'"')).join('')+'</div>'
}
function hCapture(){
 for(const k of ['title','question','description','goal','unit','limit','start','freq','quota','interval','time']){
    const input=$('h_'+k);if(input)hForm[k]=['goal','quota','interval'].includes(k)?(input.value===''?null:Number(input.value)):input.value
 }
}
function hEditor(h){
 if(h)hForm={...h,days:[...h.days],notifyDays:[...h.notifyDays]};
 const e=hForm,number=e.mode==='number',editing=!!hBy(e.id);
 const {sumWeek,sumMonth,...normal}=hFrequencies;
 const freq=select('h_freq',number?hFrequencies:normal,e.freq);
 sheet('hEdit',editing?'编辑习惯':'新建习惯',
   seg('hMode',{yes:'完成与否',number:'可量化'},e.mode)+
   hField('h_title',e.title,number?'习惯名称，如阅读':'习惯名称，如早起')+hField('h_question',e.question,'打卡问题（选填）',120)+
   (number?'<div class="block">'+line('目标类型',select('h_limit',{min:'至少',max:'至多'},e.limit))+
    line(hSum(e)?'累计目标':'每日目标',hNumber('h_goal',e.goal??'','any'))+line('单位','<input id="h_unit" maxlength="12" placeholder="页、公里、分钟" value="'+esc(e.unit)+'">')+'</div>':'')+
   '<div class="block">'+line('开始日期',inputDate('h_start',e.start))+line('频率',freq)+
   (['interval','cycle'].includes(e.freq)?line('周期天数',hNumber('h_interval',e.interval??'')):'')+
   (['week','month','cycle'].includes(e.freq)?line('每期目标次数',hNumber('h_quota',e.quota??'')):'')+
   (e.freq==='days'?hDayChoice('days',e.days):'')+
   '<div class="line"><span>颜色</span>'+swatches('hColor',colors,e.color)+'</div></div>'+
   '<div class="block">'+line('定时提醒','<input id="h_notify" type="checkbox" '+(e.time?'checked':'')+'>')+
   (e.time?line('提醒时间',inputTime('h_time',e.time))+'<p class="hint">提醒日 · 仅在计划内且尚未达标时提醒</p>'+hDayChoice('notifyDays',e.notifyDays):'')+'</div>'+
   '<textarea id="h_description" maxlength="1000" placeholder="习惯说明（选填）">'+esc(e.description)+'</textarea>'+
   (editing?'<p class="hint">修改目标或频率会按新规则重新统计历史记录。</p>':'')+btn('hSave','保存习惯','cta full'))
}
function hSave(){
 hCapture();
 const e=hForm;e.title=e.title.trim();
 if(!e.title)return toast('请填写习惯名称');
 if(e.mode==='number'&&(!hNum(e.goal)||(!e.goal&&e.limit==='min')))return toast('请填写有效的目标值');
 if(e.mode==='yes'){e.goal=1;e.limit='min'}
 if(!['cycle','interval'].includes(e.freq))e.interval=2;
 if(!['week','month','cycle'].includes(e.freq))e.quota=1;
 if(!Number.isInteger(e.interval)||e.interval<1||e.interval>365)return toast('周期须为 1 到 365 天');
 if(!Number.isInteger(e.quota)||e.quota<1||e.quota>hMax(e))return toast('目标次数须为 1 到 '+hMax(e));
 if(e.time&&e.freq==='days'&&!e.days.some(i=>e.notifyDays.includes(i)))return toast('提醒日与计划日没有重合');
 if(e.time&&e.freq==='interval'&&e.interval%7===0&&!e.notifyDays.includes(dow(e.start)))return toast('请勾选开始日期对应的提醒日');
 if(Object.keys(e.log).some(d=>d<e.start))return toast('开始日期不能晚于已有打卡');
 const before=db.habits,list=[...before],i=list.findIndex(h=>h.id===e.id);
 if(i<0)list.unshift(e);else list[i]=e;
 try{const checked=checkHabits([e])[0];if(list.length>500)return toast('最多可保存 500 个习惯');list[i<0?0:i]=checked;db.habits=list}catch(err){return toast('请检查习惯设置和填写的数值')}
 if(!persist(!!e.time&&!e.archived)){db.habits=before;return}
 hFilter=e.archived?'archive':'active';hOffset=0;go('habits');toast('习惯已保存')
}

function hLogDialog(h,d){
 if(d>hToday())return toast('还不能记录未来');
 recordHabit=h.id;recordDay=d;recordFrom=modal;
 const r=h.log[d];
 sheet('hRecord',fmt(d)+' '+week(d),'<h2 class="wrap">'+esc(h.title)+'</h2><p class="hint wrap">'+esc(h.question||'今天完成了吗？')+(h.mode==='number'?' · '+hGoal(h):'')+'</p>'+
   (h.mode==='number'?'<div class="row amount">'+btn('hDelta:-1','−','soft')+'<input id="hValue" type="number" inputmode="decimal" min="0" step="any" placeholder="输入数值" value="'+(typeof r?.v==='number'?r.v:'')+'">'+btn('hDelta:1','＋','soft')+'</div>':'')+
   '<textarea id="hNote" maxlength="1000" placeholder="当天备注（选填）">'+esc(r?.note)+'</textarea>'+
   '<div class="row">'+btn('hWrite:ok',h.mode==='number'?'保存数值':'已完成','cta')+(h.mode==='yes'?btn('hWrite:miss','未完成','soft'):'')+btn('hWrite:skip','跳过','soft')+'</div>'+
   (r?btn('hWrite:clear','清除当天记录','danger full space'):'')+
   '<p class="hint">跳过不会中断连续记录。清除后恢复为未记录。</p>')
}
function hRecord(h,d,v,note,from){
 if(!h||!valid(d)||d>hToday())return;
 const log={...h.log},prev=h.log[d];
 if(v===null)delete log[d];else log[d]={v,note:note??prev?.note??''};
 const old=db.habits;
 db.habits=old.map(x=>x===h?{...x,start:d<x.start&&v!==null?d:x.start,log}:x);
 if(!persist()){db.habits=old;return}
 render();closeSheet();
 if(from==='hInfo')hInfo(hBy(h.id),true);
 toast(v===null?'已清除记录':v==='skip'?'已跳过':'已记录')
}
function hInfo(h,retain=false){
 const end=hToday(),s=habitSnapshot(h,end);
 if(!retain){hMonth=end.slice(0,8)+'01';hRange=30}
 const color=hColor(h),unit=hPeriodUnit(h);
 const start=startWeek(hMonth),month=hMonth.slice(0,7);
 let cells='';
 for(let i=0;i<7;i++)cells+='<small>'+week(plus(start,i))[1]+'</small>';
 for(let i=0;i<42;i++){
   const d=plus(start,i);
   if(d.slice(0,7)!==month){if(i<7)cells+='<span></span>';continue}
   const st=hSum(h)&&typeof h.log[d]?.v==='number'?'logged':hState(h,d);
   cells+=btn('hRecord:'+h.id+':'+d,Number(d.slice(-2)),'hc '+st+(d===end?' currentDay':'')+(h.log[d]?.note?' annotated':''),`aria-label="${fmt(d)} ${(hStatusText[st]||"已记录")}" ${d>end?'disabled':''}`)
 }
 const [year,m]=month.split('-');
 const period=plus(end,1-hRange);
 const logs=Object.entries(h.log).filter(([d])=>d>=period&&d<=end).sort((a,b)=>b[0].localeCompare(a[0]));
 const value=logs.reduce((n,[d,r])=>n+(r.v==='skip'?0:r.v),0);
 const bars=hDow.map(i=>{
   const count=logs.filter(([d,r])=>dow(d)===i&&(hSum(h)?r.v!=='skip':hState(h,d)==='ok')).length;
   return [hWeekName(i),count]
 });
 const peak=Math.max(1,...bars.map(x=>x[1]));
 const path=s.trend.map(([day,v],i)=>(i?'L':'M')+(298-diff(day,end)*296/89)+' '+(82-v*.78)).join(' ');
 const notes=logs.filter(([d,r])=>r.note).map(([d,r])=>btn('hRecord:'+h.id+':'+d,'<small>'+fmt(d,false)+'</small><span class="grow wrap">'+esc(r.note)+'</span>','line')).join('');
 const metric=(n,t)=>'<div><strong>'+n+'</strong><small>'+t+'</small></div>';
 const stats='<div class="hMetrics">'+metric(s.streak,'连续'+unit+'数')+metric(s.best,'最佳连续')+metric(hSum(h)?s.count:s.done,hSum(h)?'记录天数':'达标天数')+metric(s.score+'%','习惯强度')+'</div>';
 sheet('hInfo','习惯详情',`<div class="hDetail" ${color}><h2 class="wrap">${esc(h.title)}</h2><p class="hint wrap">${[hLabel(h),hGoal(h),h.time,esc(h.description)].filter(Boolean).join(' · ')}</p>
   <div class="row space">${btn('hEdit:'+h.id,ic('edit',17)+'编辑','soft')}${btn('hArchive:'+h.id,h.archived?'恢复习惯':'归档','soft')}${btn('hDelete:'+h.id,'删除','danger')}</div>
   ${stats}
   <div class="panel space"><div class="row">${icon('hMonth:'+h.id+':-1','left','上个月')}<strong>${year} 年 ${Number(m)} 月</strong>${icon('hMonth:'+h.id+':1','right','下个月')}</div>
   <div class="hHistory">${cells}</div><div class="hLegend">${hSum(h)?'<i class="logged"></i>已记录':'<i class="ok"></i>达标<i class="miss"></i>未达标'}<i class="skip"></i>跳过</div></div>
   <p class="hint">点日期补记或修改。记录更早的日期会将开始日提前。</p>
   <div class="panel"><h3>习惯强度 · 近 90 天</h3>
   <svg viewBox="0 0 300 94" class="hPlot" aria-label="强度趋势"><path d="M1 4H299M1 43H299M1 82H299" stroke="var(--line)" stroke-dasharray="4 3"/><path d="${path}" stroke="currentColor" stroke-width="3" fill="none" stroke-linejoin="round" stroke-linecap="round"/>${s.trend.length?'<circle cx="'+(298-diff(s.trend[s.trend.length-1][0],end)*296/89)+'" cy="'+(82-s.score*.78)+'" r="3" fill="currentColor"/>':''}</svg>
   <small>近期达标的权重更高，跳过不扣分。每周、每月和自定义周期按期统计，周一开始。</small></div>
   <div class="section">完成频率</div>
   ${seg('hRange:'+h.id,{7:'7 天',30:'30 天',90:'90 天',365:'一年'},String(hRange))}
   <div class="panel"><strong>${logs.filter(([d,r])=>hSum(h)?r.v!=='skip':hState(h,d)==='ok').length} ${hSum(h)?'天有记录':'天达标'}${h.mode==='number'?' · 累计 '+Number(value.toFixed(3))+' '+esc(h.unit):''}</strong>
   <div class="hBars">${bars.map(([label,n])=>'<div><small>'+n+'</small><b style="height:'+(3+68*n/peak)+'px"></b><small>'+label+'</small></div>').join('')}</div></div>
   ${notes?'<div class="section">打卡备注</div><div class="block">'+notes+'</div>':''}
   <div class="row space">${btn('hMove:'+h.id+':-1','上移','soft')}${btn('hMove:'+h.id+':1','下移','soft')}</div></div>`)
}
function hSettings(){
 const sw=(id,label,v)=>line(label,'<input type="checkbox" id="'+id+'" '+(v?'checked':'')+'>');
 sheet('hSettings','习惯设置','<div class="block">'+line('列表排序',select('h_sort',hOrders,db.hSort))+sw('reverseDays','今天排在左侧',db.reverseDays)+sw('lateNight','凌晨 3 点切换打卡日',db.lateNight)+'</div><p class="hint">凌晨选项仅改变习惯页的今日归属，提醒仍按实际日期发送。习惯详情支持手动调整顺序。</p><div class="block">'+row('hLoop','habit','导入 Loop 习惯','.db')+row('hCSV','save','导出习惯明细','CSV')+row('backup','save','完整备份','JSON')+'</div>')
}
function hCsv(){
 const quote=x=>{let v=String(x??'');if(/^\s*[=+@-]/.test(v))v="'"+v;return '"'+v.replaceAll('"','""')+'"'};
 const rows=[['习惯','日期','状态','数值','单位','备注','目标','频率','归档']];
 for(const h of db.habits){
   const entries=Object.entries(h.log).sort((a,b)=>a[0].localeCompare(b[0]));
   if(!entries.length)entries.push(['',{}]);
   for(const [d,r] of entries)rows.push([h.title,d,hSum(h)&&typeof r.v==='number'?'已记录':hStatusText[hState(h,d)],typeof r.v==='number'?r.v:'',h.unit,r.note,h.mode==='yes'?'完成':(h.limit==='max'?'至多':'至少')+h.goal,hLabel(h),h.archived?'是':'否'])
 }
 exportFile('晴日历-习惯-'+now+'.csv','\ufeff'+rows.map(r=>r.map(quote).join(',')).join('\r\n'),'text/csv')
}
function hAction(a,k,d){
 const h=hBy(k);
 switch(a){
  case 'hLoop':return sheet('hLoop','从 Loop 导入习惯','<p class="hint">在 Loop 的设置中选择「导出完整备份」，然后选取导出的 SQLite 数据库。支持 2.3.2 版表结构。安装包和 CSV 不能用于此入口。选择后可预览，再确认合并。</p>'+btn('hBrowse','选择备份文件','cta full'));
  case 'hBrowse':if(!native?.importLoop)return toast('请在安卓客户端导入');return native.importLoop();
  case 'hMerge':{
    const before=db.habits;
    if(!loopPreview.length||before.length+loopPreview.length>500)return toast('合并后超过 500 个习惯');
    db.habits=before.concat(loopPreview);
    if(!persist(loopPreview.some(h=>h.time&&!h.archived))){db.habits=before;return}
    loopPreview=[];hFilter='active';go('habits');return toast('已合并习惯记录')
  }
  case 'hNew':return hEditor({...hBase(),id:'u'+uid(),start:hToday()});
  case 'hEdit':return hEditor(h);
  case 'hSave':return hSave();
  case 'hMode':
   if(hForm.mode!==k&&Object.keys(hForm.log).length)return toast('已有打卡记录，无法切换类型');
   hCapture();hForm.mode=k;if(k==='yes'&&hSum(hForm))hForm.freq='daily';return hEditor();
  case 'hColor':hCapture();hForm.color=+k;break;
  case 'hToggle':{
    hCapture();const days=hForm[k];if(days.length===1&&days.includes(+d))return toast('至少选择一天');
    hForm[k]=days.includes(+d)?days.filter(n=>n!==+d):[...days,+d];break}
  case 'hPrev':if(valid(plus(hToday(),-7*(hOffset+1)-6)))hOffset++;return render();
  case 'hNext':hOffset=Math.max(0,hOffset-1);return render();
  case 'hNow':hOffset=0;return render();
  case 'hFilter':hFilter=k;return render();
  case 'hSettings':return hSettings();
  case 'hCSV':return hCsv();
  case 'hTap':
   if(h.mode==='yes'&&hPlanned(h,d)&&!h.log[d]?.note&&hState(h,d)!=='skip')return hRecord(h,d,hState(h,d)==='ok'?null:1);
   return hLogDialog(h,d);
  case 'hRecord':return hLogDialog(h,d);
  case 'hWrite':{
    let v=k==='clear'?null:k==='skip'?'skip':k==='miss'?0:1;
    if(k==='ok'&&$('hValue')){
      v=$('hValue').valueAsNumber;
      if(!hNum(v))return toast('请填写有效的非负数值')
    }
    return hRecord(hBy(recordHabit),recordDay,v,$('hNote').value,recordFrom)
  }
  case 'hDelta':$('hValue').value=Math.max(0,Number((Number($('hValue').value)+Number(k)).toFixed(3)));return;
  case 'hInfo':return hInfo(h);
  case 'hMonth':{
    const dest=moveMonth(hMonth,+d);if(valid(dest)&&dest<=hToday()){hMonth=dest;hInfo(h,true)}return}
  case 'hRange':{const top=$('sheet').scrollTop;hRange=+d;hInfo(h,true);$('sheet').scrollTop=top;return}
  case 'hArchive':h.archived=!h.archived;return commit(h.archived?'已归档，提醒已暂停':'已恢复习惯',!!h.time&&!h.archived);
  case 'hDelete':fold();return sheet('hDelete','删除习惯？','<p class="hint wrap">删除「'+esc(h.title)+'」会一起删除所有打卡和备注。想保留历史可以选择归档。</p><div class="row">'+btn('close','取消','soft')+btn('hRemove:'+k,'确认删除','danger')+'</div>');
  case 'hRemove':db.habits=db.habits.filter(x=>x.id!==k);return commit('习惯已删除');
  case 'hMove':{
    const index=db.habits.indexOf(h),target=index+Number(d);
    if(!db.habits[target])return toast('已经到达列表边界');
    db.habits.splice(index,1);db.habits.splice(target,0,h);db.hSort='manual';return commit('已调整顺序')}
 }
 const top=$('sheet').scrollTop;hEditor();$('sheet').scrollTop=top
}
function hChange(k,t){
 if(['h_freq','h_notify'].includes(k)){
   const top=$('sheet').scrollTop;hCapture();
   if(k==='h_notify')hForm.time=t.checked?'20:00':'';
   hEditor();$('sheet').scrollTop=top;
 }else if(['h_sort','reverseDays','lateNight'].includes(k)){
    if(k==='h_sort')db.hSort=t.value;else db[k]=t.checked;
    persist();render()
 }
}
function openHabitLink(id){
 if(modal||picking){toast('请先完成当前编辑，再打开习惯');return}
 hOffset=0;hFilter='active';go('habits');const h=hBy(id);
 if(h&&!h.archived)hLogDialog(h,now)
}
let holdTimer,holdPoint;
function stopHold(){clearTimeout(holdTimer);holdPoint=null}
document.addEventListener('pointerdown',ev=>{
 const b=ev.target.closest('[data-a^="hTap:"]');if(!b||b.disabled)return;
 const [,id,d]=b.dataset.a.split(':');holdPoint={x:ev.clientX,y:ev.clientY};
 holdTimer=setTimeout(()=>{if(!holdPoint)return;skipClick=true;drag=null;hLogDialog(hBy(id),d);stopHold()},470)
});
document.addEventListener('pointermove',ev=>{if(holdPoint&&Math.hypot(holdPoint.x-ev.clientX,holdPoint.y-ev.clientY)>7)stopHold()});
for(const name of ['pointerup','pointercancel'])document.addEventListener(name,stopHold);
// Convert exported records only. No attempt to read another app's private storage.
let loopPreview=[];
function convertLoop(rows){
 const palette=[6,1,4,4,0,0,5,5,3,3,3,3,2,2,2,2,6,2,0,4];
 if(!Array.isArray(rows))throw Error('无效备份');
 return checkHabits(rows.map(o=>{
   if(![0,1].includes(o.type)||!Array.isArray(o.records))throw Error();
   const number=o.type===1,den=Number(o.freq_den),num=Number(o.freq_num);
   if(!Number.isInteger(den)||!Number.isInteger(num)||num<1||den<num||den>365)throw Error();
   const h={...hBase(),id:'uloop'+(o.uuid||o.id),title:o.name,question:o.question||'',description:o.description||'',
     archived:!!o.archived,color:palette[o.color]??3,mode:number?'number':'yes',start:now};
   if(number){
     h.limit=o.target_type===1?'max':'min';h.goal=o.target_value??0;h.unit=o.unit||'';
     h.freq=den===7?'sumWeek':den===30||den===31?'sumMonth':'daily'
   }else if(den>1&&num<den){
     h.freq=den===7?'week':den===30?'month':'cycle';
     h.quota=num;h.interval=den
   }
   if(Number.isInteger(o.reminder_hour)&&Number.isInteger(o.reminder_min)&&o.reminder_days){
     h.time=pad(o.reminder_hour)+':'+pad(o.reminder_min);
     h.notifyDays=hDow.filter(day=>o.reminder_days&(1<<day))
   }
   for(const [date,raw,note] of o.records){
     if(!valid(date)||!Number.isInteger(raw))throw Error();
     if(raw<0)continue;
     if(!number&&raw>3)throw Error();
     h.log[date]={v:number?raw/1000:raw===3?'skip':raw===0?0:1,note:note||''};
     if(date<h.start)h.start=date
   }
   return h
 }))
}
function receiveLoop(text){
 try{
   const incoming=convertLoop(JSON.parse(text)),ids=new Set(db.habits.map(h=>h.id));
   loopPreview=incoming.filter(h=>!ids.has(h.id));
   if(!loopPreview.length)return toast('未找到新习惯，已导入的记录会自动跳过');
   const n=loopPreview.reduce((a,h)=>a+Object.keys(h.log).length,0);
   sheet('loopPreview','导入 Loop 习惯','<p class="hint">将新增 '+loopPreview.length+' 个习惯、'+n+' 条打卡，跳过 '+(incoming.length-loopPreview.length)+' 个重复习惯。已有记录会保留。导入后请核对频率和提醒日，强度将按晴日历规则计算。</p>'+
     '<div class="block">'+loopPreview.map(h=>'<div class="line"><strong class="grow clip">'+esc(h.title)+'</strong><small>'+hLabel(h)+' '+hGoal(h)+'</small></div>').join('')+'</div>'+btn('hMerge','确认合并','cta full'))
 }catch(e){loopPreview=[];toast('备份中有不支持的习惯或数据格式')}
}
