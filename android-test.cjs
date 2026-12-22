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
 await page.selectOption('#runType','Easy Run')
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
 await page.click('#save:enabled')
 await page.reload()
 await page.click('#backup')
 const data=await page.evaluate(()=>window.backupData)
 console.log(data)
 assert.equal(JSON.parse(data)[0].km,'3.86')
 await page.click('[data-id]')
 await page.click('#remove')
 await page.setInputFiles('#json',{name:'runs.json',mimeType:'application/json',buffer:Buffer.from(data)})
 await page.waitForSelector('[data-id]')
 assert.match(await page.innerText('#historyList'),/Easy Run/)
 await page.click('[data-id]')
 assert.equal(await page.inputValue('#runType'),'Easy Run')
 await page.selectOption('#runType','Race')
 await page.click('#save')
 await page.reload()
 assert.match(await page.innerText('#historyList'),/Race/)
 const legacy=JSON.parse(data)
 assert.equal(legacy[0].feels,'31')
 await page.click('#exportData')
 assert.match(await page.evaluate(()=>window.backupData),/Feels Like/)
 delete legacy[0].feels
 delete legacy[0].runType
 await page.setInputFiles('#json',{name:'old.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(legacy))})
 await page.waitForFunction(()=>document.querySelector('#historyList').innerText.includes('ไม่ระบุ'))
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
 assert.equal(await page.inputValue('#mode'),'original')
 assert.equal(await page.locator('#weather circle').count(),18)
 await page.selectOption('#mode','temp')
 await page.fill('#factor','1.5')
 assert.equal(await page.locator('#efficiency circle').count(),36)
 console.log(await page.locator('#efficiency output').textContent())
 assert.equal(await page.evaluate(()=>document.body.scrollWidth),380)
 assert.equal(await page.isVisible('#comparison'),false)
 assert.deepEqual(await page.evaluate(()=>{const points=Array.from({length:9},(_,index)=>({value:index+1}));movingAverage(points);return points.map(point=>point.average??null)}),[null,null,null,null,null,null,4,5,6])
 assert.equal(await page.locator('#scatter circle').count(),18)
 assert.match(await page.innerText('#efficiency output'),/83.83/)
 await page.selectOption('#mode','feels')
 assert.equal(await page.inputValue('#feelFactor'),'')
 assert.equal(await page.locator('#efficiency circle').count(),18)
 await page.fill('#feelFactor','1')
 const expected=(6000000*3.86/((134-6)*2184)).toFixed(2)
 assert.ok((await page.innerText('#efficiency output')).includes(expected))
 await page.evaluate(()=>{runs[1].feels='';runs[2].feels=-4;render()})
 assert.equal(await page.locator('#efficiency circle').count(),35)
 assert.equal(await page.locator('#efficiency path[stroke="#d16b29"]').evaluate(element=>element.getAttribute('d').split('M').length),3)
 await page.selectOption('#weatherBy','feels')
 assert.equal(await page.locator('#weather circle').count(),17)
 await page.selectOption('#colorBy','feels')
 assert.equal(await page.locator('#scatter circle[fill="#889392"]').count(),1)
 await page.selectOption('#colorBy','temp')
 await page.selectOption('#weatherBy','temp')
 await page.selectOption('#mode','temp')
 assert.equal(await page.inputValue('#factor'),'1.5')
 await page.selectOption('#mode','original')
 assert.equal(await page.locator('#efficiency circle').count(),18)
 await page.selectOption('#period','10')
 assert.deepEqual(await page.locator('#comparison tbody tr:first-child td').allTextContents(),['9','3','+6'])
 assert.equal(await page.locator('#efficiency polyline').count(),2)
 await page.evaluate(()=>{
  runs.forEach((run,index)=>{
   run.runType=index%2?'Easy Run':'Tempo'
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
 await page.selectOption('#filter','Easy Run')
 assert.deepEqual(await page.locator('#comparison tbody tr:first-child td').allTextContents(),['4','2','+2'])
 assert.deepEqual(await page.locator('#comparison tbody tr:nth-child(3) td').allTextContents(),['8:00','9:00','-60 วิ'])
 assert.equal(await page.locator('#efficiency polyline').count(),1)
 assert.equal(await page.locator('#scatter circle').count(),4)
 assert.equal(await page.locator('#historyList .row').count(),4)
 for(const width of [320,360,412]){
  await page.setViewportSize({width,height:780})
  assert.equal(await page.evaluate(()=>document.body.scrollWidth),width)
 }
 await page.selectOption('#filter','Race')
 assert.equal(await page.locator('#scatter circle').count(),0)
 assert.equal(await page.locator('#comparison tbody tr:nth-child(3) td:last-child').innerText(),'—')
 assert.equal(await page.locator('#weather circle').count(),0)
 assert.deepEqual(errors,[])
 console.log('graphs, comparison, filters, legacy JSON, mobile layout OK')
 }finally{await browser.close()}
})()
