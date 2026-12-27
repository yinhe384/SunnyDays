'use strict';
const $=id=>document.getElementById(id), native=window.Android, KEY='qingri.v1';
const esc=s=>String(s??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const btn=(action,label,cls='',extra='')=>`<button type="button" data-a="${esc(action)}" class="${cls}" ${extra}>${label}</button>`;
const icon=(a,k,label,cls='')=>btn(a,ic(k),'icon '+cls,`aria-label="${label}"`);
const line=(label,el)=>`<label class="line"><span>${label}</span>${el}</label>`;
const row=(a,i,label,value='')=>btn(a,ic(i,20)+'<span class="grow">'+label+'</span><small>'+esc(value)+'</small>'+ic('right',16),'line');
const seg=(a,o,v)=>'<div class="segment">'+Object.entries(o).map(([k,t])=>btn(a+':'+k,t,v===k?'selected':'')).join('')+'</div>';
const empty=(i,title,txt,a='',label='')=>`<div class="empty">${ic(i,43)}<h3>${title}</h3>${txt}${a?btn(a,label,'soft'):''}</div>`;
const colors=['#4175f7','#fa699a','#fc8653','#1fb89b','#9674ed','#24a6d7','#e74d55'];
const navItems={home:['day','倒数日'],cal:['calendar','日历'],habits:['habit','习惯'],tasks:['task','待办'],prefs:['settings','我的']};
let db=initial(),page='home',filter='own',view='month',taskView='open',chosen=today(),now=today(),events=[],modal='',timer,draft,editDay,origin='',restoreData,readError=false;
try{let raw=native?native.load():localStorage.getItem(KEY);if(raw)db=validateData(JSON.parse(raw))}catch(e){readError=true}
function toast(s){$('toast').textContent=s;$('toast').hidden=false;clearTimeout(timer);timer=setTimeout(()=>$('toast').hidden=true,2600)}
function appearance(){
 const systemDark=native?.night?native.night():matchMedia('(prefers-color-scheme:dark)').matches;
 const dark=db.theme==='dark'||(db.theme==='auto'&&systemDark);
 document.body.classList.toggle('dark',dark);
 const palette=native?.palette?native.palette(dark):'';
 if(palette)for(const [key,value] of Object.entries(JSON.parse(palette)))document.body.style.setProperty('--'+key,value);
 if(native)native.bars(dark)
}
function persist(request=false){
 if(readError){toast('读取失败，请先从「我的」恢复备份');return false}
 try{
   const raw=JSON.stringify(db);
   if(new TextEncoder().encode(raw).length>20000000)throw Error('数据过大');
   if(native){
     const rules=allEvents(db).filter(e=>e.type==='day'||e.alarm>=0).map(e=>({id:e.id,title:e.title,date:e.date,type:e.type,time:e.time||'09:00',alarm:e.alarm,repeat:e.repeat,done:e.done,dates:e.dates?.filter(s=>s>='1901-01-01')}));
     rules.push(...db.habits.filter(h=>!h.archived).map(h=>hRule(h,now)));
     if(!native.store(raw,JSON.stringify({pin:db.pin,rules}),request))throw Error()
   }else localStorage.setItem(KEY,raw);
   return true
 }catch(e){toast('保存失败，请检查剩余存储空间');return false}
}
function sheet(name,title,body){
 modal=name;$('overlay').hidden=false;$('main').inert=true;$('nav').inert=true;
 $('sheet').innerHTML=`<div class="head"><h2>${title}</h2><div class="grow"></div>${name==='edit'?btn('save','保存','mini'):''}${icon('close','close','关闭')}</div>${body}`;
 $('sheet').scrollTop=0
}
function closeSheet(){modal='';$('overlay').hidden=true;$('sheet').innerHTML='';$('main').inert=false;$('nav').inert=false}
function back(){if(picking){pickerBack();return true}if(opened){fold();return true}if(modal==='hRecord'&&recordFrom==='hInfo'){hInfo(hBy(recordHabit),true);return true}if(['lunar','cat'].includes(modal)){editor();return true}if(modal){if(modal==='confirmDelete'&&!fromSwipe){detail(draft.id,editDay)}else closeSheet();return true}if(page!=='home'){go('home');return true}return false}
function go(p){if(p==='habits')hOffset=0;if(p==='home')filter='own';page=p;closeSheet();render();$('main').scrollTop=0}
function commit(msg,request=false){if(persist(request)){closeSheet();render();if(msg)toast(msg)}}
function header(title,sub='',extra=''){
 return `<header><h1>${title}</h1><span>${sub}</span><div class="grow"></div>${extra}${page==='prefs'?'':btn('add',ic('plus',23),'add','aria-label="新建"')}</header>`
}
function order(a,b){return (a.days<0)-(b.days<0)||Math.abs(a.days)-Math.abs(b.days)}
function dayItems(){
 const items=events.filter(e=>e.type==='day').map(e=>occurrence(e,now));
 return items.sort((a,b)=>Number(b.e.id===db.pin)-Number(a.e.id===db.pin)||Number(a.e.builtin||0)-Number(b.e.builtin||0)||order(a,b))
}
function swipeRow(e,d,body,featured=false){
 const label=e.builtin?'隐藏':'删除';
 return `<div class="swipe${featured?' featured':''}"><div class="face">${body}</div>${btn('swipeDelete:'+e.id+':'+d,ic('trash',20)+label,'reveal','tabindex="-1" aria-hidden="true"')}</div>`
}
function coverClass(v){return isPhoto(v)?'photo':'tone'+v}
function hero({e,date,days},featured=false){
 let num=days===0?'今天':Math.abs(days),suffix=days===0?'':days>0?'天后':'天前';
 const image=isPhoto(e.cover)?'<img alt="" src="'+e.cover+'">':'';
 const content=image+`<div class="heroTitle">${db.pin===e.id?ic('pin',17):''}<span class="clip">${esc(e.title)}</span></div><div class="heroNum"><b class="${String(num).length>3?'long':''}">${num}</b>${suffix}</div><div class="heroDate">${fmt(date)}　${week(date)}${e.time?' '+e.time:''}</div>`;
 let css='hero '+coverClass(e.cover);
 return featured?swipeRow(e,date,btn('detail:'+e.id+':'+date,content,css,'id="hero"'),true):'<div class="'+css+'">'+content+'</div>'
}
function dayRow({e,date,days}){
 return swipeRow(e,date,btn('detail:'+e.id+':'+date,sticker(e)+`<div class="grow"><strong class="clip">${esc(e.title)}</strong><small>${fmt(date)} ${week(date)} ${e.repeat!=='none'?ic('repeat',13):''}</small></div><span class="number ${days<0?'old':days===0?'today':''}"><b>${days===0?'今天':Math.abs(days)}</b>${days===0?'':days>0?'天后':'天前'}</span>`,'card'))
}
function home(){
 const list=dayItems();
 const filters={own:'我的日子',all:'全部',fest:'节日',past:'已过去'};
 const rows=list.filter(x=>filter==='all'||(filter==='own'?!x.e.builtin:filter==='fest'?x.e.builtin:x.days<0));
 const selected=rows.find(x=>!x.e.builtin);
 if(db.sort==='late')rows.sort((a,b)=>b.days-a.days);
 if(db.sort==='new')rows.sort((a,b)=>db.items.indexOf(b.e)-db.items.indexOf(a.e));
 return header('倒数日',fmt(now,false)+' '+week(now),icon('search','search','搜索')+icon('alerts','bell','提醒中心',events.some(e=>e.alarm>=0&&next(e,now))||db.habits.some(h=>h.time&&!h.archived)?'dot':''))+
 (selected?hero(selected,true):'')+
 '<div class="tabs">'+Object.entries(filters).map(([k,v])=>btn('filter:'+k,v,filter===k?'selected':'')).join('')+icon('sort','sort','排序与筛选')+'</div>'+
 '<div class="stack">'+(rows.map(dayRow).join('')||empty('day',filter==='past'?'没有过去的日子':filter==='fest'?'没有显示的节日':'记下一个重要日子',filter==='past'?'过去的日期会自动显示已过天数':'',filter==='fest'?'holidays':'add:day',filter==='fest'?'管理节日':'新建倒数日'))+'</div>'
}
function onDate(date){return events.filter(e=>next(e,date)===date).concat(hEvents(date)).sort((a,b)=>(a.time||'').localeCompare(b.time||''))}
function taskDone(e,d){return e.done?.includes(d)}
function itemRow(e,d,full=false){
 if(e.id.startsWith('u'))return hRow(e,d);
 let checked=taskDone(e,d),time=e.time||'全天',desc=[full?fmt(d,d.slice(0,4)!==now.slice(0,4))+' '+week(d):'',time+(e.end?' – '+e.end:''),e.place||e.category].filter(Boolean).map(esc).join(' · ');
 return swipeRow(e,d,`<div class="card ${checked?'done':''}">${e.type==='task'?btn('tick:'+e.id+':'+d,checked?ic('check',18):'','tick '+(checked?'checked':''),'aria-label="切换完成状态"'):e.type==='day'?sticker(e):'<i class="bullet" style="background:'+colors[e.color]+'"></i>'}${btn('detail:'+e.id+':'+d,'<strong class="clip">'+esc(e.title)+'</strong><small class="'+(full&&d<now&&!checked?'past':'')+'">'+desc+'</small>','grow','style="text-align:left;justify-content:stretch"')}${e.alarm>=0?ic('bell',16):''}</div>`)
}
function startWeek(s){return plus(s,-((dow(s)+(db.monday?6:0))%7))}
function calendar(){
 let start=startWeek(view==='month'?chosen.slice(0,8)+'01':chosen);
 let count=view==='day'?0:view==='week'?7:plus(start,35).slice(0,7)===chosen.slice(0,7)?42:35;
 let grid='';
 for(let i=0;i<Math.min(count,7);i++)grid+='<span class="weekday">'+week(plus(start,i))[1]+'</span>';
 for(let i=0;i<count;i++){
  let d=plus(start,i),es=onDate(d),label=es.find(e=>e.builtin)?.title||terms[d],sub=label||lunar(d).short;
  grid+=btn('date:'+d,Number(d.slice(-2))+(db.showLunar?'<small>'+sub+'</small>':'')+'<div class="marks">'+es.slice(0,3).map(e=>`<i style="color:${chosen===d?'white':colors[e.color??6]}"></i>`).join('')+'</div>',
  'cell '+(chosen===d?'chosen ':'')+(now===d?'now ':'')+(label?'festival ':'')+(view==='month'&&chosen.slice(0,7)!==d.slice(0,7)?'other':''),valid(d)?'aria-label="'+d+'"':'disabled')
 }
 const group=view==='week'?Array.from({length:7},(_,i)=>plus(start,i)).filter(d=>valid(d)&&(d===chosen||onDate(d).length)):[chosen];
 return header('日历','',icon('search','search','搜索')+btn('today','今天','mini'))+seg('view',{month:'月',week:'周',day:'日'},view)+
 `<div class="panel" id="calSwipe"><div class="row">${btn('jump',fmt(chosen).replace(/\d+日$/,'')+(view==='day'?Number(chosen.slice(-2))+'日':'')+' ▾','calTitle')}<div class="grow"></div>${icon('step:-1','left','上一页')}${icon('step:1','right','下一页')}</div>${grid?'<div class="calgrid">'+grid+'</div>':''}</div>`+
 group.map(d=>`<div class="section">${fmt(d,false)} ${week(d)} <small>${db.showLunar?'农历'+lunar(d).text:''} ${terms[d]||''}</small>${btn('plan:'+d,ic('plus',18)+' 日程')}</div><div class="stack agenda">${onDate(d).map(e=>itemRow(e,d)).join('')||empty('calendar','这天还没有安排','','plan:'+d,'添加日程')}</div>`).join('')
}
function tasks(){
 let rows=[];
 for(let e of events.filter(e=>e.type==='task')){
   if(taskView==='done'){for(let date of e.done||[])rows.push({e,date})}
   else {
     let d=e.repeat==='none'?e.date:next(e,now);
     while(d&&taskDone(e,d))d=next(e,plus(d,1));
     if(d&&(taskView!=='today'||d===now))rows.push({e,date:d})
   }
 }
 rows.sort((a,b)=>(taskView==='done'?-1:1)*(a.date+(a.e.time||'')).localeCompare(b.date+(b.e.time||'')));
 return header('待办',rows.length+' 项',icon('search','search','搜索'))+seg('tasks',{open:'未完成',today:'今天',done:'已完成'},taskView)+'<div class="stack agenda">'+(rows.map(({e,date})=>itemRow(e,date,true)).join('')||empty('task',taskView==='done'?'还没有完成记录':'没有待处理的事项',taskView==='done'?'勾选待办后可在这里查看':'','add:task','新建待办'))+'</div>'
}

function swatches(id,palette,current){
 return '<div class="swatches">'+palette.map((color,i)=>btn(id+':'+i,current===i?ic('check',16):'','swatch',`aria-label="颜色 ${i+1}" style="background:${color}"`)).join('')+'</div>'
}
function prefs(){
 const toggle=(id,label)=>line(label,`<input type="checkbox" id="${id}" ${db[id]?'checked':''}>`);
 return header('我的','晴日历  1.4')+
 '<div class="block">'+row('alerts','bell','提醒中心',native?(native.enabled()?'通知已开启':'通知未开启'):'应用内查看')+row('calc','calc','日期计算器')+row('holidays','sun','节日管理',db.showFest?'已开启':'已关闭')+row('widget','grid','桌面小组件')+'</div>'+
 '<div class="block">'+line('外观',select('theme',{auto:'跟随系统',light:'浅色',dark:'深色'},db.theme))+line('主题色','<span class="muted">'+(native?.palette&&!native.palette(false)?'莫奈默认配色':'莫奈 · 跟随系统')+'</span>')+toggle('showLunar','农历和节气')+toggle('monday','每周从周一开始')+'</div>'+
 '<div class="block">'+row('backup','save','导出备份',(db.items.length+db.habits.length)+' 条记录')+row('restore','repeat','恢复备份')+row('hLoop','habit','导入 Loop 习惯','.db')+row('hCSV','habit','导出习惯明细','CSV')+row('ics','calendar','导出到其他日历','ICS')+'</div><p class="hint">数据仅保存在本机。卸载前请导出备份，换机时可在这里恢复。</p>'
}
function render(){
 fold();
 events=allEvents(db);appearance();
 $('nav').innerHTML=Object.entries(navItems).map(([k,[i,t]])=>btn('go:'+k,ic(i,23)+t,page===k?'active':'','aria-label="'+t+'"')).join('');
 $('main').innerHTML=({home,cal:calendar,habits,tasks,prefs})[page]();
}
const uid=()=>'e'+Date.now().toString(36)+Math.random().toString(36).slice(2,8);
function add(type,date){
 if(type==='habit'||(!type&&page==='habits'))return hAction('hNew');
 type=type||({cal:'plan',tasks:'task'})[page]||'day';
 draft={id:uid(),type,title:'',date:date||(page==='cal'?chosen:now),time:type==='plan'?'09:00':'',end:'',alarm:-1,category:type==='plan'?'工作':'生活',color:type==='plan'?3:0,repeat:'none',cover:0,place:'',note:'',done:[],pin:false};
 origin='new'; editor()
}
function covers(v){
 const names=['莫奈主色','莫奈辅色','莫奈点缀色','深色'];
 return '<div class="swatches coverOptions">'+names.map((name,i)=>btn('cover:'+i,v===i?ic('check',17):'','cover tone'+i+(v===i?' selected':''),'aria-label="'+name+'"')).join('')+
 btn('photo',isPhoto(v)?'<img alt="" src="'+v+'">':ic('gallery',18),'cover gallery'+(isPhoto(v)?' selected':''),'aria-label="从相册选择封面"')+'</div>'
}
function applyCover(v){
 if(!['edit','detail'].includes(modal))return;
 draft.cover=v;
 $('sheet').querySelector('.coverOptions').outerHTML=covers(v);
 if(modal==='detail')$('sheet').querySelector('.hero').outerHTML=hero({e:draft,date:editDay,days:diff(now,editDay)})
}
function receivePhoto(s){
 if(!isPhoto(s))return toast('图片无法读取，请换一张试试');
 applyCover(s);
 toast('已选封面，保存后生效')
}
function pickPhoto(){
 if(native)return native.photo();
 const input=document.createElement('input');input.type='file';input.accept='image/*';
 input.onchange=async()=>{
   if(!input.files[0])return;
   try{
     const bitmap=await createImageBitmap(input.files[0]);
     const canvas=document.createElement('canvas');canvas.width=800;canvas.height=400;
     const scale=Math.max(800/bitmap.width,400/bitmap.height),w=bitmap.width*scale,h=bitmap.height*scale;
     canvas.getContext('2d').drawImage(bitmap,(800-w)/2,(400-h)/2,w,h);bitmap.close();
     receivePhoto(canvas.toDataURL('image/jpeg',.76))
   }catch(err){toast('无法使用这张图片')}
 };
 input.click()
}
function editor(){
 const e=draft,isDay=e.type==='day',l=lunar(e.date),{festival,...repeat}=repeatNames;
 let choices=Object.fromEntries([...new Set([...cats,...db.items.map(x=>x.category),e.category])].map(c=>[c,c]));
 sheet('edit',(origin==='new'?'新建':'编辑')+types[e.type],
 seg('type',origin==='new'?{...types,habit:'习惯'}:types,e.type)+`<input class="field titleInput" id="title" placeholder="${isDay?'想记住什么日子？':e.type==='plan'?'日程名称':'要做什么？'}" maxlength="60" value="${esc(e.title)}">`+
 '<div class="block">'+line('日期',inputDate('date',e.date))+
 btn('lunar','<span class="grow">农历选日</span><span class="pickField">'+l.y+'年'+l.text+ic('right',16)+'</span>','line')+
 line('重复',select('repeat',repeat,e.repeat))+
 line('全天',`<input type="checkbox" id="allday" ${!e.time?'checked':''}>`)+
 (e.time?line(e.type==='day'?'目标时间':'开始时间',inputTime('time',e.time))+(e.type==='plan'?line('结束时间',inputTime('end',e.end)):''):'')+
 line(e.time?'提醒':'提醒 · 09:00',select('alarm',reminders,e.alarm))+'</div>'+
 (e.repeat==='lunar'?'<p class="hint">按农历月日重复，闰月仅在相同闰月出现。遇小月取当月最后一天。</p>':'')+
 '<div class="block">'+line('分类',select('category',{...choices,'__new__':'＋ 自定义分类'},e.category))+
 (isDay?'<div class="line coverLine"><span>卡片封面</span>'+covers(e.cover)+'</div>'+line('置顶显示',`<input type="checkbox" id="pin" ${e.pin?'checked':''}>`):line('颜色',swatches('color',colors,e.color)))+
 (e.type==='plan'?line('地点',`<input id="place" placeholder="选填" maxlength="100" value="${esc(e.place)}">`):'')+
 '</div><textarea id="note" maxlength="2000" placeholder="添加备注">'+esc(e.note)+'</textarea>'+
 btn('save','保存','cta full'));
}
function collect(){
 for(let key of ['title','date','time','end','place','note','category','repeat'])if($(key)&&($(key).value!=='__new__'||key!=='category'))draft[key]=$(key).value;
 if($('pin'))draft.pin=$('pin').checked;
 draft.alarm=Number($('alarm').value);
 if(!valid(draft.date))draft.date=now
}
function save(){
 if($('time')&&!$('time').value)return toast('请设置时间，或选择全天');
 if(!valid($('date').value))return toast('请选择 1901 至 2100 年的有效日期');
 collect();
 let {pin,...e}=draft;e.title=e.title.trim();
 if(!e.title){$('title').focus();return toast('请填写名称')}
 
 if(e.type!=='plan'){e.end='';e.place=''}
 if(!e.time)e.end='';
 if(e.end&&e.time>=e.end)return toast('结束时间应晚于开始时间');
 let old=db.items.find(x=>x.id===e.id);
 if(old&&(old.type!==e.type||old.repeat!==e.repeat||old.date!==e.date))e.done=[];
 if(!old&&db.items.length>=2500)return toast('已达到 2500 条上限');
 db.items=[e,...db.items.filter(x=>x.id!==e.id)];
 if(pin&&e.type==='day')db.pin=e.id;else if(db.pin===e.id)db.pin='';
 chosen=e.date;filter='own';taskView='open';
 if(page!=='cal')page={day:'home',plan:'cal',task:'tasks'}[e.type];
 let late=e.alarm>=0&&e.repeat==='none'&&new Date(e.date+'T'+(e.time||'09:00')).getTime()-e.alarm*60000<=Date.now();
 commit(late?'已保存，所选提醒时间已过':'已保存',e.alarm>=0&&!late);
 $('main').scrollTop=0
}
function lunarPicker(){
 let {y,m,d}=lunar(draft.date);
 sheet('lunar','农历选日','<div class="picker">'+select('ly',Object.fromEntries(Array.from({length:201},(_,i)=>[1900+i,(1900+i)+'年'])),y)+select('lm',{},m)+select('ld',{},d)+'</div><p class="hint" id="solar"></p>'+btn('chooseLunar','使用此日期','cta full'));
 syncLunar(m,d)
}
function syncLunar(m=+$('lm').value,d=+$('ld').value){
 let list=months.filter(x=>x[1]===+$('ly').value);
 let month=list.find(x=>x[2]===m)||list.find(x=>x[2]===Math.abs(m))||list[0];
 setField($('lm'),month[2],list.map(x=>[String(x[2]),lunarMonth(x[2])]));
 setField($('ld'),Math.min(Math.max(1,d),month[3]),Array.from({length:month[3]},(_,i)=>[String(i+1),lunarDay(i+1)]));
 let date=plus(month[0],+$('ld').value-1);$('solar').dataset.date=date;$('solar').textContent='公历 '+fmt(date)+' '+week(date)
}
function updateClock(){
 const out=$('countdown');
 if(!out)return;
 const delta=new Date(out.dataset.at).getTime()-Date.now(),n=Math.floor(Math.abs(delta)/1000);
 out.textContent=(delta>0?'还剩 ':'已过 ')+Math.floor(n/86400)+' 天  '+[Math.floor(n/3600)%24,Math.floor(n/60)%60,n%60].map(pad).join(':')
}
setInterval(updateClock,1000);
function detail(id,date){
 fromSwipe=false;
 const e=events.find(x=>x.id===id);if(!e)return;
 draft={...e,pin:id===db.pin};editDay=date||occurrence(e,now).date;
 const d=editDay,isDay=e.type==='day';
 sheet('detail',types[e.type]+'详情',
 (isDay?hero({e,date:d,days:diff(now,d)}):'')+
 `<h2 class="wrap detailTitle">${esc(e.title)}</h2><p class="hint">${fmt(d)} ${week(d)}　${e.time?e.time+(e.end?' – '+e.end:''):'全天'}　农历${lunar(d).text}<br>${esc(e.category)} · ${repeatNames[e.repeat]} ${e.alarm<0?'':' · '+reminders[e.alarm]+(!e.time?' (09:00)':'')}${e.place?'<br>'+esc(e.place):''}</p>`+
 (isDay?'<div class="live" id="countdown" data-at="'+d+'T'+(e.time||'00:00')+'"></div>':'')+
 (e.note?'<p class="wrap panel space">'+esc(e.note)+'</p>':'')+
 (e.builtin?'<div class="block">'+line('提醒 · 09:00',select('festivalAlarm',reminders,e.alarm))+'<div class="line coverLine"><span>卡片封面</span>'+covers(e.cover)+'</div>'+'</div>':'')+
 '<div class="row space">'+(isDay?btn('pin',ic('pin',18)+(draft.pin?'取消置顶':'置顶'),'soft'):'')+
 btn('system',ic('calendar',18)+'加入系统日历','soft')+'</div><div class="row">'+
 btn('delete',e.builtin?'隐藏节日':'删除','danger')+(e.type==='task'?btn('tick:'+id+':'+d,taskDone(e,d)?'撤销完成':'完成','soft'):'')+
 (e.builtin?btn('festivalSave','保存设置','cta'):btn('edit','编辑','cta'))+'</div>'+
 (!e.builtin&&e.repeat!=='none'?'<p class="hint">编辑和删除会应用到整个重复系列。</p>':''));updateClock()
}
function holidaySheet(){
 sheet('holidays','节日管理','<div class="block">'+line('显示内置节日','<input id="showFest" type="checkbox" '+(db.showFest?'checked':'')+'>')+'</div><p class="hint">关闭总开关后，单独保存或置顶的节日仍然显示。隐藏会同时关闭该节日提醒。</p><div class="block">'+festivals.map(f=>line(f.title,`<input type="checkbox" data-fest="${f.id}" ${events.some(x=>x.id===f.id)?'checked':''}>`)).join('')+'</div>')
}
function saveFest(){
 db.holidays[draft.id]={saved:true,cover:draft.cover,alarm:Number($('festivalAlarm').value)}
}
function search(){
 const q=$('query').value.trim().toLowerCase();
 const found=db.habits.filter(h=>[h.title,h.question,h.description,h.unit,...Object.values(h.log).map(r=>r.note)].join(' ').toLowerCase().includes(q));
 const results=events.filter(e=>[e.title,e.category,e.place,e.note,e.date,occurrence(e,now).date].join(' ').toLowerCase().includes(q));
 $('results').innerHTML=found.map(h=>hRow(h,hToday())).join('')+results.slice(0,150).map(e=>itemRow(e,occurrence(e,now).date,true)).join('')||empty('search','没有匹配的记录','试试日期、分类或备注');
 if(results.length>150)$('results').innerHTML+='<p class="hint">已显示前 150 条，请输入更具体的关键词。</p>'
}
function alerts(){
 let rows=[];
 for(let e of events.filter(e=>e.alarm>=0)){
   let d=next(e,now);
   while(d&&valid(d)){
     let at=new Date(d+'T'+(e.time||'09:00')).getTime()-e.alarm*60000;
     if(at>Date.now()&&!taskDone(e,d)){rows.push({e,d,at});break}
     d=next(e,plus(d,1))
   }
 }
 for(const h of db.habits){
   const start=new Date(now+'T'+(h.time||'00:00')).getTime()<=Date.now()?plus(now,1):now;
   const d=hRemind(h,start);if(d)rows.push({e:h,d,at:new Date(d+'T'+h.time).getTime()})
 }
 sheet('alerts','提醒中心',(native?(!native.enabled()?btn('notify','开启系统通知','soft full'):''):'<p class="hint">浏览器预览仅展示提醒，系统通知请使用安卓安装包。</p>')+
 '<p class="hint">安卓省电策略可能推迟通知。重要行程建议同时加入系统日历。</p><div class="section">即将提醒</div><div class="stack agenda">'+(rows.sort((a,b)=>a.at-b.at).map(({e,d,at})=>'<small>'+new Date(at).toLocaleString('zh-CN',{month:'long',day:'numeric',hour:'2-digit',minute:'2-digit',hour12:false})+' 提醒</small>'+itemRow(e,d,true)).join('')||empty('bell','暂无提醒','新建或编辑日子时，可以设置提前提醒。'))+'</div>')
}
function calc(){
 sheet('calc','日期计算器','<div class="block">'+line('起始日期',inputDate('start',now))+line('目标日期',inputDate('stop',plus(now,100)))+'</div><div class="panel"><small>相隔天数 · 不计起始日</small><h2 id="answer" class="big"></h2></div><div class="block space">'+line('从起始日加减天数','<input type="number" id="offset" min="-73000" max="73000" value="100">')+'</div>'+btn('calcAdd','为目标日期创建倒数日','cta full'));calculate('stop')
}
function calculate(k){
 let s=$('start').value,t=$('stop').value;
 if(k==='offset'&&valid(s)&&$('offset').value&&$('offset').validity.valid){t=plus(s,+$('offset').value);setField($('stop'),t)}
 if(valid(s)&&valid(t)){let n=diff(s,t);$('answer').textContent=Math.abs(n)+' 天'+(n<0?'前':n?'后':'');if(k!=='offset')$('offset').value=n}
 else $('answer').textContent='日期超出范围'
}

function exportFile(name,text,mime){
 if(native)return native.exportFile(name,text,mime);
 let a=document.createElement('a');a.download=name;a.href=URL.createObjectURL(new Blob([text],{type:mime}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)
}
function importData(text){
 try{restoreData=validateData(JSON.parse(text));sheet('restore','确认恢复','<p class="hint">备份中有 '+restoreData.items.length+' 条日历记录、'+restoreData.habits.length+' 个习惯。恢复会替换本机全部记录与设置，建议先导出当前备份。</p>'+btn('restoreYes','确认替换并恢复','cta full'))}
 catch(e){toast('无法读取，请使用晴日历 JSON 备份')}
}
function exportICS(){
 if(!db.items.length)return toast('还没有自己创建的记录');
 let lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Qingri//Calendar 1.0//ZH','CALSCALE:GREGORIAN'];
 const clean=s=>(s||'').replace(/\\/g,'\\\\').replace(/\r?\n/g,'\\n').replace(/[,;]/g,'\\$&');
 const date=s=>s.replaceAll('-',''),time=s=>s.replace(':','')+'00';
 const stamp=new Date().toISOString().replace(/[-:]/g,'').slice(0,15)+'Z';
 for(let e of db.items){
  let d=date(e.date);
  lines.push('BEGIN:VEVENT','UID:'+e.id+'@qingri.local','DTSTAMP:'+stamp,'SUMMARY:'+clean(e.title));
  if(e.time){lines.push('DTSTART:'+d+'T'+time(e.time));if(e.end)lines.push('DTEND:'+d+'T'+time(e.end))}
  else lines.push('DTSTART;VALUE=DATE:'+d,'DTEND;VALUE=DATE:'+date(plus(e.date,1)));
  if(e.note)lines.push('DESCRIPTION:'+clean(e.note));if(e.place)lines.push('LOCATION:'+clean(e.place));
  if(e.repeat==='week'||e.repeat==='day')lines.push('RRULE:FREQ='+(e.repeat==='day'?'DAILY':'WEEKLY'));
  if(['month','year','lunar'].includes(e.repeat)){
   let rule=prepare(e),dates=[],s=next(rule,plus(e.date,1));
   while(s&&valid(s)){dates.push(date(s)+(e.time?'T'+time(e.time):''));s=next(rule,plus(s,1))}
   if(dates.length)lines.push((e.time?'RDATE:':'RDATE;VALUE=DATE:')+dates.join(','))
  }
  lines.push('END:VEVENT')
 }
 lines.push('END:VCALENDAR');
 const enc=new TextEncoder();
 let text=lines.map(l=>{let n=0,r='';for(let c of l){let k=enc.encode(c).length;if(n+k>74){r+='\r\n ';n=1}r+=c;n+=k}return r}).join('\r\n')+'\r\n';
 exportFile('晴日历-'+now+'.ics',text,'text/calendar')
}
function act(action){
 let [a,k,d]=action.split(':');
 if(picking)return pickerAction(a,k,d);
 if(/^h[A-Z]/.test(a))return hAction(a,k,d);
 switch(a){
 case 'pick':return openPicker(k);
 case 'go':return go(k);
 case 'close':return back();
 case 'add':return add(k);
 case 'plan':return add('plan',k);
 case 'filter':filter=k;break;
 case 'search':sheet('search','搜索','<input id="query" type="search" class="field" placeholder="搜索日子、日程和待办"><div id="results" class="stack agenda"></div>');search();$('query').focus();return;
 case 'sort':return sheet('sort','排序与显示','<div class="block">'+Object.entries({soon:'优先显示我的日子',late:'按剩余天数从多到少',new:'最近添加或编辑'}).map(([v,t])=>btn('order:'+v,t+(db.sort===v?ic('check',18):''),'line')).join('')+'</div><div class="block">'+row('holidays','sun','管理节日')+'</div>');
 case 'order':db.sort=k;return commit();
 case 'alerts':return alerts();
 case 'notify':return native.notifications();
 case 'widget':return sheet('widget','桌面小组件','<p class="hint">长按安卓桌面空白处，选择「小组件」或「窗口小工具」，找到「晴日历」后拖到桌面。<br><br>「晴日历 · 习惯」显示今日进度，点击打开打卡。<br><br>倒数日小组件优先显示置顶日子。没有置顶时，只显示你创建的日子。点击小组件可打开应用。</p>');
 case 'holidays':return holidaySheet();
 case 'detail':return detail(k,d);
 case 'type':if(k==='habit')return hAction('hNew');collect();if(draft.type!==k){draft.time=k==='plan'?'09:00':'';draft.end='';draft.type=k}return editor();
 case 'lunar':collect();return lunarPicker();
 case 'chooseLunar':if(!valid($('solar').dataset.date))return toast('请选择 1901 至 2100 年的日期');draft.date=$('solar').dataset.date;return editor();
 case 'cover':return applyCover(+k);
 case 'photo':return pickPhoto();
 case 'color':{
    let top=$('sheet').scrollTop;collect();draft.color=+k;editor();$('sheet').scrollTop=top;return}
 case 'swipeDelete':{
    if(hBy(k))return hAction('hDelete',k);
    const e=events.find(x=>x.id===k);if(!e)return;
    fold();draft={...e};editDay=d;fromSwipe=true;return act('delete')
 }
 case 'save':return save();
 case 'pin':if(draft.builtin)saveFest();db.pin=draft.pin?'':draft.id;return commit(draft.pin?'已取消置顶':'已置顶',draft.builtin&&db.holidays[draft.id].alarm>=0);
 case 'festivalSave':saveFest();return commit('设置已保存',db.holidays[draft.id].alarm>=0);
 case 'edit':origin='edit';return editor();
 case 'delete':return sheet('confirmDelete',draft.builtin?'隐藏节日？':draft.repeat==='none'?'删除这条记录？':'删除整个重复系列？','<p class="hint wrap">'+esc(draft.title)+(draft.builtin?' 将从列表和日历隐藏，可在节日管理中恢复。':' 将连同重复记录及提醒一起删除，无法撤销。')+'</p><div class="row">'+btn('close','取消','soft')+btn('remove',draft.builtin?'确认隐藏':'确认删除','danger')+'</div>');
 case 'remove':if(draft.builtin)db.holidays[draft.id]={hidden:true,alarm:-1};else db.items=db.items.filter(x=>x.id!==draft.id);
    if(db.pin===draft.id)db.pin='';return commit(draft.builtin?'已隐藏':'已删除');
 case 'tick':{let e=db.items.find(x=>x.id===k);e.done=taskDone(e,d)?e.done.filter(v=>v!==d):[...e.done,d];return commit(taskDone(e,d)?'已完成':'已撤销完成')}
 case 'tasks':taskView=k;break;
 case 'date':chosen=k;break;
 case 'step':{let s=view==='month'?moveMonth(chosen,+k):plus(chosen,+k*(view==='week'?7:1));if(valid(s))chosen=s;break}
 case 'today':chosen=now;break;
 case 'jump':return sheet('jump','跳转日期','<div class="block">'+line('前往',inputDate('jumpDate',chosen))+'</div>'+btn('jumpTo','确定','cta full'));
 case 'jumpTo':if(!valid($('jumpDate').value))return toast('日期无效');chosen=$('jumpDate').value;closeSheet();break;
 case 'view':view=k;break;
 case 'calc':return calc();
 case 'calcAdd':if(!valid($('stop').value))return toast('日期无效');return add('day',$('stop').value);
 case 'backup':return exportFile('晴日历-'+now+'.json',JSON.stringify(db,null,2),'application/json');
 case 'restore':if(native)return native.importFile();
    {let f=document.createElement('input');f.type='file';f.accept='.json';f.onchange=async()=>{if(f.files[0])importData(await f.files[0].text())};f.click();return}
 case 'restoreYes':readError=false;db=restoreData;return commit('已恢复备份',allEvents(db).some(e=>e.alarm>=0)||db.habits.some(h=>h.time&&!h.archived));
 case 'system':if(!native)return toast('加入系统日历请使用安卓客户端');return native.insert(JSON.stringify({...draft,dates:undefined,date:editDay}));
 case 'ics':return exportICS();
 case 'useCat':{let s=$('cat').value.trim();if(!s||s==='__new__')return toast('请填写分类名');draft.category=s;return editor()}
 }
 render()
}
document.addEventListener('click',ev=>{
 if(skipClick&&ev.detail!==0){skipClick=false;return}
 if(opened&&!ev.target.closest('.reveal')){fold();return}
 let b=ev.target.closest('[data-a]');
 if(b)act(b.dataset.a);
 else if(ev.target===$('pickLayer'))closePicker();
 else if(ev.target===$('overlay'))back()
});
document.addEventListener('change',ev=>{
 let t=ev.target,k=t.id;
 hChange(k,t);
 if(k==='category'&&t.value==='__new__'){collect();sheet('cat','自定义分类','<input class="field" id="cat" maxlength="12" placeholder="分类名称">'+btn('useCat','确定','cta full'));return}
 if(['category','allday','date','repeat'].includes(k)){
  if(k==='date'&&!valid(t.value)){t.value=draft.date;toast('日期超出范围');return}
  let y=$('sheet').scrollTop;collect();if(k==='allday'){draft.time=t.checked?'':'09:00';draft.end=''}
  if(k==='category'){draft.color=Math.max(0,cats.indexOf(draft.category));if(draft.category==='生日'&&draft.repeat==='none')draft.repeat='year'}
  editor();$('sheet').scrollTop=y;return
 }
 if(['ly','lm','ld'].includes(k))syncLunar();
 if(['theme','showLunar','monday','showFest'].includes(k)){
   db[k]=t.type==='checkbox'?t.checked:t.value;persist();render();if(k==='showFest')holidaySheet()
 }
 if(t.dataset.fest){let id=t.dataset.fest;db.holidays[id]={saved:t.checked,hidden:!t.checked,alarm:-1,cover:festivals.find(f=>f.id===id).cover};if(db.pin===id)db.pin='';persist();render()}
});
document.addEventListener('input',ev=>{let k=ev.target.id;if(k==='query')search();if(['start','stop','offset'].includes(k))calculate(k)});
document.addEventListener('keydown',ev=>{if(ev.key==='Escape'){ev.preventDefault();back()}
 if(ev.key==='Tab'&&picking){
   const keys=$('pickPanel').querySelectorAll('button:not(:disabled)');
   if(ev.shiftKey&&(document.activeElement===keys[0]||document.activeElement===$('pickPanel'))){ev.preventDefault();keys[keys.length-1].focus()}
   else if(!ev.shiftKey&&document.activeElement===keys[keys.length-1]){ev.preventDefault();keys[0].focus()}
 }});
let pressedAction=null,drag=null,opened=null,skipClick=false,fromSwipe=false;
function reveal(row,visible){
 row.classList.toggle('open',visible);
 row.style.removeProperty('--offset');
 row.classList.remove('dragging');
 let action=row.querySelector('.reveal');
 action.tabIndex=visible?0:-1;
 action.setAttribute('aria-hidden',String(!visible));
 opened=visible?row:null
}
function fold(){
 if(opened)reveal(opened,false)
}
document.addEventListener('pointerdown',ev=>{
 if(!ev.isPrimary||ev.button!==0)return;
 skipClick=false;
 const row=ev.target.closest('.swipe');
 if(opened&&opened!==row)fold();
 const action=ev.target.closest('.reveal');
 pressedAction=action&&ev.pointerType==='touch'?{id:ev.pointerId,action,x:ev.clientX,y:ev.clientY}:null;
 if(!row||action)return;
 drag={id:ev.pointerId,row,x:ev.clientX,y:ev.clientY,initial:opened===row?86:0,active:false}
});
document.addEventListener('pointermove',ev=>{
 if(!drag||drag.id!==ev.pointerId)return;
 const dx=drag.x-ev.clientX,dy=drag.y-ev.clientY;
 if(!drag.active){
    if(Math.max(Math.abs(dx),Math.abs(dy))<8)return;
    if(Math.abs(dx)<Math.abs(dy)*1.3){drag=null;return}
    drag.active=true;drag.row.setPointerCapture(ev.pointerId);
    drag.row.classList.add('dragging');
 }
 drag.row.style.setProperty('--offset',Math.min(86,Math.max(0,drag.initial+dx))+'px')
});
function finishDrag(ev){
 if(pressedAction?.id===ev.pointerId){
   const {action,x,y}=pressedAction;pressedAction=null;
   if(ev.type==='pointerup'&&Math.hypot(x-ev.clientX,y-ev.clientY)<12){
     skipClick=true;act(action.dataset.a)
   }
   return
 }
 if(!drag||ev.pointerId!==drag.id)return;
 const {row,initial,x,active}=drag;
 drag=null;
 if(!active)return;
 skipClick=true;
 reveal(row,ev.type==='pointercancel'?initial>0:initial+x-ev.clientX>36)
}
document.addEventListener('pointerup',finishDrag);
document.addEventListener('pointercancel',finishDrag);
let calendarTouch=null;
document.addEventListener('touchstart',ev=>{
 calendarTouch=ev.target.closest('#calSwipe')?ev.changedTouches[0]:null
},{passive:true});
document.addEventListener('touchend',ev=>{
 if(!calendarTouch)return;
 const dx=calendarTouch.clientX-ev.changedTouches[0].clientX,dy=calendarTouch.clientY-ev.changedTouches[0].clientY;
 if(Math.abs(dx)>45&&Math.abs(dy)<Math.abs(dx)*.7)act('step:'+Math.sign(dx));
 calendarTouch=null
},{passive:true});
function refresh(){
 appearance();
 if(picking)return;
 let d=today();if(now!==d){if(chosen===now)chosen=d;now=d;render();persist()}
 else if(page==='prefs'||(page==='habits'&&!modal&&!drag&&!opened))render();
 if(modal==='alerts')alerts()
}
matchMedia('(prefers-color-scheme:dark)').addListener(appearance);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()});
setInterval(refresh,60000);
render();if(readError)toast('本地数据读取失败，请恢复备份');else if(native)requestAnimationFrame(()=>setTimeout(()=>persist(),0));
