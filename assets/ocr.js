let engine
async function scan(file,missing,attempt){
  const photo=await createImageBitmap(file)
  try{
  const canvas=document.createElement('canvas'), context=canvas.getContext('2d',{willReadFrequently:true})
  const scale=photo.width/296
  canvas.width=296;canvas.height=Math.round(photo.height/scale)
  context.drawImage(photo,0,0,296,canvas.height)
  const pixels=context.getImageData(0,0,296,canvas.height).data
  let start=327
  for(let row=0;row<canvas.height-350;row++){
    let matches=0
    for(let offset=0;offset<100;offset++){
      const index=((row+offset)*296)*4
      if(pixels[index+96]>251 && pixels[index+40]<251 && pixels[index+40]>238)matches++
    }
    if(matches>=95){start=row;break}
  }
  const base=location.origin+'/'
  engine??=Tesseract.createWorker('eng',1,{workerPath:base+'worker.min.js',corePath:base+'tesseract-core-lstm.wasm.js',langPath:base,cacheMethod:'none'})
  const worker=await engine
  await worker.setParameters({tessedit_pageseg_mode:'7',tessedit_char_whitelist:'0123456789.,:/'})
  const boxes=[[27,345,79,39],[186,368,53,13],[51,418,64,19],[168,418,29,19],[51,485,28,19],[51,538,33,19],[168,538,28,19],[51,590,20,19],[168,590,39,19],[51,657,28,19],[188,746,38,23],[239,368,30,13]]
  const keys=['km','date','duration','cal','active','speed','cadence','stride','steps','hr','max','time']
  const values=[]
  for(const [left,top,width,height] of boxes){
    const key=keys[values.length]
    if(!missing.includes(key)){values.push('');continue}
    canvas.width=width*5+40;canvas.height=height*5+40
    context.fillStyle='white';context.fillRect(0,0,canvas.width,canvas.height)
    const factor=attempt===1?4:height===13?4:5
    context.filter=attempt===1?'grayscale(1) contrast(140%)':attempt===2?'contrast(210%)':height===13?'grayscale(1) contrast(150%) brightness(80%)':'contrast(180%)';context.drawImage(photo,left*scale,(top+(height===13?0:start-327))*scale,width*scale,height*scale,20,20,width*factor,height*factor)
    values.push((await worker.recognize(canvas)).data.text.trim())
  }
  for(const [key,left] of [['temp',31],['feels',115]]){
    if(!missing.includes(key)){values.push('');continue}
    const zoom=attempt===1?9:7
    const width=attempt===0?14:23
    const top=start-28
    canvas.width=width*zoom+36
    canvas.height=14*zoom+36
    context.fillStyle='white'
    context.fillRect(0,0,canvas.width,canvas.height)
    context.filter=attempt===2?'grayscale(1) contrast(160%)':'grayscale(1) contrast(220%) brightness(85%)'
    context.drawImage(photo,left*scale,top*scale,width*scale,14*scale,18,18,width*zoom,14*zoom)
    await worker.setParameters({tessedit_pageseg_mode:'7',tessedit_char_whitelist:'-0123456789°C'})
    const result=(await worker.recognize(canvas)).data
    const match=result.text.trim().match(/^(-?\d{1,2})(?:°?C|°)?$/)
    values.push(match&&result.confidence>=35&&Math.abs(Number(match[1]))<=60?match[1]:'')
  }
  return values
  }finally{photo.close()}
}
