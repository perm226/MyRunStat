function validTime(run){
 const date=new Date(run.date+'T00:00')
 return Number.isFinite(+date)&&date.getDate()===Number(run.date.slice(-2))&&/^([01]\d|2[0-3]):[0-5]\d$/.test(run.time)
}
function legend(items){
 return '<div class="legend">'+items.map(([name,color])=>'<span style="--tone:'+color+'">'+name+'</span>').join('')+'</div>'
}
// บอกวันที่ของรายการที่กราฟข้าม เพื่อไม่ให้จุดหายไปเงียบ ๆ
function skippedText(list,points,reason){
 const skipped=list.filter(run=>!points.some(point=>point.run===run))
 return skipped.length?'<small class="skipped">แสดง '+points.length+' จาก '+list.length+' ครั้ง · '+reason+': '+skipped.slice(0,5).map(day).join(', ')+(skipped.length>5?' และอีก '+(skipped.length-5)+' ครั้ง':'')+' · เติมได้ที่แท็บ Data → แก้ไข</small>':''
}
// ช่วงแกนของการวิ่งปกติ [ต่ำ, สูง, ระยะห่างเส้น]
const normalRanges={km:[0,10,2],pace:[300,660,60],hr:[100,180,20],max:[120,200,20],duration:[0,5400,900],temp:[20,40,5],feels:[20,45,5],speed:[4,12,2],cal:[0,600,100],cadence:[100,200,20],steps:[0,10000,2000],efficiency:[60,120,10]}
function axisTicks(key,values){
 let [low,high,step]=normalRanges[key]
 const min=Math.min(...values),max=Math.max(...values)
 for(;;step*=2){
  let bottom=Math.floor(Math.min(low,min-step*0.1)/step)*step
  if(!['temp','feels'].includes(key))bottom=Math.max(0,bottom)
  const count=Math.ceil((Math.max(high,max+step*0.1)-bottom)/step)
  if(count<=6)return Array.from({length:count+1},(_,index)=>bottom+index*step)
 }
}
function movingAverage(points){
 let total=0
 points.forEach((point,index)=>{
  total+=point.value
  if(index>=7)total-=points[index-7].value
  if(index>=6)point.average=total/7
 })
}
function periodStats(list){
 const distance=list.reduce((sum,run)=>sum+Number(run.km),0)
 const duration=list.reduce((sum,run)=>sum+seconds(run),0)
 const average=key=>{
  const values=list.map(run=>measure(run,key)).filter(Number.isFinite)
  return values.reduce((sum,value)=>sum+value,0)/values.length
 }
 return {count:list.length,km:distance,pace:duration/distance,hr:average('hr'),efficiency:average('efficiency')}
}
function comparePeriods(group,list,period,start,end){
 const panel=get('comparison')
 panel.hidden=period==='0'
 if(panel.hidden){panel.innerHTML='';return}
 const priorEnd=new Date(start)
 priorEnd.setDate(priorEnd.getDate()-1)
 const [previousStart]=selectedRange(period,priorEnd)
 const previous=group.filter(run=>{
  const date=new Date(run.date+'T00:00')
  return date>=previousStart&&date<start
 })
 const currentStats=periodStats(list),previousStats=periodStats(previous)
 const dateText=date=>pad(date.getDate())+'/'+pad(date.getMonth()+1)+'/'+date.getFullYear()
 const last=new Date(end)
 last.setDate(last.getDate()-1)
 const labels={count:'ครั้ง',km:'กม.',pace:'เพซ /กม.',hr:'HR เฉลี่ย',efficiency:'cm/bpm'}
 const rows=Object.keys(labels).map(key=>{
  const value=currentStats[key],prior=previousStats[key]
  const format=number=>!Number.isFinite(number)?'—':key==='pace'?clock(number,true):String(+number.toFixed(key==='count'?0:key==='hr'?1:2))
  let change='—'
  if(Number.isFinite(value)&&Number.isFinite(prior)&&previous.length&&list.length){
   const difference=key==='pace'?Math.round(value)-Math.round(prior):key==='efficiency'?(value/prior-1)*100:value-prior
   const rounded=Number(difference.toFixed(key==='km'?2:key==='pace'||key==='count'?0:1))
   change=(rounded>0?'+':'')+rounded+(key==='pace'?' วิ':key==='efficiency'?'%':'')
  }
  return '<tr><th>'+labels[key]+'</th><td>'+format(value)+'</td><td>'+format(prior)+'</td><td>'+change+'</td></tr>'
 }).join('')
 panel.innerHTML='<h2>เทียบช่วงก่อนหน้า</h2><small>ช่วงนี้ '+dateText(start)+' – '+dateText(last)+'<br>ก่อนหน้า '+dateText(previousStart)+' – '+dateText(priorEnd)+'</small><table><thead><tr><th>ตัวชี้วัด</th><th>ช่วงนี้</th><th>ก่อนหน้า</th><th>ผลต่าง</th></tr></thead><tbody>'+rows+'</tbody></table><small>เพซติดลบ = เร็วขึ้น · Efficiency ใช้ค่าเฉลี่ยรายครั้งก่อนปรับอุณหภูมิ</small>'
}
function scatterPlot(list,weather=false){
 const panel=get(weather?'weather':'scatter')
 const key=get(weather?'weatherBy':'colorBy').value
 const metric=key==='temp'?'Temperature':'Feels Like'
 const points=[]
 for(const run of list){
  if(!(run.hr>0))continue
  const temp=measure(run,key)
  if(weather&&!Number.isFinite(temp))continue
  points.push({run,temp,horizontalValue:weather?temp:Number(run.hr),verticalValue:measure(run,weather?'efficiency':'pace')})
 }
 if(!points.length){
  panel.innerHTML=weather?'<small>ยังไม่มีรายการที่ระบุทั้ง HR เฉลี่ยและ '+metric+'</small>':'<small>ยังไม่มีรายการที่ระบุ HR เฉลี่ย</small>'
  return
 }
 const bands=[['ต่ำกว่า 25°','#3373bd'],['25 ถึงต่ำกว่า 30°','#168368'],['30°C ขึ้นไป','#d4622d'],['ไม่ระบุ','#889392']]
 const across=axisTicks(weather?key:'hr',points.map(point=>point.horizontalValue)),up=axisTicks(weather?'efficiency':'pace',points.map(point=>point.verticalValue))
 const left=across[0],right=across[across.length-1],low=up[0],high=up[up.length-1]
 const top=weather?high:low,bottom=weather?low:high
 let drawing=''
 for(const tick of up){
  const vertical=16+144*(tick-top)/(bottom-top)
  drawing+='<path d="M60 '+vertical+'H327" stroke="#dce6e0"/><text x="53" y="'+(vertical+4)+'" text-anchor="end">'+(weather?tick:clock(tick,true))+'</text>'
 }
 for(const tick of across){
  const horizontal=60+267*(tick-left)/(right-left)
  drawing+='<path d="M'+horizontal+' 16V160" stroke="#dce6e0"/><text x="'+horizontal+'" y="179" text-anchor="middle">'+tick+'</text>'
 }
 for(const point of points){
  point.horizontal=60+267*(point.horizontalValue-left)/(right-left)
  point.vertical=16+144*(point.verticalValue-top)/(bottom-top)
  const band=!Number.isFinite(point.temp)?3:point.temp<25?0:point.temp<30?1:2
  drawing+='<circle cx="'+point.horizontal+'" cy="'+point.vertical+'" r="5" fill="'+(weather?'#126451':bands[band][1])+'" opacity=".82"/>'
 }
 panel.innerHTML='<small>'+points.length+' ครั้ง · '+(weather?'ข้ามรายการที่ไม่มี HR หรือ '+metric:'ด้านบนคือเพซที่เร็วกว่า')+' · แตะจุดเพื่อดูรายละเอียด</small>'+(weather?'':legend(bands))+'<svg viewBox="0 0 350 190">'+drawing+'<rect width="16" height="16" rx="8" fill="none" stroke="#173d36"/></svg><output></output>'+skippedText(list,points,weather?'ไม่มี HR หรือ '+metric:'ไม่มี HR')
 const svg=panel.querySelector('svg'),marker=svg.querySelector('rect')
 let selected
 function show(point){
  selected=point
  marker.setAttribute('x',point.horizontal-8)
  marker.setAttribute('y',point.vertical-8)
  panel.querySelector('output').textContent=day(point.run)+' '+point.run.time+' · '+(weather?point.verticalValue.toFixed(2)+' cm/bpm':point.run.hr+' bpm · '+clock(point.verticalValue,true)+' /กม.')+' · '+metric+' '+(Number.isFinite(point.temp)?point.temp+'°C':'ไม่ระบุ')
 }
 svg.onclick=event=>{
  const bounds=svg.getBoundingClientRect()
  const horizontal=(event.clientX-bounds.left)*350/bounds.width
  const vertical=(event.clientY-bounds.top)*190/bounds.height
  const distance=point=>Math.hypot(horizontal-point.horizontal,vertical-point.vertical)
  const nearest=points.reduce((best,point)=>distance(point)<distance(best)?point:best)
  const overlap=points.filter(point=>point.horizontal===nearest.horizontal&&point.vertical===nearest.vertical)
  show(overlap[(overlap.indexOf(selected)+1)%overlap.length])
 }
 show(points[0])
}
