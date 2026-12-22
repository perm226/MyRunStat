const version='runlocal-2'
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const key of await caches.keys()){
   if(key.startsWith('runlocal-')&&key!==version)await caches.delete(key)
 }
 await self.clients.claim()
})()))
self.addEventListener('install',event=>event.waitUntil(caches.open(version).then(cache=>cache.addAll(['/','/index.html','/app.js','/ocr.js','/manifest.webmanifest','/192.png','/512.png','/tesseract.min.js','/worker.min.js','/tesseract-core-lstm.wasm.js','/eng.traineddata.gz']))))
self.addEventListener('fetch',event=>event.respondWith(caches.match(event.request).then(response=>response||fetch(event.request))))
