import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
import {launchBrowser} from './browser.mjs'

// node howto.test.mjs http://127.0.0.1:8000/play/ checks/howto
const base=new URL(process.argv[2]||'http://127.0.0.1:8000/play/')
const out=process.argv[3]||'checks/howto'
mkdirSync(out,{recursive:true})
const browser=await launchBrowser()
try{
 const page=await browser.newPage({viewport:{width:1440,height:900}})
 page.setDefaultTimeout(24000)
 const errors=[],checked=new Set()
 const requested=new Set()
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())})
 page.on('requestfailed',r=>{
   const error=r.failure()?.errorText
   // Closing or seeking a native video can cancel an in-flight byte range.
   if(error!=='net::ERR_ABORTED')errors.push(error+' '+r.url())
 })
 page.on('request',r=>{
   const path=new URL(r.url()).pathname
   if(/\.(mp4|vtt)$/i.test(path)&&!requested.has(path.split('/').pop().split('.')[0]))
     errors.push('Unrequested film or captions: '+r.url())
 })
 const canPlay=await page.evaluate(()=>!!document.createElement('video').canPlayType('video/mp4; codecs="avc1.4d401f"'))
 if(!canPlay)console.log('H.264 unavailable in this engine. Checking sources, controls and game state only.')
 const go=async route=>{
   await page.goto('about:blank')
   await page.goto(new URL('#'+route,base).href,{waitUntil:'domcontentloaded',timeout:60000})
   await page.waitForSelector('#world canvas')
   await page.waitForSelector('#loading',{state:'hidden'})
   await page.evaluate(()=>document.fonts.ready)
 }
 const click=(attr,key)=>page.locator('[data-'+attr+'="'+key+'"]:visible').first().click()
 const phase=(root,p)=>page.waitForSelector(root+'[data-phase="'+p+'"]:visible')
 const shot=name=>page.screenshot({path:out+'/'+name+'.png'})
 const panel=page.locator('dialog#howToPlay')
 const video=panel.locator('video')
 const forecastHour=()=>page.locator('#fcRange').inputValue()
 const layout=async name=>{
   const issues=await page.evaluate(()=>{
     const over=[]
     if(document.documentElement.scrollWidth>innerWidth+1)over.push('page')
     for(const el of document.querySelectorAll('#howToPlay[open],#howToPlay[open] video,#howToClose,[data-howto],.gTop,.fcTop,.hcTop')){
       const b=el.getBoundingClientRect()
       if(!b.width||!b.height||getComputedStyle(el).visibility==='hidden')continue
       if(b.left< -2||b.right>innerWidth+2||el.scrollWidth>el.clientWidth+2)
         over.push(el.id||el.dataset.howto||el.className||el.tagName)
     }
     return over
   })
   assert.deepEqual(issues,[],name+' horizontal overflow: '+issues.join(', '))
 }
 async function watch(name,{escape=false,keyboard=false,storm=false,screenshot=name}={}){
   const button=page.locator('button[data-howto="'+name+'"]:visible').first()
   await button.waitFor()
   await layout(name)
   assert.deepEqual(errors,[])
   assert.ok(!await panel.isVisible())
   const url=page.url()
   requested.add(name)
   if(keyboard){await button.focus();await page.keyboard.press('Enter')}
   else await button.click()
   await panel.waitFor({state:'visible'})
   const frozen=storm?await forecastHour():null
   assert.ok(await panel.evaluate(el=>el.matches(':modal')&&el.contains(document.activeElement)),name+' dialog must take focus')
   await layout(name+' player')
   const track=video.locator('track[srclang="en"]')
   await track.waitFor({state:'attached'})
   const media=(ext,id=name)=>new URL('../media/'+id+'.'+ext+'?v=neighbors1',base).href
   assert.equal(await video.evaluate(el=>el.src),media('mp4'))
   assert.equal(await track.evaluate(el=>el.src),media('vtt'))
   if(canPlay&&!checked.has(name)){
     await video.evaluate(v=>{v.textTracks[0].mode='showing'})
     await page.waitForFunction(()=>{
       const v=document.querySelector('#howToPlay video')
       return v.error||v.currentTime>.12&&v.textTracks[0]?.cues?.length>0
     })
     const {error,duration}=await video.evaluate(v=>({error:v.error?.message,duration:v.duration}))
     assert.ok(!error,name+' video failed: '+error)
     assert.ok(Math.abs(duration-(name==='walkthrough'?120:40))<.25,name+' duration '+duration)
   }
   if(storm)await page.waitForTimeout(320)
   await shot(screenshot)
   if(storm)assert.equal(await forecastHour(),frozen,'Storm advanced behind '+name)
   if(!checked.has(name)){
     await page.locator('#howToRead').click()
     const transcript=page.locator('#howToScript')
     assert.ok(await transcript.isVisible())
     assert.ok((await transcript.innerText()).length>160)
     assert.doesNotMatch(await transcript.innerText(),/WEBVTT|-->/)
     const topic={forecast:/Nine still need rides/i,campaign:/Zora Bell/i,missions:/Gullah Geechee/i,sandbox:/Five are still exposed/i,walkthrough:/The neighbors are fictional/i}
     assert.match(await transcript.innerText(),topic[name])
     assert.ok(await video.evaluate(v=>v.paused))
     await layout(name+' transcript')
     await page.locator('#howToRead').click()
     if(name==='walkthrough'&&canPlay){
       await page.locator('[data-seconds="80"]').click()
       await page.waitForFunction(()=>{
         const v=document.querySelector('#howToPlay video')
         return v?.currentTime>=80&&!v.seeking&&v.readyState>1
       })
       assert.equal(await page.locator('[data-seconds="80"]').getAttribute('aria-current'),'true')
       // The previous chapter can still request its last byte range during the switch.
       requested.add('teaser')
       await page.locator('#howToSwitch').click()
       await page.waitForFunction(()=>document.querySelector('#howToPlay video')?.currentTime>.15)
       assert.equal(await video.evaluate(el=>el.src),media('mp4','teaser'))
       assert.equal(await track.evaluate(el=>el.src),media('vtt','teaser'))
       assert.ok(await page.locator('#howToChapters').isHidden())
       await page.locator('#howToRead').click()
       assert.match(await transcript.innerText(),/Human-caused warming raises sea levels/)
       await layout('teaser')
       await shot('watch-teaser')
       await page.locator('#howToSwitch').click()
       await page.waitForFunction(()=>{
         const v=document.querySelector('#howToPlay video')
         return v?.currentTime>=80&&!v.seeking&&v.readyState>1
       })
       assert.equal(await video.evaluate(el=>el.src),media('mp4'))
       assert.ok(await transcript.isHidden())
     }
     if(name==='sandbox'&&canPlay){
       await video.evaluate(v=>{v.currentTime=v.duration-.18;return v.play()})
       await page.waitForSelector('#howToPrompt:visible')
       assert.match(await page.locator('#howToPrompt').innerText(),/power/)
       await layout('end prompt')
     }
   }
   if(escape)await page.keyboard.press('Escape')
   else await page.locator('#howToClose').click()
   await panel.waitFor({state:'hidden'})
   assert.equal(page.url(),url)
   // The native close event may run a frame after the dialog disappears.
   await page.waitForFunction(()=>!document.querySelector('#howToPlay video')||document.querySelector('#howToPlay video').paused)
   requested.clear()
   assert.ok(await button.evaluate(el=>el===document.activeElement),name+' must return focus to its opener')
   assert.deepEqual(errors,[])
   checked.add(name)
   console.log(screenshot,'passed at',page.viewportSize().width,'px')
   return frozen
 }

 await go('savannah')
 await click('act','history')
 await click('act','contextGuide')
 const place=page.frameLocator('#fieldGuide iframe').locator('#place')
 await place.waitFor({state:'visible'})
 assert.match(await place.innerText(),/Gullah Geechee/)
 assert.match(await place.innerText(),/Redlining/)
 assert.match(await place.innerText(),/Fort Pulaski/)
 await page.locator('#fieldGuide button').click()
 await click('act','close')
 await click('act','compare');await click('act','demo')
 await page.waitForFunction(()=>document.querySelector('#later').textContent==='4')
 const pump=()=>page.evaluate(()=>['count','elapsed','prior','later'].map(k=>document.getElementById(k).textContent))
 assert.deepEqual(await pump(),['1','17:00','16','4'])
 await watch('sandbox',{keyboard:true,escape:true})
 assert.deepEqual(await pump(),['1','17:00','16','4'])
 assert.ok(await page.locator('#paired').isVisible(),'Escape closed the underlying comparison')
 await shot('pump-return')
 // Leave room for the project count beside the tutorial on both header layouts.
 for(const width of [320,390,441,521,731,851,981,1171,1281,1440]){
   await page.setViewportSize({width,height:900})
   assert.ok(await page.locator('header').evaluate(h=>h.scrollWidth<=h.clientWidth+1),'Sandbox header overflow at '+width)
 }

 await click('act','campaign');await click('year','start');await phase('#years','plan')
 await click('year','buy-pump')
 await watch('campaign')
 assert.equal(await page.locator('#years').getAttribute('data-phase'),'plan')
 assert.equal(await page.locator('[data-year="buy-pump"]').getAttribute('aria-pressed'),'true')
 await shot('campaign-return')
 await click('year','exit')

 await click('act','forecast');await phase('#forecast','plan')
 await page.waitForSelector('[data-fc="lock"]:enabled')
 await click('fc','plan-road');await click('fc','lock');await phase('#forecast','dispatch')
 const bulletin=await page.locator('.fcDock').innerText()
 assert.match(bulletin,/Raise the road locked in/)
 await watch('forecast',{escape:true,screenshot:'forecast-dispatch'})
 assert.equal(await page.locator('.fcDock').innerText(),bulletin)
 await click('fc','bus-1');await phase('#forecast','watch')
 const storm=await page.locator('#forecast').getAttribute('data-storm')
 assert.match(storm,/^[A-D]$/)
 await page.waitForFunction(()=>document.querySelector('#fcRange').valueAsNumber>6)
 const frozen=await watch('forecast',{storm:true,screenshot:'forecast-running'})
 await page.waitForFunction(t=>document.querySelector('#fcRange').valueAsNumber>Number(t),frozen)
 await click('fc','pause')
 const paused=await forecastHour()
 await watch('forecast',{storm:true,keyboard:true,escape:true,screenshot:'forecast-paused'})
 await page.waitForTimeout(260)
 assert.equal(await forecastHour(),paused,'A paused replay restarted')
 assert.equal(await page.locator('#forecast').getAttribute('data-storm'),storm)
 await click('fc','result');await phase('#forecast','result')
 assert.match(await page.locator('.fcResult').innerText(),/20 aboard, 9 still waiting/)
 assert.match(await page.locator('.fcResult').innerText(),/too late for all eight urgent pickups/)
 assert.equal(await page.locator('.fcHit .fcRisk').innerText(),'0/8')
 await shot('forecast-return')

 await page.setViewportSize({width:390,height:844})
 await go('savannah/history/pair');await phase('#chronicle','plan')
 await click('past','focus-1');await click('past','buy-garden')
 const queued=await page.locator('#hcTip').innerText()
 assert.match(queued,/Yamacraw.*rain park/)
 await watch('walkthrough',{escape:true})
 assert.equal(await page.locator('#hcTip').innerText(),queued)
 assert.equal(await page.locator('[data-past="buy-garden"]').getAttribute('aria-pressed'),'true')
 await shot('history-return')

 await go('pin-point/mission-2');await phase('#game','plan')
 await page.selectOption('#mBuses','4');await page.selectOption('#mHour','10')
 await click('game','buy-ditch')
 await watch('missions')
 assert.equal(await page.locator('#mBuses').inputValue(),'4')
 assert.equal(await page.locator('#mHour').inputValue(),'10')
 assert.equal(await page.locator('[data-game="buy-ditch"]').getAttribute('aria-pressed'),'true')
 await shot('mission-return')
 assert.equal(checked.size,5)
 assert.deepEqual(errors,[])
 console.log('All five in-game guides preserved decisions, focus and storm playback.')
}finally{await browser.close()}
