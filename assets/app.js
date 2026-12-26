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
const typeOptions=['','Easy Run','Long Run','Tempo','Interval','Race']
const typeName=run=>typeOptions.includes(run.runType)&&run.runType||'ไม่ระบุ'
get('runType').innerHTML=typeOptions.map(value=>'<option value="'+value+'">'+(value||'ไม่ระบุ')+'</option>').join('')
get('filter').innerHTML='<option value="all">ทุกประเภท</option>'+get('runType').innerHTML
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
function graph(id,key,list){
 const panel=get(id)
 const mode=get('mode').value
 const distance=mode==='distance',reference=Number(get('refKm').value)
 const factor=key!=='efficiency'||mode==='original'?0:distance?(reference>0?Number(get('riegel').value)-1:0):Number(get(mode==='temp'?'factor':'feelFactor').value)
 const points=[]
 for(const run of list.slice().reverse()){
  const value=measure(run,key)
  if(!Number.isFinite(value))continue
  const temp=mode==='original'||distance?NaN:measure(run,mode)
  const adjustedHr=Number(run.hr)-factor*(temp-25)
  const adjusted=factor>0?distance?value*(run.km/reference)**factor:adjustedHr>0?value*run.hr/adjustedHr:NaN:NaN
  points.push({run,value,adjusted,stamp:+new Date(run.date+'T'+run.time)})
 }
 if(key==='efficiency'){
  get('settings').hidden=mode==='original'
  get('tempLabel').hidden=mode!=='temp'
  get('feelsLabel').hidden=mode!=='feels'
  get('distanceLabel').hidden=!distance
  get('weatherNote').hidden=distance
  const adjustedCount=points.filter(point=>Number.isFinite(point.adjusted)).length
  get('adjustInfo').textContent=distance?factor>0?'ปรับทุกรอบให้เทียบเท่า '+reference+' กม. · รอบที่ไกลกว่าค่าจะสูงขึ้น รอบที่สั้นกว่าค่าจะต่ำลง':'กรอกเลขชี้กำลังมากกว่า 1 และระยะอ้างอิงมากกว่า 0':factor>0?'ปรับได้ '+adjustedCount+' จาก '+points.length+' ครั้งที่มี HR · ข้ามรายการที่ไม่มีค่าอากาศหรือ HR หลังปรับไม่เป็นบวก':'กรอกค่ามากกว่า 0 เพื่อแสดงเส้นเปรียบเทียบ'
 }
 if(!points.length){
  panel.innerHTML='<small>'+(key==='efficiency'?'ต้องมีระยะทาง ระยะเวลา และ HR เฉลี่ย':'ยังไม่มีข้อมูลสำหรับตัวชี้วัดนี้')+'</small>'
  return
 }
 if(key==='efficiency')movingAverage(points)
 const format=value=>key==='pace'?clock(value,true):key==='duration'?clock(value):String(+value.toFixed(2))
 const values=points.flatMap(point=>[point.value,point.adjusted]).filter(Number.isFinite)
 const low=Math.min(...values),high=Math.max(...values)
 const margin=Math.max((high-low)*0.12,high===low?Math.abs(high)*0.05:0,0.1)
 const bottom=low-margin,top=high+margin
 const first=points[0],last=points[points.length-1]
 const horizontal=point=>first.stamp===last.stamp?195:64+259*(point.stamp-first.stamp)/(last.stamp-first.stamp)
 const vertical=value=>18+132*(key==='pace'?value-bottom:top-value)/(top-bottom)
 let drawing=''
 for(const value of new Set([low,(low+high)/2,high])){
  const height=vertical(value)
  drawing+='<path d="M62 '+height+'H329" stroke="#dce6e0"/><text x="58" y="'+(height+4)+'" text-anchor="end">'+format(value)+'</text>'
 }
 for(const point of first.stamp===last.stamp?[first]:[first,last]){
  drawing+='<text x="'+horizontal(point)+'" y="174" text-anchor="'+(first.stamp===last.stamp?'middle':point===first?'start':'end')+'">'+day(point.run)+'</text>'
 }
 for(const [field,color] of [['value','#13725d'],['adjusted','#d16b29'],['average','#5852c5']]){
  const valid=points.filter(point=>Number.isFinite(point[field]))
  if(!valid.length)continue
  const coords=valid.map(point=>horizontal(point)+','+vertical(point[field])).join(' ')
  if(field==='adjusted'){
   let connected=false,path=''
   for(const point of points){
    if(!Number.isFinite(point.adjusted)){connected=false;continue}
    path+=(connected?'L':'M')+horizontal(point)+' '+vertical(point.adjusted)+' '
    connected=true
   }
   drawing+='<path fill="none" stroke="'+color+'" stroke-width="2" d="'+path+'"/>'
  }else drawing+='<polyline fill="none" stroke="'+color+'" stroke-width="2" points="'+coords+'"/>'
  if(field==='average'&&valid.length>1)continue
  if(field==='average'){
   drawing+='<rect x="'+(horizontal(valid[0])-3)+'" y="'+(vertical(valid[0].average)-3)+'" width="6" height="6" fill="'+color+'"/>'
   continue
  }
  for(const point of valid)drawing+='<circle cx="'+horizontal(point)+'" cy="'+vertical(point[field])+'" r="'+(valid.length>60?1.6:3.5)+'" fill="'+color+'"/>'
 }
 panel.innerHTML='<small>'+points.length+' ครั้ง · แตะกราฟเพื่อดูค่า'+(key==='pace'?' · เร็วขึ้นอยู่ด้านบน':'')+'</small><svg viewBox="0 0 350 182">'+drawing+'<line y1="10" y2="155" stroke="#62776f" stroke-dasharray="3 4"/></svg><output></output>'
 if(key==='efficiency'){
  panel.insertAdjacentHTML('afterbegin',legend([['ค่าดิบ','#13725d'],['เฉลี่ย 7 ครั้ง','#5852c5'],...(factor>0?[['ปรับ '+get('mode').selectedOptions[0].text,'#d16b29']]:[])]))
  if(points.length<7)panel.insertAdjacentHTML('beforeend','<small>เส้นเฉลี่ยเริ่มเมื่อมีข้อมูล HR ครบ 7 ครั้งในช่วงที่เลือก</small>')
 }
 const svg=panel.querySelector('svg')
 function show(point){
  const marker=svg.querySelector('line')
  marker.setAttribute('x1',horizontal(point))
  marker.setAttribute('x2',horizontal(point))
  panel.querySelector('output').textContent=day(point.run)+' '+point.run.time+' · '+format(point.value)+(Number.isFinite(point.average)?' · เฉลี่ย 7 ครั้ง '+format(point.average):'')+(factor>0?' · ปรับแล้ว '+(Number.isFinite(point.adjusted)?format(point.adjusted):'—'):'')
 }
 svg.onclick=event=>{
  const bounds=svg.getBoundingClientRect()
  const target=(event.clientX-bounds.left)*350/bounds.width
  show(points.reduce((best,point)=>Math.abs(horizontal(point)-target)<Math.abs(horizontal(best)-target)?point:best))
 }
 show(last)
}
function render(){
 const period=get('period').value
 const [start,end]=selectedRange(period)
 const filter=get('filter').value
 const group=(showDemo?[sample]:runs).filter(run=>filter==='all'||(run.runType||'')===filter)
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
 get('historyList').innerHTML=list.map(run=>`<div class="row"><div><b>${day(run)} · ${run.time}</b><small>${typeName(run)} · Huawei Health</small></div><b>${run.km} กม.</b><div>${run.duration} · ${clock(seconds(run)/run.km,true)} /กม.</div><button data-id="${run.id||'demo'}">${showDemo?'ใช้ข้อมูลนี้':'แก้ไข'}</button></div>`).join('')||'<p style="margin-top:18px">เลือก “เพิ่มการวิ่ง” เพื่อแนบภาพ Huawei Health</p>'
 get('demo').textContent=showDemo?'กลับไปข้อมูลของฉัน':'ดูตัวอย่างจากภาพ';get('exportData').disabled=!runs.length||showDemo
}
const form=get('form'),editor=get('editor')
function fill(data){for(const [key] of definitions)form.elements[key].value=data[key]??''}
function openForm(run={}){resetScan();editing=run.id;form.reset();fill(run);get('runType').value=run.runType||'';get('remove').hidden=!editing;get('preview').removeAttribute('src');get('notice').textContent='';get('save').disabled=false;editor.showModal()}
get('add').onclick=()=>openForm();get('closeBtn').onclick=()=>editor.close();editor.onclose=resetScan
get('historyList').onclick=event=>{const id=event.target.dataset.id;if(id)openForm(id==='demo'?sample:runs.find(run=>run.id===id))}
get('demo').onclick=()=>{showDemo=!showDemo;get('filter').value='all';get('period').value='0';render()}
get('factor').oninput=get('feelFactor').oninput=get('riegel').oninput=get('refKm').oninput=render
get('mode').onchange=get('colorBy').onchange=get('weatherBy').onchange=render
get('filter').onchange=get('metric').onchange=get('period').onchange=render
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
function store(next){try{if(!Device.save(JSON.stringify(next)))throw Error()}catch{return alert('บันทึกไม่ได้ โปรดตรวจสอบพื้นที่จัดเก็บ')};runs=next;showDemo=false;editor.close();render()}
form.onsubmit=event=>{event.preventDefault();const data=Object.fromEntries(new FormData(form));if(!seconds(data))return alert('ระยะเวลาต้องมากกว่า 0');const rest=runs.filter(run=>run.id!==editing);if(rest.some(run=>run.date===data.date&&run.time===data.time)&&!confirm('พบรายการเวลาเดียวกัน ต้องการเพิ่มซ้ำหรือไม่?'))return;if(get('filter').value!=='all')get('filter').value=data.runType;store([...rest,{...data,id:editing||crypto.randomUUID()}])}
get('remove').onclick=()=>{if(confirm('ลบการวิ่งนี้หรือไม่?'))store(runs.filter(run=>run.id!==editing))}
get('exportData').onclick=()=>Device.exportFile('\ufeff'+[[...definitions.map(item=>item[1]),'ประเภทการวิ่ง'],...runs.map(run=>[...definitions.map(([key])=>run[key]),typeName(run)])].map(row=>row.join(',')).join('\r\n'),false)
document.querySelector('footer').firstChild.textContent='เก็บข้อมูลในเครื่อง · ไม่เก็บรูปต้นฉบับ'
document.querySelector('footer').insertAdjacentHTML('afterend','<article style="margin-top:18px"><section><button id="backup">สำรอง JSON</button><button id="restore">กู้คืน JSON</button></section><input style="display:none" id="json" type="file" accept="application/json"><small>สำรองข้อมูลก่อนลบแอปหรือเปลี่ยนเครื่อง</small></article>')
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
   const clean={id:crypto.randomUUID(),runType:typeOptions.includes(run.runType)?run.runType:''}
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
