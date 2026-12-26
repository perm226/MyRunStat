const {chromium}=require('playwright')
const assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome'})
 try{
 const page=await browser.newPage({viewport:{width:380,height:790}})
 page.setDefaultTimeout(15000)
 const errors=[];page.on('pageerror',error=>errors.push(error.message))
 page.on('dialog',dialog=>dialog.accept())
 await page.route('**/*',route=>{
  const url=new URL(route.request().url())
  if(url.host!=='appassets.androidplatform.net')return route.abort()
  return route.fulfill({path:'assets'+url.pathname})
 })
 await page.addInitScript(()=>{window.Device={load:()=>localStorage.runs||'[]',save:data=>{localStorage.runs=data;return true},exportFile:data=>window.backupData=data}})
 await page.goto('https://appassets.androidplatform.net/index.html')
 const tab=name=>page.click('[data-tab='+name+']')
 const visibleTabs=()=>page.evaluate(()=>['stat','home','data'].filter(id=>document.getElementById(id).offsetParent))
 assert.deepEqual(await visibleTabs(),['home'])
 for(const name of ['stat','data','home']){
  await tab(name)
  assert.deepEqual(await visibleTabs(),[name])
  assert.equal(await page.getAttribute('#tabs [aria-current=page]','data-tab'),name)
 }
 await page.click('#add')
 const image=await page.evaluate(()=>{
  const canvas=document.createElement('canvas')
  canvas.width=888;canvas.height=6144
  const ctx=canvas.getContext('2d')
  ctx.scale(3,3);ctx.fillStyle='white';ctx.fillRect(0,0,296,2048)
  ctx.fillStyle='#222';ctx.font='14px Arial';ctx.fillText('00:36:24',53,433)
  ctx.font='10px Arial'
  ctx.fillStyle='#777'
  ctx.fillText('30°C',32,310)
  ctx.fillText('31°C',116,310)
  const original=scan
  window.realScan=original
  window.calls=[]
  scan=async(file,missing,mode)=>{
   calls.push(missing)
   if(calls.length===1)return ['3.86','17/12/2026','','276','226','6.36','128','82','4678','134','161','21:32']
   if(calls.length===2)return Array(12).fill('')
   return original(file,missing,mode)
  }
  return canvas.toDataURL().split(',')[1]
 })
 await page.setInputFiles('#file',{name:'test.png',mimeType:'image/png',buffer:Buffer.from(image,'base64')})
 await page.fill('[name=hr]','139')
 await page.click('text=สแกนซ้ำเฉพาะช่องว่าง')
 await page.waitForSelector('#save:enabled')
 console.log(await page.evaluate(()=>calls))
 assert.equal(await page.inputValue('[name=hr]'),'139')
 assert.equal(await page.inputValue('[name=duration]'),'00:36:24')
 console.log('weather OCR',await page.inputValue('[name=temp]'),await page.inputValue('[name=feels]'))
 assert.equal(await page.inputValue('[name=temp]'),'30')
 assert.equal(await page.inputValue('[name=feels]'),'31')
 const weatherTest=await page.evaluate(async()=>{
  const input=document.querySelector('#file').files[0]
  const first=await realScan(input,['temp','feels'],0)
  const second=await realScan(input,['temp','feels'],1)
  const canvas=document.createElement('canvas')
  canvas.width=486;canvas.height=3363
  const ctx=canvas.getContext('2d')
  ctx.fillStyle='white';ctx.fillRect(0,0,486,3363)
  const jpeg=()=>new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',0.87))
  const blank=await realScan(await jpeg(),['temp','feels'],0)
  ctx.scale(486/296,486/296)
  ctx.fillStyle='#666';ctx.font='10px Arial'
  ctx.fillText('28°C',32,310)
  ctx.fillText('34°C',116,310)
  const file=await jpeg()
  const other=[]
  for(const mode of [0,1,2])other.push((await realScan(file,['temp','feels'],mode)).slice(-2))
  return [first.slice(-2),second.slice(-2),blank.slice(-2),other]
 })
 console.log('OCR passes:',weatherTest)
 assert.deepEqual(weatherTest[2],['',''])
 // หน้าจอ Huawei จำลอง: ขอบจางข้างการ์ด หน่วยสีเทา แถวอากาศสองตำแหน่ง ป้ายถนนสีฟ้าทับตัวเลข การ์ดเลื่อนลง
 const screens=await page.evaluate(async()=>{
  const keys=definitions.map(([key])=>key),results=[]
  for(const [width,weather,road,shift] of [[1280,764,false,0],[1280,780,true,0],[372,780,false,0],[1080,764,false,130]]){
   const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d')
   canvas.width=width;canvas.height=width*7
   ctx.scale(width/740,width/740)
   const text=(value,x,y,size,color)=>{ctx.font=size+'px Roboto,Arial';ctx.fillStyle=color;ctx.fillText(value,x,y)}
   ctx.fillStyle='#f5f5f5';ctx.fillRect(0,0,740,5180)
   ctx.translate(0,shift)
   ctx.fillStyle='#d5dde6';ctx.fillRect(0,-shift,740,700+shift)
   const fade=ctx.createLinearGradient(0,817,0,890);fade.addColorStop(0,'#e6e9ee');fade.addColorStop(1,'#f5f5f5')
   ctx.fillStyle=fade;ctx.fillRect(0,817,740,73)
   ctx.fillStyle='white';ctx.fillRect(45,817,650,898);ctx.fillRect(45,1731,650,900)
   if(road)text('87 21',286,weather+4,30,'#6f8cab')
   text('27°C',79,weather+8,22,'#5c5c5c');text('29°C',289,weather+8,22,'#5c5c5c')
   text('3.45',76,945,92,'#000');text('กม.',268,945,22,'#999')
   text('6/12/2026 21:13',480,945,24,'#999')
   for(const [value,unit,x,y] of [['00:32:02','',133,1083],['247','kcal',426,1083],['203','kcal',133,1251],['6.46','กม./ชม.',133,1383],['129','ก้าว/นาที',426,1383],['83','ซม.',133,1515],['4,165','ก้าว',426,1515],['136','bpm',133,1683]]){
    text(value,x,y,38,'#1a1a1a')
    text(unit,x+ctx.measureText(value).width+5,y,26,'#999')
   }
   text('162',476,1910,46,'#000')
   const file=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.9))
   results.push(await realScan(file,keys,0))
  }
  return results
 })
 console.log('Huawei screens:',screens)
 for(const values of screens)assert.deepEqual(values,['3.45','06/12/2026','00:32:02','247','203','6.46','129','83','4,165','136','162','21:13','27','29'])
 await page.click('#save:enabled')
 await page.reload()
 await tab('data')
 await page.click('#backup')
 const data=await page.evaluate(()=>window.backupData)
 console.log(data)
 assert.equal(JSON.parse(data)[0].km,'3.86')
 await page.click('[data-id]')
 await page.click('#remove')
 await page.setInputFiles('#json',{name:'runs.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(JSON.parse(data).map(run=>({...run,runType:'Easy Run'}))))})
 await page.waitForSelector('[data-id]')
 assert.doesNotMatch(await page.innerText('body'),/Easy Run|ประเภท/)
 assert.equal(await page.evaluate(()=>'runType' in runs[0]),false)
 await page.click('[data-id]')
 await page.fill('[name=km]','4.2')
 await page.click('#save')
 await page.reload()
 await tab('data')
 assert.match(await page.innerText('#historyList'),/4\.2 กม\./)
 const legacy=JSON.parse(data)
 assert.equal(legacy[0].feels,'31')
 await page.click('#exportData')
 assert.match(await page.evaluate(()=>window.backupData),/Feels Like/)
 assert.doesNotMatch(await page.evaluate(()=>window.backupData),/ประเภท/)
 delete legacy[0].feels
 await page.setInputFiles('#json',{name:'old.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(legacy))})
 await page.waitForFunction(()=>document.querySelector('#historyList').innerText.includes('3.86 กม.'))
 await tab('stat')
 await page.selectOption('#weatherBy','feels')
 assert.equal(await page.locator('#weather circle').count(),0)
 await page.selectOption('#colorBy','feels')
 assert.match(await page.innerText('#scatter output'),/ไม่ระบุ/)
 await page.selectOption('#colorBy','temp')
 await page.selectOption('#weatherBy','temp')
 assert.equal(await page.locator('#weather circle').count(),1)
 console.log('restore OK')
 await page.evaluate(()=>{
  const today=new Date()
  runs=[0,2,3,4,5,6,7,8,9,10,14,16,29,30,60,100,200,400].map(offset=>{
   const date=new Date(today)
   date.setDate(today.getDate()-offset)
   return {...sample,date:[date.getFullYear(),pad(date.getMonth()+1),pad(date.getDate())].join('-'),hr:134+offset%5,id:String(offset)}
  })
  render()
 })
 for(const [period,count] of [['10',9],['30',13],['3m',15],['1y',17],['0',18]]){
  await page.selectOption('#period',period)
  assert.equal(await page.locator('#efficiency circle').count(),count)
  assert.equal(await page.locator('#plot circle').count(),count)
 }
 for(const metric of await page.locator('#metric option').evaluateAll(options=>options.map(option=>option.value))){
  await page.selectOption('#metric',metric)
  assert.equal(await page.locator('#plot circle').count(),18)
 }
 assert.deepEqual(await page.evaluate(()=>[axisTicks('hr',[134,138]),axisTicks('km',[3.86,10]),axisTicks('km',[0.1,42.2]),axisTicks('temp',[-4,31])]),[[100,120,140,160,180],[0,2,4,6,8,10,12],[0,8,16,24,32,40,48],[-10,0,10,20,30,40]])
 await page.selectOption('#metric','pace')
 assert.deepEqual(await page.locator('#plot text[text-anchor=end]').allTextContents().then(texts=>texts.slice(0,7)),['5:00','6:00','7:00','8:00','9:00','10:00','11:00'])
 const pick=async(...ids)=>{for(const id of ['temp','feels','distance'])await page.setChecked('#modes [value='+id+']',ids.includes(id))}
 assert.equal(await page.locator('#modes input:checked').count(),0)
 assert.equal(await page.isVisible('#settings'),false)
 assert.equal(await page.locator('#weather circle').count(),18)
 await pick('temp')
 await page.fill('#factor','1.5')
 assert.equal(await page.locator('#efficiency circle').count(),36)
 console.log(await page.locator('#efficiency output').textContent())
 assert.equal(await page.evaluate(()=>document.body.scrollWidth),380)
 await tab('home')
 assert.equal(await page.isVisible('#comparison'),false)
 await tab('stat')
 assert.deepEqual(await page.evaluate(()=>{const points=Array.from({length:9},(_,index)=>({value:index+1}));movingAverage(points);return points.map(point=>point.average??null)}),[null,null,null,null,null,null,4,5,6])
 assert.equal(await page.locator('#scatter circle').count(),18)
 assert.match(await page.innerText('#efficiency output'),/83.83/)
 await pick('feels')
 assert.equal(await page.inputValue('#feelFactor'),'')
 assert.equal(await page.locator('#efficiency circle').count(),18)
 await page.fill('#feelFactor','1')
 const expected=(6000000*3.86/((134-6)*2184)).toFixed(2)
 assert.ok((await page.innerText('#efficiency output')).includes(expected))
 await page.evaluate(()=>{runs[1].feels='';runs[2].feels=-4;render()})
 assert.equal(await page.locator('#efficiency circle').count(),35)
 assert.equal(await page.locator('#efficiency path[stroke="#c2397a"]').evaluate(element=>element.getAttribute('d').split('M').length),3)
 await page.selectOption('#weatherBy','feels')
 assert.equal(await page.locator('#weather circle').count(),17)
 await page.selectOption('#colorBy','feels')
 assert.equal(await page.locator('#scatter circle[fill="#889392"]').count(),1)
 await page.selectOption('#colorBy','temp')
 await page.selectOption('#weatherBy','temp')
 await pick('temp')
 assert.equal(await page.inputValue('#factor'),'1.5')
 await pick('distance')
 assert.equal(await page.inputValue('#riegel'),'1.06')
 assert.equal(await page.isVisible('#weatherNote'),false)
 assert.equal(await page.locator('#efficiency circle').count(),36)
 const raw=6000000*3.86/(2184*134)
 assert.ok((await page.innerText('#efficiency output')).includes('ปรับ Distance '+String(+(raw*(3.86/5)**0.06).toFixed(2))))
 await page.fill('#refKm','3.86')
 assert.ok((await page.innerText('#efficiency output')).includes('ปรับ Distance '+String(+raw.toFixed(2))))
 await page.fill('#riegel','1')
 assert.equal(await page.locator('#efficiency circle').count(),18)
 await page.fill('#riegel','1.06')
 await page.fill('#refKm','0')
 assert.equal(await page.locator('#efficiency circle').count(),18)
 await pick('temp')
 assert.equal(await page.isVisible('#distanceLabel'),false)
 await pick('temp','feels','distance')
 await page.fill('#refKm','5')
 assert.equal(await page.locator('#efficiency circle').count(),71)
 assert.equal(await page.locator('#efficiency .legend span').count(),5)
 assert.match(await page.innerText('#efficiency output'),/ปรับ Temperature .* · ปรับ Feels Like .* · ปรับ Distance /)
 for(const id of ['tempLabel','feelsLabel','distanceLabel'])assert.equal(await page.isVisible('#'+id),true)
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),380)
 await pick()
 assert.equal(await page.locator('#efficiency circle').count(),18)
 await page.selectOption('#period','10')
 assert.deepEqual(await page.locator('#comparison tbody tr:first-child td').allTextContents(),['9','3','+6'])
 assert.equal(await page.locator('#efficiency polyline').count(),2)
 await page.evaluate(()=>{
  runs.forEach((run,index)=>{
   run.km=5
   run.duration=index<9?'00:40:00':'00:45:00'
   run.hr=140
   run.temp=index===0?0:index===1?23:index===2?27:index===3?31:''
  })
  runs[8].hr=''
  render()
 })
 assert.equal(await page.locator('#scatter circle').count(),8)
 assert.equal(await page.evaluate(()=>new Set([...document.querySelectorAll('#scatter circle')].map(element=>element.getAttribute('fill'))).size),4)
 assert.match(await page.innerText('#scatter output'),/0°C/)
 assert.equal(await page.locator('#weather circle').count(),4)
 const before=await page.innerText('#scatter output')
 await page.locator('#scatter svg').click({position:{x:170,y:85}})
 assert.notEqual(await page.innerText('#scatter output'),before)
 assert.deepEqual(await page.locator('#comparison tbody tr:nth-child(3) td').allTextContents(),['8:00','9:00','-60 วิ'])
 assert.equal(await page.locator('#historyList .row').count(),9)
 for(const width of [320,360,412]){
  await page.setViewportSize({width,height:780})
  for(const name of ['stat','data','home']){
   await tab(name)
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width)
  }
 }
 // 6 รายการ มีอุณหภูมิ 3: สลับเมนูแล้วค่าดิบต้องครบ 6 และกราฟที่ข้ามต้องบอกวันที่
 await page.evaluate(()=>{runs=[1,2,3,4,5,6].map(n=>({...sample,id:String(n),date:'2026-12-0'+n,temp:n>3?'':'30',feels:'31'}));render()})
 await tab('stat')
 await page.selectOption('#period','0')
 await page.selectOption('#metric','temp')
 await page.selectOption('#weatherBy','temp')
 for(const ids of [['temp'],[],['feels'],['temp','distance'],['temp']]){
  await pick(...ids)
  assert.equal(await page.locator('#efficiency circle[fill="#13725d"]').count(),6)
  assert.equal(await page.locator('#efficiency .skipped').count(),ids.includes('temp')?1:0)
 }
 for(const id of ['efficiency','plot','weather'])assert.match(await page.innerText('#'+id+' .skipped'),/แสดง 3 จาก 6 ครั้ง.*06\/12\/2026, 05\/12\/2026, 04\/12\/2026/)
 // แถบช่วงเวลาค้างด้านบนและกดได้แม้เลื่อนลงสุด
 for(const name of ['data','stat']){
  await tab(name)
  await page.evaluate(()=>scrollTo(0,document.body.scrollHeight))
  assert.deepEqual(await page.evaluate(()=>{const box=get('period').getBoundingClientRect();return [Math.round(get('range').getBoundingClientRect().top),document.elementFromPoint(box.x+box.width/2,box.y+box.height/2).id]}),[0,'period'])
  assert.ok(name!=='stat'||await page.evaluate(()=>scrollY>500))
 }
 if(process.env.SHOT)await page.screenshot({path:process.env.SHOT})
 await page.selectOption('#metric','km')
 assert.equal(await page.locator('#plot .skipped').count(),0)
 assert.equal(await page.locator('#plot circle').count(),6)
 await page.selectOption('#period','10')
 await tab('home')
 await page.evaluate(()=>{runs=[];render()})
 assert.equal(await page.locator('#scatter circle').count(),0)
 assert.equal(await page.locator('#comparison tbody tr:nth-child(3) td:last-child').innerText(),'—')
 assert.equal(await page.locator('#weather circle').count(),0)
 assert.deepEqual(errors,[])
 console.log('graphs, comparison, filters, legacy JSON, mobile layout OK')
 }finally{await browser.close()}
})()
