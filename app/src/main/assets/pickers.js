'use strict';
// Keep the form mounted behind its picker so closing a choice never discards edits.
const pickerTitles={
  h_sort:'习惯排序',h_limit:'目标类型',h_freq:'习惯频率',h_time:'提醒时间',h_start:'开始日期',
  theme:'外观',repeat:'重复',alarm:'提醒时间',festivalAlarm:'节日提醒',category:'分类',
  ly:'农历年份',lm:'农历月份',ld:'农历日期',date:'选择日期',start:'起始日期',
  stop:'目标日期',jumpDate:'跳转日期',time:'开始时间',end:'结束时间'
};
function controlText(kind,value,options){
  if(kind==='date')return valid(value)?fmt(value):'选择日期';
  if(kind==='time')return value||'未设置';
  return options.find(([v])=>v===String(value))?.[1]||'请选择'
}
function pickerControl(id,kind,value,options=[]){
  const label=esc(controlText(kind,value,options));
  return btn('pick:'+id,'<span class="clip">'+label+'</span>'+ic('right',16),'pickField',
    `id="${id}" value="${esc(value)}" data-kind="${kind}" data-choices="${esc(JSON.stringify(options))}" aria-haspopup="dialog" aria-expanded="false" aria-label="${pickerTitles[id]}，${label}"`)
}
function select(id,o,value){return pickerControl(id,'list',value,Object.entries(o))}
function inputDate(id,value){return pickerControl(id,'date',value)}
function inputTime(id,value){return pickerControl(id,'time',value)}
function setField(field,value,options){
  if(options)field.dataset.choices=JSON.stringify(options);
  field.value=value;
  const text=controlText(field.dataset.kind,value,options||JSON.parse(field.dataset.choices));
  field.firstElementChild.textContent=text;
  field.setAttribute('aria-label',fieldTitle(field)+'，'+text)
}
function fieldTitle(field){
  return field.id==='time'&&draft?.type==='day'?'目标时间':pickerTitles[field.id]
}
let picking=null;
function openPicker(id){
  const field=$(id);
  picking={id,kind:field.dataset.kind,value:field.value,options:JSON.parse(field.dataset.choices),mode:'main'};
  if(picking.kind==='time'&&!picking.value){
    const [h,m]=($('time')?.value||'09:00').split(':').map(Number);
    picking.value=h<23?pad(h+1)+':'+pad(m):'23:59'
  }
  if(picking.kind==='date'&&!valid(picking.value))picking.value=now;
  field.setAttribute('aria-expanded','true');
  $('pickLayer').hidden=false;
  for(const area of ['main','nav','overlay'])$(area).inert=true;
  drawPicker();
}
function closePicker(){
  if(!picking)return;
  const field=$(picking.id);
  picking=null;
  $('pickLayer').hidden=true;
  $('pickPanel').replaceChildren();
  $('overlay').inert=false;
  $('main').inert=$('nav').inert=!!modal;
  if(field){
    field.setAttribute('aria-expanded','false');
    field.focus({preventScroll:true})
  }
}
function commitPick(value){
  const field=$(picking.id);
  closePicker();
  if(!field||field.value===String(value))return;
  setField(field,value);
  field.dispatchEvent(new Event('input',{bubbles:true}));
  field.dispatchEvent(new Event('change',{bubbles:true}));
  $(field.id)?.focus({preventScroll:true})
}
function pickerBack(){
  if(picking.mode!=='main'){picking.mode='main';drawPicker()}
  else closePicker()
}
function pickOption(key,text,active,mark=''){
  return btn('choose:'+key,mark+'<span class="grow">'+esc(text)+'</span>'+
    (active?'<i class="chosenMark">'+ic('check',15)+'</i>':''),
    'pickOption'+(active?' current':''),`role="radio" aria-checked="${active}"`)
}
function choiceList(){
  const {id,options,value}=picking;
  const symbols={auto:'autoMode',dark:'night',light:'sun'};
  let order=options.map((item,index)=>index);
  if(id==='alarm'||id==='festivalAlarm')order.sort((a,b)=>Number(options[a][0])-Number(options[b][0]));
  if(['ly','lm','ld'].includes(id))return numberGrid(options.map(([key,text],i)=>[i,text,key===value]),id==='ld'?5:3);
  return '<div class="pickList" role="radiogroup" aria-labelledby="pickTitle">'+order.map(i=>{
    const [key,text]=options[i];
    return pickOption(i,text,key===value,id==='theme'?ic(symbols[key],21):'')
  }).join('')+'</div>'
}
function numberGrid(entries,n){
  return '<div class="numberGrid" style="--columns:'+n+'">'+entries.map(([key,text,selected])=>
    btn('choose:'+key,esc(text),selected?'current':'',`aria-pressed="${selected}"`)).join('')+'</div>'
}
function datePanel(){
  const {value,mode}=picking;
  const [year,month]=value.split('-').map(Number);
  if(mode==='year')return numberGrid(Array.from({length:200},(_,i)=>[1901+i,1901+i+'年',year===1901+i]),3);
  if(mode==='month')return numberGrid(Array.from({length:12},(_,i)=>[i+1,i+1+'月',month===i+1]),3);
  const first=value.slice(0,8)+'01',begin=startWeek(first);
  let cells='';
  for(let i=0;i<7;i++)cells+='<span class="weekday">'+week(plus(begin,i))[1]+'</span>';
  for(let i=0;i<42;i++){
    const day=plus(begin,i);
    const style=['pickDay',day===value?'current':'',day===now?'present':'',day.slice(5,7)!==first.slice(5,7)?'outside':''].join(' ');
    cells+=btn('choose:'+day,+day.slice(-2),style,`aria-label="${fmt(day)}" aria-pressed="${day===value}" ${valid(day)?'':'disabled'}`)
  }
  const arrow=(delta,label)=>btn('shift:'+delta,ic(delta<0?'left':'right',19),'icon','aria-label="'+label+'" '+(valid(moveMonth(value,delta))?'':'disabled'));
  return '<div class="dateBar">'+arrow(-1,'上个月')+btn('dateMode:year',year+'年'+ic('down',15))+
    btn('dateMode:month',month+'月'+ic('down',15))+arrow(1,'下个月')+'</div>'+
    '<div class="dateGrid">'+cells+'</div>'
}
function timePanel(){
  const [h,m]=picking.value.split(':');
  function column(unit,n,v){
    return '<div class="clockList" role="group" aria-label="'+(unit==='h'?'小时':'分钟')+'">'+
      Array.from({length:n},(_,i)=>btn('clockPart:'+unit+':'+pad(i),pad(i),pad(i)===v?'current':'',`aria-pressed="${pad(i)===v}"`)).join('')+'</div>'
  }
  return '<div class="clockLabels"><span>小时</span><span>分钟</span></div><div class="clockGrid">'+
    column('h',24,h)+column('m',60,m)+'</div>'
}
function drawPicker(){
  const p=picking,field=$(p.id),panel=$('pickPanel');
  const title=p.mode==='year'?'选择年份':p.mode==='month'?'选择月份':fieldTitle(field);
  const head='<div class="pickHead">'+(p.mode==='main'?'':icon('pickerBack','left','返回日期'))+
    '<h2 class="grow" id="pickTitle">'+title+'</h2>'+icon('pickCancel','close','关闭选择面板')+'</div>';
  const content=p.kind==='list'?choiceList():p.kind==='date'?datePanel():timePanel();
  let footer='';
  if(p.mode==='main'&&p.kind!=='list'){
    const extra=p.kind==='date'?btn('pickToday','今天','link'):p.id==='end'?btn('clearEnd','清除','link'):'';
    footer='<div class="pickFooter">'+extra+'<strong class="grow" id="pickValue">'+(p.kind==='date'?fmt(p.value)+' '+week(p.value):p.value)+'</strong>'+btn('pickOK','确定','cta')+'</div>'
  }
  panel.innerHTML='<span class="grip"></span>'+head+'<div class="pickBody">'+content+'</div>'+footer;
  panel.focus({preventScroll:true});
  for(const el of panel.querySelectorAll('.current')){
    const area=el.closest('.clockList,.pickBody');
    const gap=el.getBoundingClientRect().top-area.getBoundingClientRect().top;
    area.scrollTop+=gap-(area.clientHeight-el.offsetHeight)/2
  }
}
function pickerAction(action,k,d){
  const p=picking;
  switch(action){
    case 'pickCancel':return closePicker();
    case 'pickerBack':return pickerBack();
    case 'pickOK':return commitPick(p.value);
    case 'clearEnd':return commitPick('');
    case 'pickToday':p.value=now;break;
    case 'dateMode':p.mode=k;break;
    case 'shift':p.value=moveMonth(p.value,+k);break;
    case 'choose':
      if(p.kind==='list')return commitPick(p.options[Number(k)][0]);
      if(p.mode==='year')p.value=moveMonth(p.value,(Number(k)-Number(p.value.slice(0,4)))*12);
      else if(p.mode==='month')p.value=moveMonth(p.value,Number(k)-Number(p.value.slice(5,7)));
      else if(valid(k))p.value=k;
      p.mode='main';break;
    case 'clockPart':{
      const pieces=p.value.split(':');
      pieces[k==='h'?0:1]=d;
      p.value=pieces.join(':');
      $('pickValue').textContent=p.value;
      const selected=$('pickPanel').querySelector('[data-a="clockPart:'+k+':'+d+'"]');
      const list=selected.parentElement;
      for(let node of list.children){
        node.classList.toggle('current',node===selected);
        node.setAttribute('aria-pressed',String(node===selected))
      }
      list.scrollTop+=selected.getBoundingClientRect().top-list.getBoundingClientRect().top-(list.clientHeight-selected.offsetHeight)/2;
      return
    }
    default:return
  }
  drawPicker()
}
