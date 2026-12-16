import {launchBrowser} from './browser.mjs'
import {strict as assert} from 'node:assert'
import {mkdirSync} from 'node:fs'
const base=process.argv[2]||'http://127.0.0.1:8000/',out=process.argv[3]||'checks/website'
mkdirSync(out,{recursive:true})
const browser=await launchBrowser()
try{
 const page=await browser.newPage({viewport:{width:1440,height:900}})
 const errors=[],filmRequests=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())})
 page.on('request',r=>{if(new URL(r.url()).pathname.endsWith('.mp4'))filmRequests.push(r.url())})
 page.setDefaultTimeout(30000)
 const shot=async name=>{await page.waitForTimeout(420);await page.screenshot({path:out+'/'+name+'.png'})}
 await page.goto(base);await page.evaluate(()=>document.fonts.ready)
 await shot('landing')
 assert.equal(await page.locator('.archiveLinks a[href*="/storms"]').count(),2)
 assert.equal(await page.locator('.chapters [data-film]').count(),3)
 assert.equal(await page.locator('[data-film]').count(),5)
 await page.locator('a[href="#chapters"]').click()
 for(let width of [1440,1100,800,390,320]){
   await page.setViewportSize({width,height:width<450?844:820})
   const over=await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)
   assert.ok(over<=1,'Overflow of '+over+' at '+width)
   if(width===390||width===1440){
     await page.locator('#chapters').evaluate(el=>el.scrollIntoView())
     await shot('chapters'+width)
     await page.evaluate(()=>scrollTo(0,0))
     if(width===390)await shot('phone')
   }
 }
 assert.deepEqual(filmRequests,[],'No video should load before a film is chosen')
 await page.setViewportSize({width:1440,height:900})
 const slider=page.locator('.split input')
 await slider.focus();await slider.press('ArrowRight')
 assert.equal(await slider.inputValue(),'50')
 await shot('compare')
 await page.evaluate(()=>scrollTo({top:0,behavior:'instant'}))
 const films=[['teaser',30,'storm'],['walkthrough',120,'tour'],['dispatch',40],['rebuild',40],['helene',40]]
 const canPlay=await page.evaluate(()=>!!document.querySelector('video').canPlayType('video/mp4; codecs="avc1.4d401f"'))
 if(!canPlay)console.log('This test engine does not advertise H.264. Validate the MP4 files with ffprobe.')
 for(const [i,[name,seconds,poster=name]] of films.entries()){
   if(i===2)await page.setViewportSize({width:390,height:844})
   const a=page.locator('[data-film]').nth(i)
   const asset=path=>'./media/'+path+'?v=between2024'
   assert.equal(await a.getAttribute('href'),asset(name+'.mp4'))
   assert.equal(await a.getAttribute('data-captions'),asset(name+'.vtt'))
   assert.equal(await a.locator('img').getAttribute('src'),asset(poster+'.jpg'))
   assert.equal(await a.locator('time').textContent(),Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0'))
   const captionFile=await page.request.get(new URL(asset(name+'.vtt'),base).href)
   assert.equal(captionFile.status(),200)
   const vtt=await captionFile.text()
   assert.match(vtt,/^WEBVTT/)
   const cues=vtt.match(/-->/g)?.length||0
   assert.ok(cues>=Math.ceil(seconds/12),'Missing captions for '+name)
   console.log('Film',name,cues,'caption cues')
   if(!canPlay)continue
   await a.click()
   assert.equal(new URL(page.url()).hash,'#watch/'+name)
   assert.equal(await page.locator('#film-title').textContent(),await a.getAttribute('data-film'))
   assert.equal(await page.locator('video track').getAttribute('src'),asset(name+'.vtt'))
   for(const [id,ext] of [['film','mp4'],['cc','vtt']]){
     const dl=page.locator('#download-'+id)
     assert.equal(await dl.getAttribute('download'),'Tideway-'+name+'.'+ext)
     assert.equal(await dl.evaluate(link=>link.href),new URL(asset(name+'.'+ext),base).href)
   }
   assert.equal(await page.locator('.play-story').getAttribute('href'),'./play/#savannah/history/pair')
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1))
   assert.ok(await a.locator('img').evaluate(img=>img.naturalWidth>0),'Missing poster for '+name)
   await page.waitForFunction(()=>document.querySelector('video').currentTime>.15)
   const duration=await page.locator('video').evaluate(v=>v.duration)
   assert.ok(Math.abs(duration-seconds)<.25,name+' ran '+duration+'s')
   await page.locator('video').evaluate(v=>{v.textTracks[0].mode='showing'})
   await page.waitForFunction(n=>document.querySelector('video').textTracks[0]?.cues?.length===n,cues)
   const timing=await page.locator('video').evaluate(v=>Array.from(v.textTracks[0].cues,c=>[c.startTime,c.endTime,c.text.trim()]))
   let last=0
   for(const [start,end,text] of timing){
     assert.ok(start>=last && end>start && end<=seconds+.05 && start-last<=12 && text,'Invalid cue for '+name+' at '+start)
     last=end
   }
   assert.ok(seconds-last<=12,'Early end of captions for '+name)
   const [start,end]=timing[Math.floor(cues/2)]
   const seekable=await page.locator('video').evaluate((v,time)=>{
     // Basic file servers may lack byte-range support. Check the opening cue there.
     if(!v.seekable.length || v.seekable.end(0)<time) return false
     v.pause()
     v.currentTime=time
     return true
   },(start+end)/2)
   await page.waitForFunction(n=>{
     const v=document.querySelector('video'),track=v.textTracks[0]
     return !v.seeking && v.readyState>=2 && track?.cues?.length===n && track.activeCues.length===1
   },cues)
   console.log('Playback and captions passed at',duration,'seconds. Seek checked:',seekable)
   await shot('movie'+i);await page.keyboard.press('Escape')
   await page.locator('.player').waitFor({state:'hidden'})
   assert.ok(await a.evaluate(el=>document.activeElement===el),'Return focus to '+name)
   assert.equal(await page.locator('video').getAttribute('src'),null)
 }
 await page.goto(new URL('#watch/helene',base).href)
 await page.locator('.player').waitFor({state:'visible'})
 assert.ok(await page.locator('video').evaluate(v=>v.paused && v.src.includes('/helene.mp4')))
 // Check the manual copy path without touching the system clipboard.
 await page.evaluate(()=>Object.defineProperty(navigator,'clipboard',{value:undefined,configurable:true}))
 await page.locator('#copy-link').click()
 await page.locator('#film-link').waitFor({state:'visible'})
 assert.equal(await page.locator('#film-link').inputValue(),page.url())
 if(canPlay){
   await page.locator('a[href*="/dispatch.mp4"]').click()
   assert.equal(new URL(page.url()).hash,'#watch/dispatch')
   assert.ok(await page.locator('#film-link').isHidden())
 }
 await page.locator('#back').click()
 await page.locator('.player').waitFor({state:'hidden'})
 assert.equal(new URL(page.url()).hash,'#chapters')
 await page.setViewportSize({width:1440,height:900})
 await page.locator('a[href="./guide/"]').first().click()
 await page.waitForURL('**/guide/',{waitUntil:'domcontentloaded'})
 await page.locator('section#places').waitFor({state:'attached'})
 const dead=await page.evaluate(()=>[...document.links].filter(a=>a.getAttribute('href').startsWith('#')&&!document.getElementById(a.hash.slice(1))).map(a=>a.href))
 assert.deepEqual(dead,[])
 assert.equal(await page.locator('#storms table tbody tr').count(),12)
 await page.locator('a[href="#history"]').first().click()
 await page.locator('a[href="../rounds/"]').click()
 await page.locator('a[href="../guide/#missions"]').first().click()
 await page.locator('section#missions').waitFor({state:'attached'})
 await page.locator('a.action').first().click()
 const ready=async()=>{await page.waitForSelector('#world canvas');await page.waitForSelector('#loading',{state:'hidden'})}
 await ready();await shot('play')
 await page.goto(base);await page.locator('a.secondary').first().click()
 await ready();await page.waitForSelector('#years[data-phase="menu"]');await shot('start')
 await page.locator('[data-year="start"]').click();await page.waitForSelector('#years[data-phase="plan"]')
 await page.locator('[data-year="exit"]').click()
 await page.goto(base);await page.locator('[data-scene="3"]').click()
 await ready();await page.waitForSelector('#forecast[data-phase="plan"] [data-fc=lock]:enabled')
 await page.locator('[data-fc=exit]').click()
 await page.goto(base);await page.locator('[data-scene="1"]').click()
 await ready();await page.waitForSelector('#game[data-phase="plan"]')
 await page.goto(base);await page.locator('[data-scene="0"]').click()
 await ready();assert.match(await page.title(),/Pin Point/)
 await page.goto(base)
 await page.locator('#chapters a[href="./play/#savannah/history/pair"]').click()
 await ready()
 await page.waitForSelector('#chronicle[data-phase=plan] #hcPlan')
 await page.click('[data-past=help]')
 await page.frameLocator('#fieldGuide iframe').locator('section#historical').waitFor({state:'visible'})
 await page.goto(base)
 await page.locator('a[href="./play/#pin-point/storms/matthew"]').click()
 await ready()
 await page.waitForSelector('#stormLibrary[open] [data-storm=matthew][aria-pressed=true]')
 await page.click('#stormLibrary .hcPortal')
 await page.waitForSelector('#chronicle[data-phase=menu]')
 assert.deepEqual(errors,[])
 console.log('Site links, responsive width, controls, guide and game modes including storm library passed')
}finally{await browser.close()}
