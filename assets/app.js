const get=id=>document.getElementById(id)
const definitions=[['date','วันที่ *','date'],['time','เวลาเริ่ม *','time'],['km','ระยะทาง (กม.) *'],['duration','ระยะเวลา (ชม:นาที:วินาที) *','text'],['hr','ชีพจรเฉลี่ย (bpm)'],['max','ชีพจรสูงสุด (bpm)'],['temp','อุณหภูมิ °C'],['feels','Feels Like °C'],['cal','พลังงานรวม (kcal)'],['active','ขณะเคลื่อนไหว (kcal)'],['steps','ก้าว'],['cadence','รอบขา (ก้าว/นาที)'],['stride','ช่วงก้าว (ซม.)'],['speed','ความเร็วเฉลี่ย (กม./ชม.)']]
const sample={date:'2026-12-17',time:'21:32',km:3.86,duration:'00:36:24',hr:134,max:161,temp:30,feels:31,cal:276,active:226,steps:4678,cadence:128,stride:82,speed:6.36}
const storageKey='runlocal-v1'
let runs=JSON.parse(Device.load()||'[]'),editing,showDemo=false,revision=0
const pad=value=>String(value).padStart(2,'0')
const seconds=run=>run.duration.split(':').reduce((total,value)=>total*60+Number(value),0)
function clock(value,short=false){const rounded=Math.round(value);return (short?Math.floor(rounded/60):pad(Math.floor(rounded/3600))+':'+pad(Math.floor(rounded/60)%60))+':'+pad(rounded%60)}
const day=run=>run.date.split('-').reverse().join('/')
get('art').innerHTML=Array.from({length:36},(_,index)=>`<path d="M-20 ${300-index*4} C200 ${270-index*8} 220 ${420-index*5} 360 ${160-index*5} S510 ${210-index*7} 650 ${40-index*6}" fill="none" stroke="#9dda97" stroke-width=".8"/>`).join('')
get('fields').innerHTML=definitions.map(([key,title,type],index)=>`<label>${title}<input name="${key}" type="${type||'number'}" ${index<4?'required':''} ${['temp','feels'].includes(key)?'min="-60" max="60" step="any"':!type?'min="0.01" step="any"':''} ${key==='duration'?'placeholder="HH:MM:SS" pattern="[0-9]{2,3}:[0-5][0-9]:[0-5][0-9]"':''}></label>`).join('')
function selectedRange(period,now=new Date()){
 const end=new Date(now.getFullYear(),now.getMonth(),now.getDate()+1)
 const start=new Date(end)
 if(period==='10'||period==='30')start.setDate(start.getDate()-Number(period))
 else{
  start.setDate(1)
  start.setMonth(start.getMonth()-(period==='3m'?3:12))
  start.setDate(Math.min(end.getDate(),new Date(start.getFullYear(),start.getMonth()+1,0).getDate()))
 }
 return [start,end]
}
function measure(run,key){
 const elapsed=seconds(run)
 if(key==='pace')return elapsed/run.km
 if(key==='duration')return elapsed
 if(key==='speed')return 3600*run.km/elapsed
 if(key==='efficiency')return run.hr>0?6000000*run.km/(elapsed*run.hr):NaN
 return run[key]==null||run[key]===''?NaN:Number(run[key])
}
const adjustments=[{id:'temp',name:'Temperature',color:'#d16b29'},{id:'feels',name:'Feels Like',color:'#c2397a'},{id:'distance',name:'Distance',color:'#2b7bbb'}]
function graph(id,key,list,kept){
 const panel=get(id)
 panel.redraw=()=>graph(id,key,list,panel.run)
 panel.pick=null
 const reference=Number(get('refKm').value)
 const ticked=id=>key==='efficiency'?get('modes').querySelector('[value='+id+']').checked:id==='value'
 const picked=key==='efficiency'?adjustments.filter(({id})=>ticked(id)).map(item=>({...item,factor:item.id==='distance'?reference>0?Number(get('riegel').value)-1:0:Number(get(item.id==='temp'?'factor':'feelFactor').value)})):[]
 const active=picked.filter(item=>item.factor>0)
 const lines=[{id:'value',name:'ค่าดิบ',color:'#13725d'},...active.map(item=>({...item,name:'ปรับ '+item.name})),{id:'average',name:'เฉลี่ย 7 ครั้ง',color:'#5852c5'}].filter(({id})=>ticked(id))
 const points=[]
 for(const run of list.slice().reverse()){
  const value=measure(run,key)
  if(!Number.isFinite(value))continue
  const point={run,value,stamp:+new Date(run.date+'T'+run.time)}
  for(const {id,factor} of active){
   const adjustedHr=Number(run.hr)-factor*(measure(run,id)-25)
   point[id]=id==='distance'?value*(run.km/reference)**factor:adjustedHr>0?value*run.hr/adjustedHr:NaN
  }
  points.push(point)
 }
 if(key==='efficiency'){
  const chosen=id=>picked.some(item=>item.id===id)
  get('settings').hidden=!picked.length
  get('tempLabel').hidden=!chosen('temp')
  get('feelsLabel').hidden=!chosen('feels')
  get('distanceLabel').hidden=!chosen('distance')
  get('weatherNote').hidden=!chosen('temp')&&!chosen('feels')
  get('adjustInfo').textContent=picked.map(({id,name,factor})=>name+': '+(id==='distance'?factor>0?'ปรับทุกรอบให้เทียบเท่า '+reference+' กม. · รอบที่ไกลกว่าค่าจะสูงขึ้น รอบที่สั้นกว่าค่าจะต่ำลง':'กรอกเลขชี้กำลังมากกว่า 1 และระยะอ้างอิงมากกว่า 0':factor>0?'ปรับได้ '+points.filter(point=>Number.isFinite(point[id])).length+' จาก '+points.length+' ครั้งที่มี HR · ข้ามรายการที่ไม่มีค่าอากาศหรือ HR หลังปรับไม่เป็นบวก':'กรอกค่ามากกว่า 0 เพื่อแสดงเส้นเปรียบเทียบ')).join('\n')
 }
 if(!points.length){
  panel.innerHTML='<small>'+(key==='efficiency'?'ต้องมีระยะทาง ระยะเวลา และ HR เฉลี่ย':'ยังไม่มีข้อมูลสำหรับตัวชี้วัดนี้')+'</small>'
  return
 }
 if(key==='efficiency')movingAverage(points)
 const format=value=>key==='pace'?clock(value,true):key==='duration'?clock(value):String(+value.toFixed(2))
 const values=points.flatMap(point=>lines.map(({id})=>point[id])).filter(Number.isFinite)
 if(!values.length){
  panel.innerHTML='<small>ไม่มีเส้นให้แสดง · '+(ticked('average')&&points.length<7?'เส้นเฉลี่ยต้องมีข้อมูล HR ครบ 7 ครั้งในช่วงที่เลือก':picked.length?'กรอกค่าชดเชยหรือติ๊กเส้นอื่นเพิ่ม':'ติ๊กอย่างน้อยหนึ่งเส้น')+'</small>'
  return
 }
 const ticks=axisTicks(key,values)
 const bottom=ticks[0],top=ticks[ticks.length-1]
 const first=points[0],last=points[points.length-1]
 const area=frame(id,350,182,64,27,18,32),range=last.stamp-first.stamp
 const horizontal=point=>area.horizontal(range?(point.stamp-first.stamp)/range:.5)
 const vertical=value=>area.vertical((key==='pace'?value-bottom:top-value)/(top-bottom))
 const valueAt=part=>key==='pace'?bottom+part*(top-bottom):top-part*(top-bottom)
 let drawing=''
 for(const value of area.full?zoomTicks(valueAt(area.y),valueAt(area.y+area.size),ticks[1]-ticks[0]):ticks){
  const height=vertical(value)
  drawing+='<path d="M62 '+height+'H'+(area.right+6)+'" stroke="#dce6e0"/><text x="58" y="'+(height+4)+'" text-anchor="end">'+format(value)+'</text>'
 }
 if(area.full&&range){
  const from=first.stamp+range*area.x,until=from+range*area.size,step=Math.max(1,Math.ceil((until-from)/864e5/6))
  const date=new Date(from)
  date.setHours(0,0,0,0)
  if(+date<from)date.setDate(date.getDate()+1)
  for(;+date<=until;date.setDate(date.getDate()+step)){
   const place=horizontal({stamp:+date})
   drawing+='<path d="M'+place+' '+area.top+'V'+area.bottom+'" stroke="#eef2ef"/><text x="'+place+'" y="'+(area.bottom+24)+'" text-anchor="middle">'+pad(date.getDate())+'/'+pad(date.getMonth()+1)+'/'+date.getFullYear()+'</text>'
  }
 }else for(const point of range?[first,last]:[first]){
  drawing+='<text x="'+horizontal(point)+'" y="'+(area.bottom+24)+'" text-anchor="'+(first.stamp===last.stamp?'middle':point===first?'start':'end')+'">'+day(point.run)+'</text>'
 }
 drawing+=area.open
 for(const {id:field,color} of lines){
  const valid=points.filter(point=>Number.isFinite(point[field]))
  if(!valid.length)continue
  const coords=valid.map(point=>horizontal(point)+','+vertical(point[field])).join(' ')
  if(active.some(item=>item.id===field)){
   let connected=false,path=''
   for(const point of points){
    if(!Number.isFinite(point[field])){connected=false;continue}
    path+=(connected?'L':'M')+horizontal(point)+' '+vertical(point[field])+' '
    connected=true
   }
   drawing+='<path fill="none" stroke="'+color+'" stroke-width="2" d="'+path+'"/>'
  }else drawing+='<polyline fill="none" stroke="'+color+'" stroke-width="2" points="'+coords+'"/>'
  if(field==='average'&&valid.length>1)continue
  if(field==='average'){
   drawing+='<rect x="'+(horizontal(valid[0])-3)+'" y="'+(vertical(valid[0].average)-3)+'" width="6" height="6" fill="'+color+'"/>'
   continue
  }
  for(const point of valid)drawing+='<circle cx="'+horizontal(point)+'" cy="'+vertical(point[field])+'" r="'+(valid.length>60&&!area.full?1.6:3.5)+'" fill="'+color+'"/>'
 }
 panel.innerHTML='<small>'+points.length+' ครั้ง · แตะกราฟเพื่อดูค่า'+(key==='pace'?' · เร็วขึ้นอยู่ด้านบน':'')+'</small><svg viewBox="0 0 '+area.width+' '+area.height+'"'+area.sized+'>'+drawing+'<line y1="10" y2="'+(area.bottom+5)+'" stroke="#62776f" stroke-dasharray="3 4"/></g></svg><output></output>'+skippedText(list,points,key==='efficiency'?'ไม่มี HR':'ไม่มีค่านี้')+active.map(({id,name})=>{const shown=points.filter(point=>Number.isFinite(point[id]));return shown.length<points.length?skippedText(points.map(point=>point.run).reverse(),shown,'เส้น '+name+' ไม่มีค่า'):''}).join('')
 if(key==='efficiency'){
  panel.insertAdjacentHTML('afterbegin',legend(lines.map(({name,color})=>[name,color])))
  if(ticked('average')&&points.length<7)panel.insertAdjacentHTML('beforeend','<small>เส้นเฉลี่ยเริ่มเมื่อมีข้อมูล HR ครบ 7 ครั้งในช่วงที่เลือก</small>')
 }
 const svg=panel.querySelector('svg')
 function show(point){
  panel.run=point.run
  const marker=svg.querySelector('line')
  marker.setAttribute('x1',horizontal(point))
  marker.setAttribute('x2',horizontal(point))
  panel.querySelector('output').textContent=day(point.run)+' '+point.run.time+lines.filter(({id})=>id!=='average'||Number.isFinite(point.average)).map(({id,name})=>' · '+(id==='value'&&key!=='efficiency'?'':name+' ')+(Number.isFinite(point[id])?format(point[id]):'—')).join('')
 }
 panel.pick=event=>{
  const bounds=svg.getBoundingClientRect()
  const target=(event.clientX-bounds.left)*area.width/bounds.width
  show(points.reduce((best,point)=>Math.abs(horizontal(point)-target)<Math.abs(horizontal(best)-target)?point:best))
 }
 if(!area.full)svg.onclick=panel.pick
 show(points.find(point=>point.run===kept)||last)
}
function render(){
 const period=get('period').value
 const [start,end]=selectedRange(period)
 const group=showDemo?[sample]:runs
 const list=group.filter(run=>{
  const date=new Date(run.date+'T00:00')
  return period==='0'||(date>=start&&date<end)
 }).sort((first,second)=>(second.date+second.time).localeCompare(first.date+first.time))
 const distance=list.reduce((sum,run)=>sum+Number(run.km),0),duration=list.reduce((sum,run)=>sum+seconds(run),0),hearts=list.filter(run=>run.hr)
 const stats=[['จำนวนครั้ง',list.length],['เวลารวม',clock(duration)],['เพซเฉลี่ย / กม.',distance?clock(duration/distance,true):'—'],['ชีพจรเฉลี่ย (bpm)',hearts.length?Math.round(hearts.reduce((sum,run)=>sum+Number(run.hr),0)/hearts.length):'—']]
 get('summary').innerHTML=`${showDemo?'ตัวอย่าง · ยังไม่ได้บันทึก':'ระยะทางรวม · '+get('period').selectedOptions[0].text}<h1>${distance.toFixed(2)} <small style="letter-spacing:0;font-size:20px">กม.</small></h1><div class="stats">${stats.map(([title,value])=>`<div><small>${title}</small><b>${value}</b></div>`).join('')}</div>`
 comparePeriods(group,list,period,start,end)
 scatterPlot(list)
 scatterPlot(list,true)
 graph('efficiency','efficiency',list)
 graph('plot',get('metric').value,list)
 get('historyList').innerHTML=list.map(run=>`<div class="row"><div><b>${day(run)} · ${run.time}</b><small>Huawei Health</small></div><b>${run.km} กม.</b><div>${run.duration} · ${clock(seconds(run)/run.km,true)} /กม.</div><button data-id="${run.id||'demo'}">${showDemo?'ใช้ข้อมูลนี้':'แก้ไข'}</button></div>`).join('')||'<p style="margin-top:18px">เลือก “เพิ่มการวิ่ง” เพื่อแนบภาพ Huawei Health</p>'
 get('demo').textContent=showDemo?'กลับไปข้อมูลของฉัน':'ดูตัวอย่างจากภาพ';get('exportData').disabled=!runs.length||showDemo
}
const form=get('form'),editor=get('editor')
function fill(data){for(const [key] of definitions)form.elements[key].value=data[key]??''}
function openForm(run={}){resetScan();editing=run.id;form.reset();fill(run);get('remove').hidden=!editing;get('preview').removeAttribute('src');get('notice').textContent='';get('save').disabled=false;editor.showModal()}
get('add').onclick=()=>openForm();get('closeBtn').onclick=()=>editor.close();editor.onclose=resetScan
get('historyList').onclick=event=>{const id=event.target.dataset.id;if(id)openForm(id==='demo'?sample:runs.find(run=>run.id===id))}
get('demo').onclick=()=>{showDemo=!showDemo;get('period').value='0';render()}
get('factor').oninput=get('feelFactor').oninput=get('riegel').oninput=get('refKm').oninput=render
get('modes').onchange=get('bands').onchange=get('colorBy').onchange=get('weatherBy').onchange=render
get('metric').onchange=get('period').onchange=render
const retry=document.createElement('button')
retry.type='button'
retry.hidden=true
retry.className='primary'
get('notice').after(retry)
let source,attempt=0,busy=false
function resetScan(){
 revision++
 if(source)URL.revokeObjectURL(get('preview').src)
 source=null
 attempt=0
 busy=false
 retry.hidden=true
 get('file').disabled=false
 for(const [key] of definitions)form.elements[key].style.borderColor=''
}
function blanks(){
 return definitions.filter(([key])=>!form.elements[key].value&&!form.elements[key].validity.badInput)
}
function report(){
 if(!source||busy)return
 const empty=blanks()
 const readable=empty
 retry.hidden=!readable.length
 retry.textContent='สแกนซ้ำเฉพาะช่องว่าง ('+readable.length+')'
 const required=[]
 for(const [key,title] of definitions){
  const field=form.elements[key]
  const valid=field.value&&field.validity.valid
  field.style.borderColor=['temp','feels'].includes(key)&&!field.value?'':valid?'#168463':'#cd5739'
  if(!valid&&field.required)required.push(title.replace(' *',''))
 }
 get('notice').textContent=required.length?'ต้องระบุหรือแก้ไข: '+required.join(' · '):'ตรวจสอบตัวเลขกับภาพ โดยเฉพาะอุณหภูมิและ Feels Like ก่อนบันทึก'
}
function durationText(raw){
 const digits=raw.replace(/\D/g,'')
 if(!/^\d{5,6}$/.test(digits))return ''
 const value=digits.padStart(6,'0').replace(/(..)(..)(..)/,'$1:$2:$3')
 return /^\d\d:[0-5]\d:[0-5]\d$/.test(value)&&value!=='00:00:00'?value:''
}
async function readEmpty(){
 if(!source||busy)return
 const token=++revision
 busy=true
 retry.hidden=true
 get('save').disabled=get('file').disabled=true
 try{
  const passes=attempt?1:2
  for(let pass=0;pass<passes&&blanks().length;pass++){
   const missing=blanks().map(([key])=>key)
   if(!missing.length)break
   get('notice').textContent=attempt?'กำลังสแกนซ้ำเฉพาะช่องว่าง…':'กำลังอ่านตัวเลขบนเครื่อง…'
   const mode=attempt===0?0:1+(attempt-1)%2
   attempt++
   const [km,date,duration,cal,active,speed,cadence,stride,steps,hr,max,time,temp,feels]=await scan(source,missing,mode)
   if(token!==revision)return
   const data={temp,feels,km,date:date.split('/').reverse().join('-'),duration:durationText(duration),cal,active,speed,cadence,stride,steps:steps.replaceAll(',',''),hr,max,time:time.replace(/^(\d\d)(\d\d)$/,'$1:$2')}
   for(const [key] of blanks()){
    const field=form.elements[key]
    if(!missing.includes(key)||!data[key])continue
    field.value=data[key]
    if(!field.validity.valid)field.value=''
   }
  }
 }catch{
  if(token===revision)engine=undefined
 }finally{
  if(token===revision){
   busy=false
   get('save').disabled=get('file').disabled=false
   report()
  }
 }
}
get('fields').oninput=report
retry.onclick=readEmpty
get('file').onchange=event=>{
 const file=event.target.files[0]
 if(!file)return
 resetScan()
 source=file
 get('preview').src=URL.createObjectURL(file)
 readEmpty()
}
// ดูรูปเต็มจอ: เริ่มที่พอดีความกว้าง ซูมออกได้จนเห็นทั้งภาพ
const viewer=get('viewer'),stage=get('stage'),photo=get('photo'),fingers=new Map()
let view={scale:1,x:0,y:0}
function placePhoto(scale,x,y){
 const align=(offset,size,room)=>size<=room?(room-size)/2:Math.min(0,Math.max(room-size,offset))
 view={scale,x:align(x,photo.naturalWidth*scale,stage.clientWidth),y:align(y,photo.naturalHeight*scale,stage.clientHeight)}
 photo.style.transform=`translate(${view.x}px,${view.y}px) scale(${scale})`
}
const fitWidth=()=>stage.clientWidth/photo.naturalWidth
function zoomPhoto(factor,x=stage.clientWidth/2,y=stage.clientHeight/2,moveX=0,moveY=0){
 const scale=Math.min(fitWidth()*6,Math.max(Math.min(fitWidth(),stage.clientHeight/photo.naturalHeight),view.scale*factor))
 const ratio=scale/view.scale
 placePhoto(scale,x-(x-view.x)*ratio+moveX,y-(y-view.y)*ratio+moveY)
}
function pinch(){
 const [first,second=first]=[...fingers.values()]
 return {x:(first.x+second.x)/2,y:(first.y+second.y)/2,gap:Math.hypot(first.x-second.x,first.y-second.y)}
}
get('preview').onclick=async()=>{
 if(!get('preview').naturalWidth)return
 photo.src=get('preview').src
 try{await photo.decode()}catch{return}
 if(!editor.open||viewer.open||photo.src!==get('preview').src)return
 viewer.showModal()
 placePhoto(fitWidth(),0,0)
}
get('viewerClose').onclick=()=>viewer.close()
viewer.onclose=()=>{fingers.clear();photo.removeAttribute('src')}
get('zoomIn').onclick=()=>zoomPhoto(1.5)
get('zoomOut').onclick=()=>zoomPhoto(1/1.5)
stage.ondblclick=event=>zoomPhoto(view.scale>fitWidth()*1.01?fitWidth()/view.scale:2.5,event.clientX,event.clientY)
stage.onpointerdown=event=>{
 if(fingers.size===2)return
 stage.setPointerCapture(event.pointerId)
 fingers.set(event.pointerId,{x:event.clientX,y:event.clientY})
}
stage.onpointermove=event=>{
 if(!fingers.has(event.pointerId))return
 const before=pinch()
 fingers.set(event.pointerId,{x:event.clientX,y:event.clientY})
 const after=pinch()
 zoomPhoto(before.gap&&after.gap?after.gap/before.gap:1,before.x,before.y,after.x-before.x,after.y-before.y)
}
stage.onpointerup=stage.onpointercancel=event=>fingers.delete(event.pointerId)
window.addEventListener('resize',()=>{if(viewer.open)placePhoto(fitWidth(),0,0)})
function store(next){try{if(!Device.save(JSON.stringify(next)))throw Error()}catch{return alert('บันทึกไม่ได้ โปรดตรวจสอบพื้นที่จัดเก็บ')};runs=next;showDemo=false;editor.close();render()}
form.onsubmit=event=>{event.preventDefault();const data=Object.fromEntries(new FormData(form));if(!seconds(data))return alert('ระยะเวลาต้องมากกว่า 0');const rest=runs.filter(run=>run.id!==editing);if(rest.some(run=>run.date===data.date&&run.time===data.time)&&!confirm('พบรายการเวลาเดียวกัน ต้องการเพิ่มซ้ำหรือไม่?'))return;store([...rest,{...data,id:editing||crypto.randomUUID()}])}
get('remove').onclick=()=>{if(confirm('ลบการวิ่งนี้หรือไม่?'))store(runs.filter(run=>run.id!==editing))}
get('exportData').onclick=()=>Device.exportFile('\ufeff'+[definitions.map(item=>item[1]),...runs.map(run=>definitions.map(([key])=>run[key]))].map(row=>row.join(',')).join('\r\n'),false)
const full=get('full'),body=get('fullBody'),touches=new Map()
let home,moved
function drawFull(){
 if(!zoom)return
 const panel=get(zoom.id)
 zoom.width=Math.max(200,body.clientWidth)
 zoom.height=Math.max(120,body.clientHeight-(zoom.id==='efficiency'?66:44))
 zoom.x=Math.min(Math.max(0,zoom.x),1-zoom.size)
 zoom.y=Math.min(Math.max(0,zoom.y),1-zoom.size)
 panel.redraw()
}
// ซูมโดยให้ตำแหน่ง across, down (สัดส่วนของพื้นที่กราฟ) อยู่ที่เดิม
function zoomBy(factor,across=.5,down=.5){
 const size=Math.min(1,Math.max(.05,zoom.size*factor))
 zoom.x+=across*(zoom.size-size)
 zoom.y+=down*(zoom.size-size)
 zoom.size=size
}
function spot(clientX,clientY){
 const bounds=body.querySelector('svg').getBoundingClientRect(),{left,top,across,down}=zoom.area
 return [(clientX-bounds.left-left)/across,(clientY-bounds.top-top)/down]
}
function grip(){
 const [first,second=first]=[...touches.values()]
 return {x:(first.x+second.x)/2,y:(first.y+second.y)/2,gap:Math.hypot(first.x-second.x,first.y-second.y)}
}
get('stat').onclick=event=>{
 const id=event.target.dataset.full
 if(!id)return
 const panel=get(id)
 home=document.createElement('div')
 panel.replaceWith(home)
 body.append(panel)
 get('fullTitle').textContent=event.target.previousElementSibling.textContent+(id==='plot'?' · '+get('metric').selectedOptions[0].text:'')
 zoom={id,x:0,y:0,size:1}
 full.showModal()
 Device.landscape?.(true)
 drawFull()
}
full.onclose=()=>{
 const panel=get(zoom.id)
 zoom=null
 touches.clear()
 home.replaceWith(panel)
 Device.landscape?.(false)
 panel.redraw()
 // ตอนหมุนกลับจอเปลี่ยนขนาดหลายจังหวะ จึงเลื่อนกลับมาที่กราฟเดิมทุกครั้งจนนิ่ง
 const settle=()=>panel.closest('article').scrollIntoView()
 settle()
 addEventListener('resize',settle)
 setTimeout(()=>removeEventListener('resize',settle),1500)
}
addEventListener('resize',drawFull)
get('fullClose').onclick=()=>full.close()
for(const [id,factor] of [['chartIn',1/1.5],['chartOut',1.5],['chartReset',20]])get(id).onclick=()=>{zoomBy(factor);drawFull()}
body.onpointerdown=event=>{
 if(!body.querySelector('svg'))return
 if(!touches.size)moved=0
 touches.set(event.pointerId,{x:event.clientX,y:event.clientY})
 if(touches.size>1)moved=99
 body.setPointerCapture(event.pointerId)
}
body.onpointermove=event=>{
 if(!touches.has(event.pointerId)||touches.size>2)return
 const before=grip()
 touches.set(event.pointerId,{x:event.clientX,y:event.clientY})
 const after=grip()
 moved+=Math.hypot(after.x-before.x,after.y-before.y)
 if(moved<8)return
 zoom.x-=(after.x-before.x)/zoom.area.across*zoom.size
 zoom.y-=(after.y-before.y)/zoom.area.down*zoom.size
 if(before.gap&&after.gap)zoomBy(before.gap/after.gap,...spot(after.x,after.y))
 drawFull()
}
body.onpointerup=body.onpointercancel=event=>{
 if(touches.delete(event.pointerId)&&event.type==='pointerup'&&moved<8)get(zoom.id).pick?.(event)
}
body.onwheel=event=>{
 if(!body.querySelector('svg'))return
 zoomBy(event.deltaY>0?1.2:1/1.2,...spot(event.clientX,event.clientY))
 drawFull()
}
get('tabs').onclick=event=>{
 const button=event.target.closest('button')
 if(!button)return
 for(const item of get('tabs').children){
  get(item.dataset.tab).hidden=item!==button
  if(item===button)item.setAttribute('aria-current','page')
  else item.removeAttribute('aria-current')
 }
 scrollTo(0,0)
}
get('backup').onclick=()=>Device.exportFile(JSON.stringify(runs),true)
get('restore').onclick=()=>get('json').click()
get('json').onchange=async event=>{
 const file=event.target.files[0]
 if(!file)return
 event.target.value=''
 try{
  const saved=JSON.parse(await file.text())
  if(!Array.isArray(saved)||!saved.length)throw Error()
  const checked=saved.map(run=>{
   const clean={id:crypto.randomUUID()}
   for(const [key] of definitions){
    const value=String(run[key]??'')
    const pattern=({feels:/^(?:-?\d+(?:\.\d+)?)?$/,temp:/^(?:-?\d+(?:\.\d+)?)?$/,date:/^\d{4}-\d\d-\d\d$/,time:/^\d\d:\d\d$/,duration:/^\d{2,3}:[0-5]\d:[0-5]\d$/})[key]||/^(?:\d+(?:\.\d+)?)?$/
    if(!pattern.test(value)||(['temp','feels'].includes(key)&&Math.abs(Number(value))>60))throw Error()
    clean[key]=value
   }
   if(!validTime(clean)||!(Number(clean.km)>0)||!seconds(clean))throw Error()
   return clean
  })
  if(confirm('แทนที่ข้อมูลเดิมทั้งหมดด้วยข้อมูล '+checked.length+' รายการจากไฟล์นี้?'))store(checked)
 }catch{alert('ไฟล์สำรองไม่ถูกต้องหรือไม่มีข้อมูล')}
}
render()
