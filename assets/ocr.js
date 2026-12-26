let engine
// กรอบ [ซ้าย, บน, กว้าง, สูง] บนภาพกว้าง 740 นับจากขอบบนของการ์ด (max นับจากการ์ดที่สอง)
const cells={km:[70,45,350,98],date:[440,98,232,42],time:[440,98,232,42],duration:[128,230,230,46],cal:[422,230,230,46],active:[128,398,230,46],speed:[128,530,230,46],cadence:[422,530,230,46],stride:[128,662,230,46],steps:[422,662,230,46],hr:[128,830,230,46],max:[450,130,140,62],temp:[76,0,56,24],feels:[286,0,56,24]}
const formats={km:/^\d{1,3}\.\d\d$/,duration:/^\d\d:[0-5]\d:[0-5]\d$/,cal:/^\d{1,4}$/,active:/^\d{1,4}$/,speed:/^\d{1,2}\.\d{1,2}$/,cadence:/^\d{2,3}$/,stride:/^\d{2,3}$/,steps:/^\d{1,3}(,?\d{3})?$/,hr:/^\d{2,3}$/,max:/^\d{2,3}$/}
// การ์ดคือช่วงที่แถบด้านในขอบซ้ายขาวล้วนต่อเนื่อง แผนที่ด้านบนไม่มีช่วงขาวยาวขนาดนี้
function findCards(photo){
 const scale=photo.width/740,height=Math.min(3000,Math.floor(photo.height/scale))
 const canvas=document.createElement('canvas'),context=canvas.getContext('2d',{willReadFrequently:true})
 canvas.width=740;canvas.height=height
 context.drawImage(photo,0,0,photo.width,height*scale,0,0,740,height)
 const strip=context.getImageData(55,0,8,height).data
 const cards=[]
 let top=0
 for(let row=0;row<=height;row++){
  let sum=0
  if(row<height)for(let index=row*32;index<row*32+32;index+=4)sum+=strip[index]+strip[index+1]+strip[index+2]
  if(sum/24>249)continue
  if(top>0&&row-top>400)cards.push(top)
  top=row+1
 }
 return [cards[0]??817,cards[1]??(cards[0]??817)+914]
}
// แถวอากาศเลื่อนขึ้นลงตามจำนวนบรรทัดของข้อความลม จึงหาแถวที่มีหมึกมากที่สุดเหนือการ์ด
function findWeather(photo,card){
 const scale=photo.width/740,canvas=document.createElement('canvas'),context=canvas.getContext('2d',{willReadFrequently:true})
 canvas.width=112;canvas.height=86
 for(const [index,key] of ['temp','feels'].entries())context.drawImage(photo,cells[key][0]*scale,(card-90)*scale,56*scale,86*scale,index*56,0,56,86)
 const pixels=context.getImageData(0,0,112,86).data,rows=Array(86).fill(0)
 for(let index=0;index<pixels.length;index+=4)rows[Math.floor(index/448)]+=Math.max(0,170-Math.max(pixels[index],pixels[index+1],pixels[index+2]))
 let best=0,most=-1
 for(let row=0;row<=70;row++){
  const sum=rows.slice(row,row+16).reduce((total,value)=>total+value,0)
  if(sum>most){most=sum;best=row}
 }
 return best-94
}
// ตัดช่อง ลบสีแผนที่/หน่วย เร่งคอนทราสต์ แล้วขยายให้ตัวเลขสูงเท่ากันทุกช่อง
function prepare(photo,key,cards,weatherTop,[size,sharp,limit]){
 const scale=photo.width/740,[left,top,width,height]=cells[key]
 const weather=key==='temp'||key==='feels',pale=weather||key==='date'||key==='time'
 const cut=document.createElement('canvas'),context=cut.getContext('2d',{willReadFrequently:true})
 const zoom=Math.max(1,scale)
 cut.width=Math.round(width*zoom);cut.height=Math.round(height*zoom)
 context.imageSmoothingQuality='high'
 context.drawImage(photo,left*scale,(cards[key==='max'?1:0]+(weather?weatherTop:top))*scale,width*scale,height*scale,0,0,cut.width,cut.height)
 const image=context.getImageData(0,0,cut.width,cut.height),pixels=image.data
 const ink=weather?limit-15:pale?205:115,dark=weather?90:pale?150:30,light=weather?limit:pale?245:225
 let x1=cut.width,x2=-1,y1=cut.height,y2=-1
 for(let index=0;index<pixels.length;index+=4){
  const [red,green,blue]=pixels.subarray(index,index+3)
  // ป้ายและถนนบนแผนที่ออกฟ้า ช่องสีที่สว่างสุดจึงแยกออกจากตัวอักษรสีเทาได้
  const gray=weather?Math.max(red,green,blue):red*.299+green*.587+blue*.114
  if(gray<ink){
   const x=index/4%cut.width,y=Math.floor(index/4/cut.width)
   x1=Math.min(x1,x);x2=Math.max(x2,x);y1=Math.min(y1,y);y2=Math.max(y2,y)
  }
  pixels[index]=pixels[index+1]=pixels[index+2]=Math.max(0,Math.min(255,(gray-dark)/(light-dark)*255))
 }
 if(x2<0)return null
 context.putImageData(image,0,0)
 const edge=Math.round(2*zoom)
 x1=Math.max(0,x1-edge);y1=Math.max(0,y1-edge);x2=Math.min(cut.width,x2+1+edge);y2=Math.min(cut.height,y2+1+edge)
 const factor=size/(y2-y1),canvas=document.createElement('canvas'),target=canvas.getContext('2d',{willReadFrequently:true})
 canvas.width=Math.round((x2-x1)*factor)+40;canvas.height=size+40
 target.fillStyle='white';target.fillRect(0,0,canvas.width,canvas.height)
 target.imageSmoothingQuality='high'
 target.drawImage(cut,x1,y1,x2-x1,y2-y1,20,20,canvas.width-40,size)
 if(sharp){
  const result=target.getImageData(0,0,canvas.width,canvas.height)
  for(let index=0;index<result.data.length;index+=4)result.data[index]=result.data[index+1]=result.data[index+2]=result.data[index]<sharp?0:255
  target.putImageData(result,0,0)
 }
 return canvas
}
function clean(key,text){
 text=text.trim()
 if(key==='date'||key==='time'){
  const match=text.match(/^(\d{1,2})\/(\d{1,2})\/(20\d\d)\s*([01]\d|2[0-3])[.:]?([0-5]\d)$/)
  if(!match||match[1]>31||match[2]>12)return ''
  return key==='time'?match[4]+':'+match[5]:match[1].padStart(2,'0')+'/'+match[2].padStart(2,'0')+'/'+match[3]
 }
 text=text.replace(/\s/g,'')
 if(key==='temp'||key==='feels'){
  const match=text.match(/^(-?\d{1,2})(?:°C?|C)$/)
  return match&&Math.abs(match[1])<=60?match[1]:''
 }
 text=text.replace(/[.,:]+$/,'')
 return formats[key].test(text)?text:''
}
async function scan(file,missing,attempt){
 const photo=await createImageBitmap(file)
 try{
  const base=location.origin+'/'
  engine??=Tesseract.createWorker('eng',1,{workerPath:base+'worker.min.js',corePath:base+'tesseract-core-lstm.wasm.js',langPath:base,cacheMethod:'none'})
  const worker=await engine,cards=findCards(photo),weatherTop=findWeather(photo,cards[0]),values=[]
  // [ความสูงตัวเลข, เกณฑ์ขาวดำ (0 = ไม่ใช้), เกณฑ์ลบพื้นหลังแผนที่]
  const looks=[[[44,0,205],[56,0,200],[38,0,145],[48,0,137],[60,170,190]],[[52,0,215],[40,0,195],[34,0,140],[44,0,133],[48,170,200]],[[48,0,190],[60,0,180],[40,0,150],[52,0,130]]][attempt]
  for(const key of ['km','date','duration','cal','active','speed','cadence','stride','steps','hr','max','time','temp','feels']){
   let value=''
   if(missing.includes(key)){
    await worker.setParameters({tessedit_pageseg_mode:'7',tessedit_char_whitelist:key==='temp'||key==='feels'?'-0123456789°C':'0123456789.,:/ '})
    const seen=[]
    // ใส่ค่าเฉพาะเมื่ออ่านจากภาพที่ปรับต่างกันได้ตรงกันสองครั้ง
    for(const look of looks){
     const canvas=prepare(photo,key,cards,weatherTop,look)
     if(!canvas)break
     const text=clean(key,(await worker.recognize(canvas)).data.text)
     if(text&&seen.includes(text)){value=text;break}
     seen.push(text)
    }
   }
   values.push(value)
  }
  return values
 }finally{photo.close()}
}
